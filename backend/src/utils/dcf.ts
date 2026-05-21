import { RulesConfigData, DEFAULT_RULES_CONFIG } from './rulesEngine'

export interface DCFResult {
  scenario: 'bear' | 'base' | 'bull'
  projectedFCFs: number[]
  pvFCFs: number[]
  sumPVFCFs: number
  terminalValue: number
  pvTerminalValue: number
  enterpriseValue: number
  equityValue: number
  intrinsicValue: number
  terminalValuePct: number
  marginOfSafety: number | null
}

export interface RecommendationResult {
  action: 'COMPRAR' | 'ACUMULAR' | 'MANTENER' | 'REDUCIR' | 'VENDER'
  color: string
  detail: string
}

export interface AllScenariosResult {
  bear: DCFResult
  base: DCFResult
  bull: DCFResult
  currentPrice: number
  recommendation: RecommendationResult | null
}

/**
 * Calcula el valor intrínseco por acción mediante DCF para un escenario específico
 */
export function calculateDCF(company: any, scenario: 'bear' | 'base' | 'bull'): Omit<DCFResult, 'marginOfSafety'> {
  const {
    baseFCF,
    sharesOutstanding,
    netDebt,
    wacc,
    terminalGrowthRate,
    scenarios,
  } = company.dcf

  const { growthRates } = scenarios[scenario]

  // Proyectar FCF para los próximos 5 años
  const projectedFCFs: number[] = []
  let currentFCF = baseFCF

  for (let i = 0; i < 5; i++) {
    currentFCF = currentFCF * (1 + growthRates[i])
    projectedFCFs.push(currentFCF)
  }

  // Valor presente de cada FCF
  const pvFCFs = projectedFCFs.map(
    (fcf, i) => fcf / Math.pow(1 + wacc, i + 1)
  )
  const sumPVFCFs = pvFCFs.reduce((acc, pv) => acc + pv, 0)

  // Valor terminal (Gordon Growth Model)
  const terminalFCF = projectedFCFs[4]
  const terminalValue = (terminalFCF * (1 + terminalGrowthRate)) / (wacc - terminalGrowthRate)
  const pvTerminalValue = terminalValue / Math.pow(1 + wacc, 5)

  // Enterprise Value = PV FCFs + PV Terminal Value
  const enterpriseValue = sumPVFCFs + pvTerminalValue

  // Equity Value = EV - Net Debt (negativo = caja neta suma)
  const equityValue = enterpriseValue - netDebt

  // Valor intrínseco por acción
  const intrinsicValue = equityValue / sharesOutstanding

  return {
    scenario,
    projectedFCFs,
    pvFCFs,
    sumPVFCFs,
    terminalValue,
    pvTerminalValue,
    enterpriseValue,
    equityValue,
    intrinsicValue,
    terminalValuePct: (pvTerminalValue / enterpriseValue) * 100,
  }
}

/**
 * Calcula los 3 escenarios y el margen de seguridad vs precio actual
 */
export function calculateAllScenarios(company: any, currentPrice: number, config: RulesConfigData): AllScenariosResult {
  const bearData = calculateDCF(company, 'bear')
  const baseData = calculateDCF(company, 'base')
  const bullData = calculateDCF(company, 'bull')

  const marginOfSafety = (intrinsicValue: number) =>
    currentPrice ? ((intrinsicValue - currentPrice) / currentPrice) * 100 : null

  const bear: DCFResult = { ...bearData, marginOfSafety: marginOfSafety(bearData.intrinsicValue) }
  const base: DCFResult = { ...baseData, marginOfSafety: marginOfSafety(baseData.intrinsicValue) }
  const bull: DCFResult = { ...bullData, marginOfSafety: marginOfSafety(bullData.intrinsicValue) }

  return {
    bear,
    base,
    bull,
    currentPrice,
    recommendation: getRecommendation(base.intrinsicValue, currentPrice, config),
  }
}

/**
 * Genera la recomendación y el badge de color según las reglas configuradas
 */
function getRecommendation(intrinsicValue: number, currentPrice: number, config: RulesConfigData): RecommendationResult | null {
  if (!currentPrice) return null
  const margin = (intrinsicValue - currentPrice) / currentPrice

  const activeConfig = config ?? DEFAULT_RULES_CONFIG
  const buyThreshold = activeConfig.minMarginOfSafetyForBuy / 100
  const sellThreshold = activeConfig.maxMarginOfSafetyForSell / 100

  if (margin >= buyThreshold) {
    return { action: 'COMPRAR', color: 'emerald', detail: `Subvalorada un ${(margin * 100).toFixed(0)}% vs precio actual` }
  }
  
  const moderateDiscount = Math.max(0.05, buyThreshold / 3)
  if (margin >= moderateDiscount) {
    return { action: 'ACUMULAR', color: 'blue', detail: `Ligero descuento del ${(margin * 100).toFixed(0)}%` }
  }
  
  if (margin >= sellThreshold) {
    return { action: 'MANTENER', color: 'yellow', detail: 'Cotizando cerca de valor razonable' }
  }
  
  const extremeOvervalue = sellThreshold - 0.10
  if (margin >= extremeOvervalue) {
    return { action: 'REDUCIR', color: 'orange', detail: `Sobrevalorada un ${(Math.abs(margin) * 100).toFixed(0)}%` }
  }
  
  return { action: 'VENDER', color: 'red', detail: `Muy sobrevalorada (${(Math.abs(margin) * 100).toFixed(0)}% sobre valor)` }
}
