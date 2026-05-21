import NodeCache from 'node-cache'
import dotenv from 'dotenv'

dotenv.config()

const API_KEY = process.env.FMP_API_KEY || ''
const BASE_URL = 'https://financialmodelingprep.com/stable'

// Instancia de caché local (TTL en segundos)
const cache = new NodeCache({ stdTTL: 900 }) // 15 minutos por defecto

const CACHE_TTL = {
  quote: 900,         // 15 minutos
  financials: 86400,  // 24 horas
  calendar: 86400,    // 24 horas
}

// Mocks estáticos de respaldo para desarrollo o si la cuota de la API (250/día) se agota
export const STATIC_QUOTES: Record<string, any> = {
  ASML: { price: 780.00, change: -3.50, changePercent: -0.45, yearHigh: 1050, yearLow: 600, mktCap: 307000000000, pe: 35, volume: 1100000, name: 'ASML Holding N.V.', exchange: 'NASDAQ', isStatic: true },
  HIMS: { price: 55.00, change: 1.20, changePercent: 2.23, yearHigh: 73, yearLow: 14, mktCap: 12100000000, pe: 65, volume: 18000000, name: 'Hims & Hers Health Inc.', exchange: 'NYSE', isStatic: true },
  MA:   { price: 590.00, change: 2.10, changePercent: 0.36, yearHigh: 620, yearLow: 440, mktCap: 540000000000, pe: 40, volume: 2500000, name: 'Mastercard Incorporated', exchange: 'NYSE', isStatic: true },
}

export const MOCK_QUOTES: Record<string, any> = {
  GOOGL: { price: 387.35, change: -1.29, changePercent: -0.33, yearHigh: 402, yearLow: 159.61, mktCap: 4685000000000, pe: 29.3, volume: 25550000, isStatic: true },
  AMZN:  { price: 265.82, change: -3.17, changePercent: -1.18, yearHigh: 278.56, yearLow: 196, mktCap: 2859000000000, pe: 34, volume: 38000000, isStatic: true },
  META:  { price: 603.00, change: -5.20, changePercent: -0.86, yearHigh: 796.25, yearLow: 520.26, mktCap: 1531000000000, pe: 26, volume: 15000000, isStatic: true },
  TSM:   { price: 397.28, change: 4.50, changePercent: 1.15, yearHigh: 420, yearLow: 188.81, mktCap: 2060000000000, pe: 28, volume: 12000000, isStatic: true },
  AMD:   { price: 448.29, change: -8.30, changePercent: -1.82, yearHigh: 469.22, yearLow: 107.67, mktCap: 731000000000, pe: 110, volume: 48000000, isStatic: true },
  SOFI:  { price: 15.90, change: 0.25, changePercent: 1.60, yearHigh: 32.73, yearLow: 12.74, mktCap: 20000000000, pe: 55, volume: 55000000, isStatic: true },
  ...STATIC_QUOTES
}

// Datos de empresas (estructura del portafolio por defecto de compañías)
// Se usa como fallback para las dcf params estáticas que antes estaban en el frontend
export const STATIC_COMPANIES: Record<string, any> = {
  AAPL: {
    ticker: 'AAPL', name: 'Apple', exchange: 'NASDAQ', sector: 'Tecnología / Hardware', color: '#A2AAAD', logo: '',
    dcf: { baseFCF: 100000, sharesOutstanding: 15400, netDebt: 65000, wacc: 0.08, terminalGrowthRate: 0.025, scenarios: { bear: { growthRates: [0.05, 0.05, 0.04, 0.04, 0.03] }, base: { growthRates: [0.10, 0.09, 0.08, 0.08, 0.07] }, bull: { growthRates: [0.15, 0.14, 0.13, 0.12, 0.10] } } },
    keyMetrics: { roe: 140.0, debtToEquity: 1.4, grossMargin: 46.2, fcfMargin: 25.8 }
  },
  MSFT: {
    ticker: 'MSFT', name: 'Microsoft', exchange: 'NASDAQ', sector: 'Tecnología / Software', color: '#00A4EF', logo: 'M',
    dcf: { baseFCF: 75000, sharesOutstanding: 7430, netDebt: -45000, wacc: 0.08, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.08, 0.07, 0.06, 0.05, 0.04] }, base: { growthRates: [0.15, 0.14, 0.13, 0.12, 0.11] }, bull: { growthRates: [0.22, 0.20, 0.18, 0.16, 0.14] } } },
    keyMetrics: { roe: 38.5, debtToEquity: 0.28, grossMargin: 69.8, fcfMargin: 31.2 }
  },
  GOOGL: {
    ticker: 'GOOGL', name: 'Alphabet', exchange: 'NASDAQ', sector: 'Tecnología / IA', color: '#4285F4', logo: 'G',
    dcf: { baseFCF: 73300, sharesOutstanding: 12100, netDebt: 52000, wacc: 0.085, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.15, 0.14, 0.13, 0.12, 0.10] }, base: { growthRates: [0.28, 0.26, 0.24, 0.22, 0.20] }, bull: { growthRates: [0.38, 0.35, 0.32, 0.28, 0.25] } } },
    keyMetrics: { roe: 39.0, debtToEquity: 0.19, grossMargin: 60.4, fcfMargin: 17.3 }
  },
  AMZN: {
    ticker: 'AMZN', name: 'Amazon', exchange: 'NASDAQ', sector: 'Consumo / Cloud', color: '#FF9900', logo: 'A',
    dcf: { baseFCF: 50000, sharesOutstanding: 10750, netDebt: 109000, wacc: 0.09, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.15, 0.14, 0.12, 0.10, 0.08] }, base: { growthRates: [0.30, 0.28, 0.25, 0.22, 0.18] }, bull: { growthRates: [0.40, 0.38, 0.35, 0.30, 0.25] } } },
    keyMetrics: { roe: 23.3, debtToEquity: 0.45, grossMargin: 50.0, fcfMargin: 1.2 }
  },
  META: {
    ticker: 'META', name: 'Meta', exchange: 'NASDAQ', sector: 'Tecnología / Social Media', color: '#0866FF', logo: 'M',
    dcf: { baseFCF: 46100, sharesOutstanding: 2540, netDebt: 63000, wacc: 0.09, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.12, 0.10, 0.08, 0.07, 0.06] }, base: { growthRates: [0.22, 0.20, 0.18, 0.16, 0.14] }, bull: { growthRates: [0.32, 0.30, 0.28, 0.25, 0.22] } } },
    keyMetrics: { roe: 33.2, debtToEquity: 0.30, grossMargin: 81.0, fcfMargin: 28.0 }
  },
  ASML: {
    ticker: 'ASML', name: 'ASML', exchange: 'NASDAQ', sector: 'Semiconductores / Equipos', color: '#00A3E0', logo: 'A', fmpPremium: true,
    dcf: { baseFCF: 8200, sharesOutstanding: 393, netDebt: -4000, wacc: 0.085, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.10, 0.08, 0.08, 0.07, 0.06] }, base: { growthRates: [0.20, 0.18, 0.16, 0.14, 0.12] }, bull: { growthRates: [0.28, 0.26, 0.24, 0.22, 0.18] } } },
    keyMetrics: { roe: 55.0, debtToEquity: 0.22, grossMargin: 51.0, fcfMargin: 24.0 }
  },
  SOFI: {
    ticker: 'SOFI', name: 'SoFi', exchange: 'NASDAQ', sector: 'Fintech / Banca Digital', color: '#9B5DE5', logo: 'S',
    dcf: { baseFCF: 500, sharesOutstanding: 1260, netDebt: -1000, wacc: 0.11, terminalGrowthRate: 0.04, scenarios: { bear: { growthRates: [0.20, 0.15, 0.12, 0.10, 0.08] }, base: { growthRates: [0.45, 0.40, 0.35, 0.30, 0.25] }, bull: { growthRates: [0.60, 0.55, 0.50, 0.40, 0.30] } } },
    keyMetrics: { roe: 6.2, debtToEquity: 2.1, grossMargin: 62.0, fcfMargin: -5.0 }
  },
  HIMS: {
    ticker: 'HIMS', name: 'Hims & Hers', exchange: 'NYSE', sector: 'Salud Digital / Telehealth', color: '#00C4B4', logo: 'H', fmpPremium: true,
    dcf: { baseFCF: 200, sharesOutstanding: 225, netDebt: -350, wacc: 0.12, terminalGrowthRate: 0.04, scenarios: { bear: { growthRates: [0.15, 0.12, 0.10, 0.08, 0.06] }, base: { growthRates: [0.40, 0.35, 0.30, 0.25, 0.20] }, bull: { growthRates: [0.55, 0.50, 0.45, 0.35, 0.28] } } },
    keyMetrics: { roe: 12.0, debtToEquity: 0.1, grossMargin: 79.0, fcfMargin: 8.0 }
  },
  MA: {
    ticker: 'MA', name: 'Mastercard', exchange: 'NYSE', sector: 'Finanzas / Pagos', color: '#EB001B', logo: 'M', fmpPremium: true,
    dcf: { baseFCF: 14500, sharesOutstanding: 915, netDebt: 14000, wacc: 0.085, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.08, 0.07, 0.07, 0.06, 0.06] }, base: { growthRates: [0.14, 0.13, 0.12, 0.11, 0.10] }, bull: { growthRates: [0.20, 0.18, 0.16, 0.15, 0.13] } } },
    keyMetrics: { roe: 170.0, debtToEquity: 2.0, grossMargin: 75.0, fcfMargin: 47.0 }
  },
  TSM: {
    ticker: 'TSM', name: 'TSMC', exchange: 'NYSE', sector: 'Semiconductores / Fabricación', color: '#E31837', logo: 'T',
    dcf: { baseFCF: 34000, sharesOutstanding: 5185, netDebt: -25000, wacc: 0.09, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.12, 0.10, 0.08, 0.07, 0.06] }, base: { growthRates: [0.25, 0.22, 0.20, 0.18, 0.15] }, bull: { growthRates: [0.35, 0.32, 0.28, 0.25, 0.20] } } },
    keyMetrics: { roe: 36.9, debtToEquity: 0.25, grossMargin: 58.0, fcfMargin: 18.0 }
  },
  AMD: {
    ticker: 'AMD', name: 'AMD', exchange: 'NASDAQ', sector: 'Semiconductores / Diseño', color: '#ED1C24', logo: 'A',
    dcf: { baseFCF: 6700, sharesOutstanding: 1630, netDebt: -2000, wacc: 0.10, terminalGrowthRate: 0.03, scenarios: { bear: { growthRates: [0.15, 0.12, 0.10, 0.08, 0.07] }, base: { growthRates: [0.35, 0.32, 0.28, 0.25, 0.20] }, bull: { growthRates: [0.50, 0.45, 0.40, 0.35, 0.28] } } },
    keyMetrics: { roe: 8.1, debtToEquity: 0.04, grossMargin: 54.0, fcfMargin: 18.0 }
  }
}

async function fetchFMP(endpoint: string, ttl: number = CACHE_TTL.quote): Promise<any> {
  if (!API_KEY) {
    console.warn('[FMP API] Sin API KEY configurada. Retornando null.')
    return null
  }

  // Comprobar caché
  const cachedVal = cache.get(endpoint)
  if (cachedVal) {
    return cachedVal
  }

  try {
    const separator = endpoint.includes('?') ? '&' : '?'
    const url = `${BASE_URL}${endpoint}${separator}apikey=${API_KEY}`
    console.log(`[FMP API] Petición saliente: ${endpoint}`)
    
    // Use dynamic import or global fetch (Node 18+)
    const res = await (global as any).fetch(url)
    if (!res.ok) {
      throw new Error(`HTTP Error ${res.status}`)
    }
    const data = await res.json()

    if (data?.['Error Message']) {
      console.warn('[FMP API] Error devuelto por FMP:', data['Error Message'])
      return null
    }

    // Almacenar en caché
    cache.set(endpoint, data, ttl)
    return data
  } catch (err: any) {
    console.error(`[FMP API] Error consultando ${endpoint}:`, err.message)
    return null
  }
}

// Obtener cotización de un ticker
export async function getSingleQuote(ticker: string): Promise<any> {
  // Los tickers premium no se consultan si no hay API premium (según requerimiento de la app anterior)
  // Pero si el usuario tiene una API key real, intentamos. Si falla, el fallback los rescatará.
  const endpoint = `/quote?symbol=${ticker}`
  const data = await fetchFMP(endpoint, CACHE_TTL.quote)
  
  if (!data || !data[0]) {
    // Fallback a mock/estático si no hay respuesta
    return MOCK_QUOTES[ticker] || {
      symbol: ticker, price: 150.00, change: 0.00, changePercent: 0.00,
      yearHigh: 200.0, yearLow: 100.0, mktCap: 100000000000, pe: 20, volume: 1000000, isStatic: true
    }
  }

  const q = data[0]
  return {
    symbol: q.symbol,
    price: q.price,
    change: q.change,
    changePercent: q.changePercentage,
    open: q.open,
    high: q.dayHigh,
    low: q.dayLow,
    volume: q.volume,
    mktCap: q.marketCap,
    yearHigh: q.yearHigh,
    yearLow: q.yearLow,
    name: q.name,
    previousClose: q.previousClose,
    avg50: q.priceAvg50,
    avg200: q.priceAvg200,
    exchange: q.exchange,
  }
}

// Obtener cotizaciones y enriquecerlas con ratios TTM
export async function getEnrichedQuotes(tickers: string[]): Promise<Record<string, any>> {
  const result: Record<string, any> = {}

  await Promise.all(
    tickers.map(async (ticker) => {
      try {
        const quote = await getSingleQuote(ticker)
        
        // Enriquecer con ratios si no son estáticos (para ahorrar llamadas a la API)
        if (!quote.isStatic) {
          const ratiosData = await fetchFMP(`/ratios-ttm?symbol=${ticker}`, CACHE_TTL.financials)
          if (ratiosData && ratiosData[0]) {
            const r = ratiosData[0]
            quote.pe = r.priceToEarningsRatioTTM
            quote.ps = r.priceToSalesRatioTTM
            quote.pb = r.priceToBookRatioTTM
            quote.roe = r.returnOnEquityTTM != null ? r.returnOnEquityTTM * 100 : null
            quote.grossMargin = r.grossProfitMarginTTM != null ? r.grossProfitMarginTTM * 100 : null
            quote.netMargin = r.netProfitMarginTTM != null ? r.netProfitMarginTTM * 100 : null
            quote.debtToEquity = r.debtToEquityRatioTTM
            quote.peg = r.priceToEarningsGrowthRatioTTM
          }
        } else {
          // Si es un mock o estático, inyectar los ratios estáticos mapeados si existen
          const defaultData = STATIC_COMPANIES[ticker]?.keyMetrics
          if (defaultData) {
            quote.roe = quote.roe ?? defaultData.roe
            quote.grossMargin = quote.grossMargin ?? defaultData.grossMargin
            quote.netMargin = quote.netMargin ?? defaultData.fcfMargin // fcfMargin aprox netMargin en mock
            quote.debtToEquity = quote.debtToEquity ?? defaultData.debtToEquity
          }
        }

        result[ticker] = quote
      } catch (e) {
        // En caso de fallo total, inyectar mock
        result[ticker] = MOCK_QUOTES[ticker] || { symbol: ticker, price: 150.0 }
      }
    })
  )

  return result
}

// Obtener historial de precios semanal (12 semanas)
export async function getWeeklyHistory(ticker: string): Promise<any[]> {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - 12 * 7 - 7)
  const fromStr = from.toISOString().split('T')[0]
  const toStr = to.toISOString().split('T')[0]

  const endpoint = `/historical-price-eod/full?symbol=${ticker}&from=${fromStr}&to=${toStr}`
  const data = await fetchFMP(endpoint, CACHE_TTL.quote) // Caching de precios históricos

  const historyArray = Array.isArray(data) 
    ? data 
    : (data && Array.isArray(data.historical) ? data.historical : null);

  if (!historyArray || !historyArray.length) {
    return generateMockHistory(ticker)
  }

  const weeklyPoints: any[] = []
  const seenWeeks = new Set<string>()

  for (const d of historyArray) {
    const date = new Date(d.date + 'T00:00:00')
    const weekKey = getISOWeek(date)
    if (!seenWeeks.has(weekKey)) {
      seenWeeks.add(weekKey)
      weeklyPoints.push({
        date: d.date,
        close: d.close,
        volume: d.volume,
        change: d.change,
        changePercent: d.changePercent,
      })
    }
  }

  return weeklyPoints.reverse().slice(-12)
}

function getISOWeek(date: Date): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getFullYear()}-W${weekNo}`
}

function generateMockHistory(ticker: string): any[] {
  const base = MOCK_QUOTES[ticker]?.price || STATIC_QUOTES[ticker]?.price || 100
  const weeks = 12
  const result: any[] = []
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

// Obtener calendario de reportes (Earnings Calendar)
export async function getEarningsCalendar(tickers: string[]): Promise<any[]> {
  const from = new Date().toISOString().split('T')[0]
  const to = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const data = await fetchFMP(`/earning-calendar?from=${from}&to=${to}`, CACHE_TTL.calendar)
  
  if (!Array.isArray(data)) return []
  return data.filter((e: any) => tickers.includes(e.symbol))
}
