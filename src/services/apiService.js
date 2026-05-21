const BASE_URL = 'http://localhost:3001/api'

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  }

  const config = {
    ...options,
    headers
  }

  try {
    const response = await fetch(url, config)
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `HTTP ${response.status}`)
    }
    return await response.json()
  } catch (err) {
    console.error(`[API Service Error] en ${endpoint}:`, err.message)
    throw err
  }
}

export const apiService = {
  // Configuración de Reglas
  async getRules() {
    return request('/rules')
  },

  async saveRules(config) {
    return request('/rules', {
      method: 'POST',
      body: JSON.stringify(config)
    })
  },

  // Portafolio (posiciones actuales)
  async getPortfolio() {
    return request('/portfolio')
  },

  // Registrar Transacciones (Compra/Venta/Ajuste)
  async addTransaction(transaction) {
    return request('/portfolio/transaction', {
      method: 'POST',
      body: JSON.stringify(transaction)
    })
  },

  // Eliminar posición por completo
  async deletePosition(ticker) {
    return request(`/portfolio/position/${ticker}`, {
      method: 'DELETE'
    })
  },

  // Historial de cambios/transacciones
  async getTransactionHistory() {
    return request('/portfolio/history')
  },

  // Reporte de Insights, riesgos y radar
  async getInsights() {
    return request('/insights')
  },

  // Historial de cotización semanal para gráficos
  async getStockHistory(ticker) {
    return request(`/stocks/history/${ticker}`)
  },

  // Cotizaciones en tiempo real enriquecidas
  async getStockQuotes(tickers = []) {
    const query = tickers.length ? `?tickers=${tickers.join(',')}` : ''
    return request(`/stocks/quotes${query}`)
  },

  // Calendario de reportes de ganancias
  async getEarningsCalendar() {
    return request('/stocks/calendar')
  },

  // Obtener estado de la API FMP en el backend
  async getStatus() {
    return request('/status')
  }
}
