import { getRulesConfig } from './rulesEngine'

// Motor de cálculo DCF (Discounted Cash Flow) a 5 años con 3 escenarios

/**
 * Calcula el valor intrínseco por acción mediante DCF
 * @param {object} company - Datos de la compañía (dcf params)
 * @param {'bear'|'base'|'bull'} scenario
 * @returns {object} Resultado completo del análisis DCF
 */
export function calculateDCF(company, scenario) {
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
  const projectedFCFs = []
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
    // Porcentaje del valor que viene del Terminal Value
    terminalValuePct: (pvTerminalValue / enterpriseValue) * 100,
  }
}

/**
 * Calcula los 3 escenarios y el margen de seguridad vs precio actual
 */
export function calculateAllScenarios(company, currentPrice, config) {
  const bear = calculateDCF(company, 'bear')
  const base = calculateDCF(company, 'base')
  const bull = calculateDCF(company, 'bull')

  const marginOfSafety = (scenario) =>
    currentPrice ? ((scenario.intrinsicValue - currentPrice) / currentPrice) * 100 : null

  return {
    bear: { ...bear, marginOfSafety: marginOfSafety(bear) },
    base: { ...base, marginOfSafety: marginOfSafety(base) },
    bull: { ...bull, marginOfSafety: marginOfSafety(bull) },
    currentPrice,
    // Recomendación basada en el escenario base
    recommendation: getRecommendation(base.intrinsicValue, currentPrice, config),
  }
}

function getRecommendation(intrinsicValue, currentPrice, config) {
  if (!currentPrice) return null
  const margin = (intrinsicValue - currentPrice) / currentPrice

  const activeConfig = config || getRulesConfig()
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

/**
 * Datos para el gráfico de barras de escenarios
 */
export function buildScenarioChartData(scenarios) {
  return [
    {
      name: 'Bajista',
      value: Math.max(0, scenarios.bear.intrinsicValue),
      color: '#f87171',
    },
    {
      name: 'Base',
      value: Math.max(0, scenarios.base.intrinsicValue),
      color: '#60a5fa',
    },
    {
      name: 'Alcista',
      value: Math.max(0, scenarios.bull.intrinsicValue),
      color: '#34d399',
    },
  ]
}

/**
 * Datos para el gráfico de FCF proyectado
 */
export function buildFCFChartData(company) {
  const years = ['Año 1', 'Año 2', 'Año 3', 'Año 4', 'Año 5']
  const bear = calculateDCF(company, 'bear')
  const base = calculateDCF(company, 'base')
  const bull = calculateDCF(company, 'bull')

  return years.map((year, i) => ({
    year,
    Bajista: Math.round(bear.projectedFCFs[i]),
    Base: Math.round(base.projectedFCFs[i]),
    Alcista: Math.round(bull.projectedFCFs[i]),
  }))
}
