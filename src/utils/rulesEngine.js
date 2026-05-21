// Motor de Reglas Financiero Dinámico

export const DEFAULT_CONFIG = {
  assetConcentrationLimit: 20,       // % máximo recomendado por activo
  sectorConcentrationLimit: 40,      // % máximo recomendado por sector
  debtToEquityLimit: 1.5,            // Ratio deuda/capital máximo
  minMarginOfSafetyForBuy: 20,       // % de descuento necesario para comprar
  maxMarginOfSafetyForSell: -20,     // % de sobrevaloración para vender/reducir
  qualityScoreWeights: {
    roe: 25,
    fcfMargin: 25,
    debtToEquity: 25,
    grossMargin: 25
  },
  qualityThresholds: {
    roe: [
      [25, 1.0],
      [15, 0.8],
      [10, 0.6],
      [5, 0.4]
    ],
    fcf: [
      [20, 1.0],
      [12, 0.8],
      [8, 0.6],
      [4, 0.4]
    ],
    debt: [
      [0.4, 1.0],
      [0.8, 0.8],
      [1.2, 0.6],
      [2.0, 0.4]
    ],
    gross: [
      [60, 1.0],
      [40, 0.8],
      [25, 0.6],
      [15, 0.4]
    ]
  }
}

const STORAGE_KEY = 'investment_rules_config'

/**
 * Recupera la configuración del motor de reglas de localStorage o retorna la por defecto.
 */
export function getRulesConfig() {
  if (typeof window === 'undefined') return DEFAULT_CONFIG
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      // Asegurar que todos los campos requeridos estén presentes (por si es una versión antigua)
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        qualityScoreWeights: {
          ...DEFAULT_CONFIG.qualityScoreWeights,
          ...(parsed.qualityScoreWeights || {})
        },
        qualityThresholds: {
          ...DEFAULT_CONFIG.qualityThresholds,
          ...(parsed.qualityThresholds || {})
        }
      }
    }
  } catch (e) {
    console.error('Error al cargar la configuración de reglas:', e)
  }
  return DEFAULT_CONFIG
}

/**
 * Guarda la configuración del motor de reglas en localStorage.
 */
export function saveRulesConfig(config) {
  if (typeof window === 'undefined') return
  if (!config || typeof config !== 'object') {
    console.warn('saveRulesConfig: configuración inválida, no se guardó.')
    return
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch (e) {
    console.error('Error al guardar la configuración de reglas:', e)
  }
}

/**
 * Función utilitaria reutilizable para obtener el factor escalonado
 */
function getScaledFactor(value, thresholds, ascending = true) {
  if (!Array.isArray(thresholds)) return 0.2

  const sorted = [...thresholds].sort((a, b) => {
    return ascending ? b[0] - a[0] : a[0] - b[0]
  })

  for (const [limit, factor] of sorted) {
    if (ascending ? value >= limit : value <= limit) {
      return factor
    }
  }
  return 0.2
}

/**
 * Calcula dinámicamente la puntuación de calidad de una empresa (0 a 100)
 * basándose en las ponderaciones provistas en la configuración.
 */
export function getCompanyQualityScore(company, quote = {}, config) {
  const metrics = company?.keyMetrics || {}
  const q = quote || {}

  // Obtener ratios de mercado en tiempo real o fallback estático
  const roe = q.roe ?? metrics.roe ?? 15
  const fcfMargin = metrics.fcfMargin ?? 12
  const debtToEquity = q.debtToEquity ?? metrics.debtToEquity ?? 0.8
  const grossMargin = q.grossMargin ?? metrics.grossMargin ?? 45

  const activeConfig = config ?? getRulesConfig()
  const weights = activeConfig.qualityScoreWeights
  const thresholds = activeConfig.qualityThresholds ?? DEFAULT_CONFIG.qualityThresholds

  // 1. ROE (Mayor es mejor)
  const roeFactor = getScaledFactor(roe, thresholds.roe, true)

  // 2. FCF Margin (Mayor es mejor)
  const fcfFactor = getScaledFactor(fcfMargin, thresholds.fcf, true)

  // 3. Debt to Equity (Menor es mejor)
  const debtFactor = getScaledFactor(debtToEquity, thresholds.debt, false)

  // 4. Gross Margin (Mayor es mejor)
  const grossFactor = getScaledFactor(grossMargin, thresholds.gross, true)

  const totalWeight = (weights.roe ?? 0) + (weights.fcfMargin ?? 0) + (weights.debtToEquity ?? 0) + (weights.grossMargin ?? 0)
  if (totalWeight === 0) return 0

  const weightedScore = (
    roeFactor * (weights.roe ?? 0) +
    fcfFactor * (weights.fcfMargin ?? 0) +
    debtFactor * (weights.debtToEquity ?? 0) +
    grossFactor * (weights.grossMargin ?? 0)
  )

  return Math.round((weightedScore / totalWeight) * 100)
}
