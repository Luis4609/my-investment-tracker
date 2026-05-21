import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { getEnrichedQuotes, STATIC_COMPANIES } from '../services/fmpService'
import { DEFAULT_RULES_CONFIG, parseDbRulesConfig, getCompanyQualityScore } from '../utils/rulesEngine'
import { calculateAllScenarios } from '../utils/dcf'

const router = Router()
const prisma = new PrismaClient()

// Zod validation schemas
const transactionSchema = z.object({
  ticker: z.string().toUpperCase().min(1),
  type: z.enum(['BUY', 'SELL', 'ADJUST']),
  shares: z.number().positive(),
  price: z.number().positive(),
  broker: z.string().min(1),
  notes: z.string().optional()
})

// GET /api/portfolio
// Retorna las posiciones actuales de la DB, enriquecidas con cotizaciones y métricas calculadas
router.get('/', async (req: Request, res: Response) => {
  try {
    const dbPositions = await prisma.position.findMany()
    if (!dbPositions.length) {
      return res.json({
        positions: [],
        totals: { costValue: 0, currentValue: 0, totalGain: 0, totalGainPercent: 0 }
      })
    }

    const tickers = dbPositions.map((p) => p.ticker)
    
    // Obtener cotizaciones del servicio FMP (usa caché)
    const quotes = await getEnrichedQuotes(tickers)
    
    // Obtener configuración de reglas
    const dbConfig = await prisma.rulesConfig.findUnique({ where: { id: 1 } })
    const rulesConfig = dbConfig ? parseDbRulesConfig(dbConfig) : DEFAULT_RULES_CONFIG

    let totalCost = 0
    let totalValue = 0

    const enrichedPositions = dbPositions.map((pos) => {
      const ticker = pos.ticker
      const quote = quotes[ticker] || {}
      
      const shares = pos.shares
      const avgPrice = pos.avgPrice
      const costValue = shares * avgPrice
      const currentPrice = quote.price || avgPrice
      const currentValue = shares * currentPrice
      const gain = currentValue - costValue
      const gainPercent = costValue ? (gain / costValue) * 100 : 0
      
      totalCost += costValue
      totalValue += currentValue

      // Obtener tesis / dcf params estáticas
      const staticCompany = STATIC_COMPANIES[ticker] || {
        dcf: { baseFCF: 1000, sharesOutstanding: 100, netDebt: 0, wacc: 0.10, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.03, 0.03, 0.02, 0.02, 0.02] }, base: { growthRates: [0.06, 0.05, 0.05, 0.04, 0.04] }, bull: { growthRates: [0.10, 0.09, 0.08, 0.08, 0.07] } } },
        keyMetrics: { roe: 15, debtToEquity: 0.5, grossMargin: 40, fcfMargin: 10 }
      }

      // Calcular valoración DCF y calidad en el backend
      const dcfResult = calculateAllScenarios(staticCompany, currentPrice, rulesConfig)
      const qualityScore = getCompanyQualityScore(staticCompany, quote, rulesConfig)

      return {
        id: pos.id,
        ticker,
        shares,
        avgPrice,
        costValue,
        currentPrice,
        currentValue,
        gain,
        gainPercent,
        broker: pos.broker,
        notes: pos.notes,
        name: quote.name || staticCompany.name || ticker,
        sector: staticCompany.sector || 'Otros / Personalizado',
        color: staticCompany.color || '#64748b',
        logo: staticCompany.logo || '💼',
        dcf: dcfResult,
        qualityScore
      }
    })

    const totalGain = totalValue - totalCost
    const totalGainPercent = totalCost ? (totalGain / totalCost) * 100 : 0

    return res.json({
      positions: enrichedPositions,
      totals: {
        costValue: totalCost,
        currentValue: totalValue,
        totalGain,
        totalGainPercent
      }
    })
  } catch (err: any) {
    console.error('Error cargando portafolio:', err.message)
    return res.status(500).json({ error: 'Error interno del servidor al cargar el portafolio.' })
  }
})

// POST /api/portfolio/transaction
// Registra transacciones de Compra, Venta o Ajuste
router.post('/transaction', async (req: Request, res: Response) => {
  try {
    const validated = transactionSchema.safeParse(req.body)
    if (!validated.success) {
      return res.status(400).json({ error: 'Datos de transacción inválidos.', details: validated.error.format() })
    }

    const { ticker, type, shares, price, broker, notes } = validated.data

    // Buscar si ya existe la posición
    const existingPosition = await prisma.position.findUnique({
      where: { ticker }
    })

    if (type === 'BUY') {
      if (existingPosition) {
        // Calcular nuevo precio medio de compra
        const totalShares = existingPosition.shares + shares
        const totalCost = (existingPosition.shares * existingPosition.avgPrice) + (shares * price)
        const newAvgPrice = totalCost / totalShares

        await prisma.position.update({
          where: { ticker },
          data: {
            shares: totalShares,
            avgPrice: newAvgPrice,
            broker, // actualiza el último broker usado
            notes: notes || existingPosition.notes
          }
        })
      } else {
        // Crear nueva posición
        await prisma.position.create({
          data: { ticker, shares, avgPrice: price, broker, notes }
        })
      }
    } else if (type === 'SELL') {
      if (!existingPosition) {
        return res.status(400).json({ error: `No tienes una posición abierta en ${ticker} para vender.` })
      }

      if (existingPosition.shares < shares) {
        return res.status(400).json({ 
          error: `Fondos insuficientes. Intentas vender ${shares} acciones de ${ticker}, pero solo tienes ${existingPosition.shares}.` 
        })
      }

      const remainingShares = existingPosition.shares - shares
      
      if (remainingShares === 0) {
        // Eliminar posición
        await prisma.position.delete({ where: { ticker } })
      } else {
        // Descontar acciones, el avgPrice de compra se mantiene igual
        await prisma.position.update({
          where: { ticker },
          data: { shares: remainingShares }
        })
      }
    } else if (type === 'ADJUST') {
      // Ajuste manual directo
      if (shares === 0) {
        if (existingPosition) {
          await prisma.position.delete({ where: { ticker } })
        }
      } else {
        await prisma.position.upsert({
          where: { ticker },
          update: { shares, avgPrice: price, broker, notes },
          create: { ticker, shares, avgPrice: price, broker, notes }
        })
      }
    }

    // Registrar en el historial de transacciones
    const tx = await prisma.transaction.create({
      data: {
        ticker,
        type,
        shares,
        price,
        broker,
        notes: notes || `Operación tipo ${type}`
      }
    })

    return res.status(201).json({ message: 'Transacción procesada correctamente.', transaction: tx })
  } catch (err: any) {
    console.error('Error registrando transacción:', err.message)
    return res.status(500).json({ error: 'Error interno del servidor al procesar la transacción.' })
  }
})

// DELETE /api/portfolio/position/:ticker
// Elimina una posición por completo (vaciado) y registra una transacción
router.delete('/position/:ticker', async (req: Request, res: Response) => {
  const ticker = req.params.ticker.toUpperCase()
  try {
    const position = await prisma.position.findUnique({ where: { ticker } })
    if (!position) {
      return res.status(404).json({ error: `No existe la posición ${ticker} en el portafolio.` })
    }

    // Eliminar de la base de datos
    await prisma.position.delete({ where: { ticker } })

    // Registrar transacción histórica de cierre/ajuste
    await prisma.transaction.create({
      data: {
        ticker,
        type: 'SELL',
        shares: position.shares,
        price: position.avgPrice,
        broker: position.broker,
        notes: 'Cierre total de la posición (Eliminado desde panel)'
      }
    })

    return res.json({ message: `Posición ${ticker} eliminada correctamente.` })
  } catch (err: any) {
    console.error('Error eliminando posición:', err.message)
    return res.status(500).json({ error: 'Error interno al eliminar la posición.' })
  }
})

// GET /api/portfolio/history
// Devuelve el log histórico de transacciones
router.get('/history', async (req: Request, res: Response) => {
  try {
    const history = await prisma.transaction.findMany({
      orderBy: { date: 'desc' }
    })
    return res.json(history)
  } catch (err: any) {
    console.error('Error cargando historial:', err.message)
    return res.status(500).json({ error: 'Error interno al cargar el historial.' })
  }
})

export default router
