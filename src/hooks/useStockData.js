import { useQuery } from '@tanstack/react-query'
import { fetchQuotes, fetchWeeklyHistory, fetchEarningsCalendar, fetchRatiosTTM } from '../utils/api'
import { TICKER_LIST, PREMIUM_TICKERS } from '../data/companies'

// Datos estáticos para tickers premium de FMP (ASML, HIMS, MA)
// Actualizar manualmente cuando haya cambios significativos
const STATIC_QUOTES = {
  ASML: { price: 780, change: -3.50, changePercent: -0.45, yearHigh: 1050, yearLow: 600, mktCap: 307000000000, pe: 35, volume: 1100000, name: 'ASML Holding N.V.', exchange: 'NASDAQ', isStatic: true },
  HIMS: { price: 55, change: 1.20, changePercent: 2.23, yearHigh: 73, yearLow: 14, mktCap: 12100000000, pe: 65, volume: 18000000, name: 'Hims & Hers Health Inc.', exchange: 'NYSE', isStatic: true },
  MA:   { price: 590, change: 2.10, changePercent: 0.36, yearHigh: 620, yearLow: 440, mktCap: 540000000000, pe: 40, volume: 2500000, name: 'Mastercard Incorporated', exchange: 'NYSE', isStatic: true },
}

// Mock completo para cuando no hay API key
const MOCK_QUOTES = {
  GOOGL: { price: 387.35, change: -1.29, changePercent: -0.33, yearHigh: 402, yearLow: 159.61, mktCap: 4685000000000, pe: 29.3, volume: 25550000, isStatic: true },
  AMZN:  { price: 265.82, change: -3.17, changePercent: -1.18, yearHigh: 278.56, yearLow: 196, mktCap: 2859000000000, pe: 34, volume: 38000000, isStatic: true },
  META:  { price: 603.00, change: -5.20, changePercent: -0.86, yearHigh: 796.25, yearLow: 520.26, mktCap: 1531000000000, pe: 26, volume: 15000000, isStatic: true },
  TSM:   { price: 397.28, change: 4.50, changePercent: 1.15, yearHigh: 420, yearLow: 188.81, mktCap: 2060000000000, pe: 28, volume: 12000000, isStatic: true },
  AMD:   { price: 448.29, change: -8.30, changePercent: -1.82, yearHigh: 469.22, yearLow: 107.67, mktCap: 731000000000, pe: 110, volume: 48000000, isStatic: true },
  SOFI:  { price: 15.90, change: 0.25, changePercent: 1.60, yearHigh: 32.73, yearLow: 12.74, mktCap: 20000000000, pe: 55, volume: 55000000, isStatic: true },
  ...STATIC_QUOTES,
}

function isApiConfigured() {
  return !!import.meta.env.VITE_FMP_API_KEY
}

export function useQuotes(customTickers = []) {
  const tickers = Array.from(new Set([...TICKER_LIST, ...customTickers]))
  return useQuery({
    queryKey: ['quotes', tickers],
    queryFn: async () => {
      if (!isApiConfigured()) {
        const combinedMocks = { ...MOCK_QUOTES }
        for (const t of tickers) {
          if (!combinedMocks[t]) {
            combinedMocks[t] = { price: 150.00, change: 0.00, changePercent: 0.00, yearHigh: 200, yearLow: 100, mktCap: 100000000000, pe: 20, volume: 1000000, isStatic: true }
          }
        }
        return combinedMocks
      }

      // Solo pedir a la API los tickers no-premium
      const apiTickers = tickers.filter((t) => !PREMIUM_TICKERS.includes(t))

      const quotes = await fetchQuotes(apiTickers)

      // Enriquecer con P/E desde ratios-ttm (en paralelo)
      const ratiosResults = await Promise.allSettled(
        apiTickers.map((t) => fetchRatiosTTM(t))
      )

      apiTickers.forEach((ticker, i) => {
        if (quotes[ticker] && ratiosResults[i].status === 'fulfilled' && ratiosResults[i].value) {
          const ratios = ratiosResults[i].value
          quotes[ticker].pe = ratios.pe
          quotes[ticker].ps = ratios.ps
          quotes[ticker].pb = ratios.pb
          quotes[ticker].grossMargin = ratios.grossMargin
          quotes[ticker].netMargin = ratios.netMargin
          quotes[ticker].debtToEquity = ratios.debtToEquity
          quotes[ticker].peg = ratios.peg
        }
      })

      // Mezclar con datos estáticos para tickers premium
      const merged = { ...quotes }
      for (const t of PREMIUM_TICKERS) {
        if (!merged[t] && STATIC_QUOTES[t]) {
          merged[t] = STATIC_QUOTES[t]
        }
      }

      // Fallback: si algún ticker API falló, usar mock
      for (const t of tickers) {
        if (!merged[t]) {
          merged[t] = MOCK_QUOTES[t] || { price: 150.00, change: 0.00, changePercent: 0.00, yearHigh: 200, yearLow: 100, mktCap: 100000000000, pe: 20, volume: 1000000, isStatic: true }
        }
      }

      return merged
    },
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
    retry: 1,
  })
}

export function useWeeklyHistory(ticker) {
  return useQuery({
    queryKey: ['weeklyHistory', ticker],
    queryFn: async () => {
      if (!isApiConfigured() || PREMIUM_TICKERS.includes(ticker)) {
        return generateMockHistory(ticker)
      }
      const data = await fetchWeeklyHistory(ticker, 12)
      return data.length ? data : generateMockHistory(ticker)
    },
    staleTime: 60 * 60 * 1000,
    enabled: !!ticker,
  })
}

export function useEarningsCalendar() {
  return useQuery({
    queryKey: ['earningsCalendar'],
    queryFn: async () => {
      if (!isApiConfigured()) return []
      const apiTickers = TICKER_LIST.filter((t) => !PREMIUM_TICKERS.includes(t))
      return fetchEarningsCalendar(apiTickers)
    },
    staleTime: 60 * 60 * 1000,
  })
}

function generateMockHistory(ticker) {
  const base = MOCK_QUOTES[ticker]?.price || STATIC_QUOTES[ticker]?.price || 100
  const weeks = 12
  const result = []
  let price = base * 0.88

  for (let i = weeks - 1; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i * 7)
    const day = date.getDay()
    const daysToFriday = day <= 5 ? 5 - day : 12 - day
    date.setDate(date.getDate() + daysToFriday)

    price = price * (1 + (Math.random() - 0.44) * 0.04)
    result.push({
      date: date.toISOString().split('T')[0],
      close: parseFloat(price.toFixed(2)),
    })
  }
  return result
}
