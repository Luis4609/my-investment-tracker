import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { getWeeklyHistory, getEarningsCalendar, STATIC_COMPANIES, getEnrichedQuotes } from '../services/fmpService'

const router = Router()
const prisma = new PrismaClient()

// GET /api/stocks/quotes
// Devuelve cotizaciones enriquecidas para una lista de tickers (separados por coma)
router.get('/quotes', async (req: Request, res: Response) => {
  const tickersStr = (req.query.tickers as string) || ''
  const tickers = tickersStr ? tickersStr.split(',').map(t => t.trim().toUpperCase()) : []
  
  try {
    const quotes = await getEnrichedQuotes(tickers)
    return res.json(quotes)
  } catch (err: any) {
    console.error('Error cargando cotizaciones:', err.message)
    return res.status(500).json({ error: 'Error cargando cotizaciones.' })
  }
})

// GET /api/stocks/history/:ticker
// Devuelve historial semanal (últimas 12 semanas)
router.get('/history/:ticker', async (req: Request, res: Response) => {
  const ticker = req.params.ticker.toUpperCase()
  try {
    const history = await getWeeklyHistory(ticker)
    return res.json(history)
  } catch (err: any) {
    console.error(`Error cargando historial de ticker ${ticker}:`, err.message)
    return res.status(500).json({ error: 'Error cargando historial de precios.' })
  }
})

// GET /api/stocks/calendar
// Devuelve el calendario de earnings para los tickers seguidos/actuales
router.get('/calendar', async (req: Request, res: Response) => {
  try {
    // Obtener los tickers del portafolio actual
    const positions = await prisma.position.findMany()
    const dbTickers = positions.map(p => p.ticker)
    
    // Obtener los de la watchlist general
    const watchlistTickers = Object.keys(STATIC_COMPANIES)
    
    const allTickers = Array.from(new Set([...dbTickers, ...watchlistTickers]))
    
    const calendar = await getEarningsCalendar(allTickers)
    return res.json(calendar)
  } catch (err: any) {
    console.error('Error cargando calendario:', err.message)
    return res.status(500).json({ error: 'Error cargando calendario de reportes.' })
  }
})

export default router
