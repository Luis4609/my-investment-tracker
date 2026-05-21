import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { getEnrichedQuotes, STATIC_COMPANIES, MOCK_QUOTES } from '../services/fmpService'
import { DEFAULT_RULES_CONFIG, parseDbRulesConfig, getCompanyQualityScore } from '../utils/rulesEngine'
import { calculateAllScenarios } from '../utils/dcf'

const router = Router()
const prisma = new PrismaClient()

// GET /api/insights
// Retorna análisis de riesgo de cartera, rebalanceo y radar de oportunidades DCF
router.get('/', async (req: Request, res: Response) => {
  try {
    const dbPositions = await prisma.position.findMany()
    const dbConfig = await prisma.rulesConfig.findUnique({ where: { id: 1 } })
    const config = dbConfig ? parseDbRulesConfig(dbConfig) : DEFAULT_RULES_CONFIG

    // 1. Obtener todas las cotizaciones enriquecidas (de la cartera + de la watchlist completa)
    const watchlistTickers = Object.keys(STATIC_COMPANIES)
    const portfolioTickers = dbPositions.map(p => p.ticker)
    const allTickers = Array.from(new Set([...watchlistTickers, ...portfolioTickers]))
    
    const quotes = await getEnrichedQuotes(allTickers)

    // 2. Calcular valores de cartera para diversificación
    let totalPortfolioValue = 0
    const positionValues: Record<string, number> = {}
    const sectorValues: Record<string, number> = {}

    dbPositions.forEach(pos => {
      const quote = quotes[pos.ticker] || {}
      const price = quote.price || pos.avgPrice
      const val = pos.shares * price
      totalPortfolioValue += val
      positionValues[pos.ticker] = val

      const sector = STATIC_COMPANIES[pos.ticker]?.sector || 'Otros / Personalizado'
      sectorValues[sector] = (sectorValues[sector] || 0) + val
    })

    // 3. Evaluar alertas de Diversificación
    const assetConcentrationAlerts: any[] = []
    const sectorConcentrationAlerts: any[] = []

    if (totalPortfolioValue > 0) {
      // Concentración de Activos
      dbPositions.forEach(pos => {
        const val = positionValues[pos.ticker]
        const weight = (val / totalPortfolioValue) * 100
        if (weight > config.assetConcentrationLimit) {
          assetConcentrationAlerts.push({
            ticker: pos.ticker,
            name: STATIC_COMPANIES[pos.ticker]?.name || pos.ticker,
            weight,
            limit: config.assetConcentrationLimit,
            excess: weight - config.assetConcentrationLimit
          })
        }
      })

      // Concentración de Sectores
      Object.entries(sectorValues).forEach(([sector, val]) => {
        const weight = (val / totalPortfolioValue) * 100
        if (weight > config.sectorConcentrationLimit) {
          sectorConcentrationAlerts.push({
            sector,
            weight,
            limit: config.sectorConcentrationLimit,
            excess: weight - config.sectorConcentrationLimit
          })
        }
      })
    }

    // 4. Evaluar riesgos de Deuda/Apalancamiento de Holdings
    const debtAlerts: any[] = []
    dbPositions.forEach(pos => {
      const quote = quotes[pos.ticker] || {}
      const metrics = STATIC_COMPANIES[pos.ticker]?.keyMetrics || {}
      const debtToEquity = quote.debtToEquity ?? metrics.debtToEquity ?? 0

      if (debtToEquity > config.debtToEquityLimit) {
        debtAlerts.push({
          ticker: pos.ticker,
          name: STATIC_COMPANIES[pos.ticker]?.name || pos.ticker,
          debtToEquity,
          limit: config.debtToEquityLimit
        })
      }
    })

    // 5. Radar de Oportunidades: Evaluar todas las compañías de la lista general
    const radar = Object.entries(STATIC_COMPANIES).map(([ticker, company]) => {
      const quote = quotes[ticker] || {}
      const price = quote.price || (company.fmpPremium ? 150 : 100)
      const dcfResult = calculateAllScenarios(company, price, config)
      const qualityScore = getCompanyQualityScore(company, quote, config)
      const inPortfolio = portfolioTickers.includes(ticker)

      return {
        ticker,
        name: company.name,
        sector: company.sector,
        color: company.color,
        logo: company.logo,
        currentPrice: price,
        intrinsicValue: dcfResult.base.intrinsicValue,
        marginOfSafety: dcfResult.base.marginOfSafety,
        recommendation: dcfResult.recommendation,
        qualityScore,
        inPortfolio
      }
    })

    return res.json({
      portfolioTotal: totalPortfolioValue,
      alerts: {
        assets: assetConcentrationAlerts,
        sectors: sectorConcentrationAlerts,
        debt: debtAlerts
      },
      radar,
      limits: {
        assetLimit: config.assetConcentrationLimit,
        sectorLimit: config.sectorConcentrationLimit,
        debtLimit: config.debtToEquityLimit
      }
    })
  } catch (err: any) {
    console.error('Error calculando insights de cartera:', err.message)
    return res.status(500).json({ error: 'Error interno del servidor al calcular los insights.' })
  }
})

export default router
