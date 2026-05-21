export interface QualityScoreWeights {
  roe: number
  fcfMargin: number
  debtToEquity: number
  grossMargin: number
}

export interface RulesConfigData {
  assetConcentrationLimit: number
  sectorConcentrationLimit: number
  debtToEquityLimit: number
  minMarginOfSafetyForBuy: number
  maxMarginOfSafetyForSell: number
  qualityScoreWeights: QualityScoreWeights
  qualityThresholds: {
    roe: [number, number][]
    fcf: [number, number][]
    debt: [number, number][]
    gross: [number, number][]
  }
}

export const DEFAULT_RULES_CONFIG: RulesConfigData = {
  assetConcentrationLimit: 20.0,
  sectorConcentrationLimit: 40.0,
  debtToEquityLimit: 1.5,
  minMarginOfSafetyForBuy: 20.0,
  maxMarginOfSafetyForSell: -20.0,
  qualityScoreWeights: {
    roe: 25.0,
    fcfMargin: 25.0,
    debtToEquity: 25.0,
    grossMargin: 25.0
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

/**
 * Función utilitaria para obtener el factor escalonado
 */
function getScaledFactor(value: number, thresholds: [number, number][], ascending = true): number {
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
 */
export function getCompanyQualityScore(company: any, quote: any = {}, config: RulesConfigData): number {
  const metrics = company?.keyMetrics || {}
  const q = quote || {}

  // Obtener ratios de mercado en tiempo real o fallback estático
  const roe = q.roe ?? metrics.roe ?? 15
  const fcfMargin = metrics.fcfMargin ?? 12
  const debtToEquity = q.debtToEquity ?? metrics.debtToEquity ?? 0.8
  const grossMargin = q.grossMargin ?? metrics.grossMargin ?? 45

  const weights = config.qualityScoreWeights
  const thresholds = config.qualityThresholds || DEFAULT_RULES_CONFIG.qualityThresholds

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

/**
 * Parsea un registro de la base de datos RulesConfig a la interfaz RulesConfigData
 */
export function parseDbRulesConfig(dbConfig: any): RulesConfigData {
  if (!dbConfig) return DEFAULT_RULES_CONFIG

  try {
    return {
      assetConcentrationLimit: dbConfig.assetConcentrationLimit,
      sectorConcentrationLimit: dbConfig.sectorConcentrationLimit,
      debtToEquityLimit: dbConfig.debtToEquityLimit,
      minMarginOfSafetyForBuy: dbConfig.minMarginOfSafetyForBuy,
      maxMarginOfSafetyForSell: dbConfig.maxMarginOfSafetyForSell,
      qualityScoreWeights: {
        roe: dbConfig.qualityWeightsRoe,
        fcfMargin: dbConfig.qualityWeightsFcfMargin,
        debtToEquity: dbConfig.qualityWeightsDebtToEquity,
        grossMargin: dbConfig.qualityWeightsGrossMargin
      },
      qualityThresholds: {
        roe: JSON.parse(dbConfig.qualityThresholdsRoe),
        fcf: JSON.parse(dbConfig.qualityThresholdsFcf),
        debt: JSON.parse(dbConfig.qualityThresholdsDebt),
        gross: JSON.parse(dbConfig.qualityThresholdsGross)
      }
    }
  } catch (e) {
    console.error('Error parseando RulesConfig de DB, usando fallback predeterminado:', e)
    return DEFAULT_RULES_CONFIG
  }
}
