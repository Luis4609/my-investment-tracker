// Capa de acceso a Financial Modeling Prep API — endpoints "stable" (post agosto 2025)
// Docs: https://site.financialmodelingprep.com/developer/docs
// Free tier: 250 requests/día — batch quotes no disponible, se hacen individuales

const BASE_URL = 'https://financialmodelingprep.com/stable'
const API_KEY = import.meta.env.VITE_FMP_API_KEY || ''

const CACHE_PREFIX = 'fmp_cache_'
const CACHE_TTL_MS = {
  quote: 30 * 60 * 1000,
  financials: 24 * 60 * 60 * 1000,
  calendar: 60 * 60 * 1000,
}

function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { data, ts, ttl } = JSON.parse(raw)
    if (Date.now() - ts > ttl) return null
    return data
  } catch {
    return null
  }
}

function cacheSet(key, data, ttl) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, ts: Date.now(), ttl }))
  } catch {
    // localStorage lleno
  }
}

async function fetchFMP(endpoint, ttlKey = 'quote') {
  if (!API_KEY) return null

  const cacheKey = endpoint
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  try {
    const separator = endpoint.includes('?') ? '&' : '?'
    const url = `${BASE_URL}${endpoint}${separator}apikey=${API_KEY}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()

    if (data?.['Error Message']) {
      console.warn('[FMP API] Error:', data['Error Message'])
      return null
    }

    cacheSet(cacheKey, data, CACHE_TTL_MS[ttlKey])
    return data
  } catch (err) {
    console.warn('[FMP API]', endpoint, err.message)
    return null
  }
}

// Cotización de un solo ticker (free plan no permite batch con comas)
async function fetchSingleQuote(ticker) {
  const data = await fetchFMP(`/quote?symbol=${ticker}`, 'quote')
  if (!data?.[0]) return null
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

// Cotizaciones para múltiples tickers (en paralelo, uno a uno)
export async function fetchQuotes(tickers) {
  const results = await Promise.allSettled(
    tickers.map((t) => fetchSingleQuote(t))
  )

  const quotes = {}
  results.forEach((result, i) => {
    if (result.status === 'fulfilled' && result.value) {
      quotes[tickers[i]] = result.value
    }
  })
  return quotes
}

// Ratios TTM para obtener P/E, P/S, ROE, márgenes, etc.
export async function fetchRatiosTTM(ticker) {
  const data = await fetchFMP(`/ratios-ttm?symbol=${ticker}`, 'financials')
  if (!data?.[0]) return null
  const r = data[0]
  return {
    pe: r.priceToEarningsRatioTTM,
    ps: r.priceToSalesRatioTTM,
    pb: r.priceToBookRatioTTM,
    roe: r.returnOnEquityTTM != null ? r.returnOnEquityTTM * 100 : null,  // no está en ratios, lo sacamos de key-metrics
    grossMargin: r.grossProfitMarginTTM != null ? r.grossProfitMarginTTM * 100 : null,
    netMargin: r.netProfitMarginTTM != null ? r.netProfitMarginTTM * 100 : null,
    operatingMargin: r.operatingProfitMarginTTM != null ? r.operatingProfitMarginTTM * 100 : null,
    debtToEquity: r.debtToEquityRatioTTM,
    currentRatio: r.currentRatioTTM,
    peg: r.priceToEarningsGrowthRatioTTM,
    priceToFCF: r.priceToFreeCashFlowRatioTTM,
  }
}

// Key metrics TTM — incluye ROE, FCF yield, etc.
export async function fetchKeyMetrics(ticker) {
  const data = await fetchFMP(`/key-metrics-ttm?symbol=${ticker}`, 'financials')
  if (!data?.[0]) return null
  const m = data[0]
  return {
    marketCap: m.marketCap,
    enterpriseValue: m.enterpriseValueTTM,
    roe: m.returnOnEquityTTM != null ? m.returnOnEquityTTM * 100 : null,
    roa: m.returnOnAssetsTTM != null ? m.returnOnAssetsTTM * 100 : null,
    roic: m.returnOnInvestedCapitalTTM != null ? m.returnOnInvestedCapitalTTM * 100 : null,
    fcfYield: m.freeCashFlowYieldTTM != null ? m.freeCashFlowYieldTTM * 100 : null,
    earningsYield: m.earningsYieldTTM != null ? m.earningsYieldTTM * 100 : null,
    evToEBITDA: m.evToEBITDATTM,
    evToSales: m.evToSalesTTM,
    netDebtToEBITDA: m.netDebtToEBITDATTM,
    currentRatio: m.currentRatioTTM,
  }
}

// Precio histórico diario (para construir gráfico semanal)
export async function fetchWeeklyHistory(ticker, weeks = 12) {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - weeks * 7 - 7)
  const fromStr = from.toISOString().split('T')[0]
  const toStr = to.toISOString().split('T')[0]

  const data = await fetchFMP(
    `/historical-price-eod/full?symbol=${ticker}&from=${fromStr}&to=${toStr}`,
    'quote'
  )
  if (!Array.isArray(data) || !data.length) return []

  // Data viene ordenada descendente (más reciente primero)
  // Filtrar solo viernes para obtener cierres semanales
  const weeklyPoints = []
  const seenWeeks = new Set()

  for (const d of data) {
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

  // Revertir para orden cronológico ascendente y limitar a N semanas
  return weeklyPoints.reverse().slice(-weeks)
}

function getISOWeek(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7)
  return `${d.getFullYear()}-W${weekNo}`
}

// Earnings calendar — devuelve vacío si no hay datos (free plan limitado)
export async function fetchEarningsCalendar(tickers) {
  const from = new Date().toISOString().split('T')[0]
  const to = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const data = await fetchFMP(`/earning-calendar?from=${from}&to=${to}`, 'calendar')
  if (!Array.isArray(data)) return []
  return data.filter((e) => tickers.includes(e.symbol))
}
