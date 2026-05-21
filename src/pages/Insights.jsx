import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  Sparkles, 
  Copy, 
  Check, 
  ArrowUpRight, 
  DollarSign, 
  Layers, 
  AlertTriangle, 
  Calendar, 
  Info,
  Activity,
  Briefcase,
  Sliders,
  RotateCcw,
  Save,
  CheckCircle2
} from 'lucide-react'
import { useQuotes } from '../hooks/useStockData'
import { COMPANIES, COMPANY_LIST } from '../data/companies'
import { fmt, changeColor, changeBg } from '../utils/formatters'
import { useCurrency } from '../context/CurrencyContext'
import { apiService } from '../services/apiService'

const TARGETS_KEY = 'investment_portfolio_targets'

const DEFAULT_RULES = {
  assetConcentrationLimit: 20,
  sectorConcentrationLimit: 40,
  debtToEquityLimit: 1.5,
  minMarginOfSafetyForBuy: 20,
  maxMarginOfSafetyForSell: -20,
  qualityScoreWeights: {
    roe: 25,
    fcfMargin: 25,
    debtToEquity: 25,
    grossMargin: 25
  }
}

export default function Insights() {
  const { currency } = useCurrency()
  const queryClient = useQueryClient()

  // --- React Query Queries ---
  const { data: portfolioData, isLoading: isLoadingPortfolio } = useQuery({
    queryKey: ['portfolio'],
    queryFn: () => apiService.getPortfolio(),
  })

  const { data: dbRules, isLoading: isLoadingRules } = useQuery({
    queryKey: ['rulesConfig'],
    queryFn: () => apiService.getRules(),
  })

  const { data: insightsData, isLoading: isLoadingInsights } = useQuery({
    queryKey: ['insights'],
    queryFn: () => apiService.getInsights(),
  })

  // --- Estado Local ---
  const [copied, setCopied] = useState(false)
  const [config, setConfig] = useState(DEFAULT_RULES)
  const [tempConfig, setTempConfig] = useState(DEFAULT_RULES)
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Sincronizar reglas del backend
  useEffect(() => {
    if (dbRules) {
      setConfig(dbRules)
      setTempConfig(dbRules)
    }
  }, [dbRules])

  // Objetivos de rebalanceo locales
  const [targets] = useState(() => {
    try {
      const saved = localStorage.getItem(TARGETS_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  const positions = portfolioData?.positions || []
  const totals = portfolioData?.totals || { costValue: 0, currentValue: 0, totalGain: 0, totalGainPercent: 0 }

  const customTickers = positions.map((p) => p.ticker)
  const { data: quotes } = useQuotes(customTickers)

  // --- Mutation para guardar reglas ---
  const saveRulesMutation = useMutation({
    mutationFn: (newConfig) => apiService.saveRules(newConfig),
    onSuccess: (savedConfig) => {
      queryClient.setQueryData(['rulesConfig'], savedConfig)
      // Invalidar consultas para forzar el recálculo en cascada
      queryClient.invalidateQueries({ queryKey: ['portfolio'] })
      queryClient.invalidateQueries({ queryKey: ['insights'] })
      setConfig(savedConfig)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    }
  })

  const handleRangeChange = (key, val) => {
    setTempConfig(prev => ({
      ...prev,
      [key]: val
    }))
  }

  const handleWeightChange = (key, val) => {
    setTempConfig(prev => ({
      ...prev,
      qualityScoreWeights: {
        ...prev.qualityScoreWeights,
        [key]: val
      }
    }))
  }

  const distributeEqually = () => {
    setTempConfig(prev => ({
      ...prev,
      qualityScoreWeights: {
        roe: 25,
        fcfMargin: 25,
        debtToEquity: 25,
        grossMargin: 25
      }
    }))
  }

  const resetToFactoryDefaults = () => {
    if (window.confirm('¿Restablecer todas las reglas a los valores predeterminados de fábrica?')) {
      saveRulesMutation.mutate(DEFAULT_RULES)
    }
  }

  const saveConfigChanges = () => {
    saveRulesMutation.mutate(tempConfig)
  }

  const totalWeightsSum = (tempConfig.qualityScoreWeights?.roe || 0) +
                          (tempConfig.qualityScoreWeights?.fcfMargin || 0) +
                          (tempConfig.qualityScoreWeights?.debtToEquity || 0) +
                          (tempConfig.qualityScoreWeights?.grossMargin || 0)

  if (isLoadingPortfolio || isLoadingRules) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-t-2 border-blue-500 border-solid rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 text-xs font-semibold">Cargando reporte de diagnóstico de cartera...</p>
        </div>
      </div>
    )
  }

  if (positions.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mx-auto">
          <Briefcase size={22} />
        </div>
        <h2 className="text-base font-semibold text-white">No tienes posiciones registradas</h2>
        <p className="text-slate-400 text-xs leading-relaxed">
          Para ver el análisis automatizado de riesgos y oportunidades, primero debes añadir activos a tu cartera en la pestaña de **Portfolio**.
        </p>
        <div className="pt-2">
          <a
            href="/portfolio"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs px-4 py-2 rounded-lg font-semibold transition-colors"
          >
            Ir a Mi Portfolio
          </a>
        </div>
      </div>
    )
  }

  const portfolioTotal = totals.currentValue || 0

  // 2. Riesgo de Concentración de Activos
  const assetBreakdown = positions.map(pos => {
    const weight = portfolioTotal ? (pos.currentValue / portfolioTotal) * 100 : 0
    return { ticker: pos.ticker, value: pos.currentValue, weight }
  }).sort((a, b) => b.weight - a.weight)

  const maxAsset = assetBreakdown[0]
  const assetLimit = config.assetConcentrationLimit
  const assetModerateLimit = assetLimit * 0.75
  const assetConcentrationRisk = maxAsset.weight > assetLimit
    ? { level: 'Alto', color: 'text-red-400', desc: `Tu mayor posición (${maxAsset.ticker}) representa el ${maxAsset.weight.toFixed(1)}% de tu cartera. El límite saludable configurado es < ${assetLimit}% por activo.` }
    : maxAsset.weight > assetModerateLimit
    ? { level: 'Moderado', color: 'text-yellow-400', desc: `Tu mayor posición (${maxAsset.ticker}) es del ${maxAsset.weight.toFixed(1)}%. Está en rango de alerta (límite configurado: ${assetLimit}%).` }
    : { level: 'Bajo', color: 'text-emerald-400', desc: `Tu cartera está bien diversificada por activos. La posición máxima es ${maxAsset.ticker} con un ${maxAsset.weight.toFixed(1)}% (límite: ${assetLimit}%).` }

  // 3. Riesgo de Concentración de Sectores
  const sectorBreakdown = {}
  positions.forEach(pos => {
    const sector = pos.sector || 'Otros / Personalizado'
    if (!sectorBreakdown[sector]) {
      sectorBreakdown[sector] = 0
    }
    sectorBreakdown[sector] += pos.currentValue
  })

  const sectorList = Object.entries(sectorBreakdown).map(([name, val]) => {
    const weight = portfolioTotal ? (val / portfolioTotal) * 100 : 0
    return { name, value: val, weight }
  }).sort((a, b) => b.weight - a.weight)

  const maxSector = sectorList[0]
  const sectorLimit = config.sectorConcentrationLimit
  const sectorModerateLimit = sectorLimit * 0.625
  const sectorConcentrationRisk = maxSector.weight > sectorLimit
    ? { level: 'Alto', color: 'text-red-400', desc: `El sector '${maxSector.name}' representa el ${maxSector.weight.toFixed(1)}% de tu cartera. Límite saludable configurado: < ${sectorLimit}% por sector.` }
    : maxSector.weight > sectorModerateLimit
    ? { level: 'Moderado', color: 'text-yellow-400', desc: `El sector '${maxSector.name}' tiene un peso del ${maxSector.weight.toFixed(1)}%. Rango de alerta (límite: ${sectorLimit}%).` }
    : { level: 'Bajo', color: 'text-emerald-400', desc: `Excelente distribución sectorial. Tu mayor sector es '${maxSector.name}' con un ${maxSector.weight.toFixed(1)}% (límite: ${sectorLimit}%).` }

  // 4. Riesgo de Apalancamiento / Deuda
  let totalWeightedDebtToEquity = 0
  const leveragedCompanies = []

  positions.forEach(pos => {
    const q = quotes?.[pos.ticker] || {}
    const debtToEquity = q.debtToEquity ?? 0.5
    const weight = portfolioTotal ? pos.currentValue / portfolioTotal : 0

    totalWeightedDebtToEquity += debtToEquity * weight

    if (debtToEquity > config.debtToEquityLimit) {
      leveragedCompanies.push({ ticker: pos.ticker, debtToEquity, name: pos.name })
    }
  })

  // 5. Riesgo de Valoración (Métricas DCF del Portfolio)
  let valuationStats = { comprar: 0, acumular: 0, mantener: 0, reducir: 0, vender: 0, sinModelo: 0 }
  positions.forEach(pos => {
    const weight = portfolioTotal ? (pos.currentValue / portfolioTotal) * 100 : 0
    const dcf = pos.dcf

    if (dcf) {
      const action = dcf.recommendation?.action
      if (action === 'COMPRAR') valuationStats.comprar += weight
      else if (action === 'ACUMULAR') valuationStats.acumular += weight
      else if (action === 'MANTENER') valuationStats.mantener += weight
      else if (action === 'REDUCIR') valuationStats.reducir += weight
      else if (action === 'VENDER') valuationStats.vender += weight
    } else {
      valuationStats.sinModelo += weight
    }
  })

  const totalUndervalued = valuationStats.comprar + valuationStats.acumular
  const totalOvervalued = valuationStats.reducir + valuationStats.vender

  const valuationRisk = totalOvervalued > 40
    ? { level: 'Alto', color: 'text-red-400', desc: `El ${totalOvervalued.toFixed(0)}% de tu cartera cotiza por encima de su valor intrínseco estimado (Reducir/Vender). Estás expuesto a una corrección.` }
    : totalUndervalued > 50
    ? { level: 'Bajo (Oportunidad)', color: 'text-emerald-400', desc: `El ${totalUndervalued.toFixed(0)}% de tu cartera cotiza con descuento (Comprar/Acumular). Es un excelente momento para acumular.` }
    : { level: 'Moderado', color: 'text-yellow-400', desc: `Tu valoración de cartera está equilibrada. El ${totalUndervalued.toFixed(0)}% está infravalorado y el ${totalOvervalued.toFixed(0)}% sobrevalorado.` }

  // 6. Riesgo Cambiario (USD vs EUR)
  let usdValue = 0
  let eurValue = 0
  positions.forEach(pos => {
    const company = COMPANIES[pos.ticker]
    const currencyPref = company?.dcf?.currency || 'USD'
    if (currencyPref === 'USD') {
      usdValue += pos.currentValue
    } else {
      eurValue += pos.currentValue
    }
  })

  const usdWeight = portfolioTotal ? (usdValue / portfolioTotal) * 100 : 0
  const eurWeight = portfolioTotal ? (eurValue / portfolioTotal) * 100 : 0

  // 7. Radar de Descuentos DCF usando el radar calculado en el servidor
  const radarList = insightsData?.radar || []
  const topDiscounts = radarList
    .filter(item => (item.marginOfSafety || 0) > 0)
    .sort((a, b) => (b.marginOfSafety || 0) - (a.marginOfSafety || 0))
    .slice(0, 3)

  // 8. Oportunidades de Rebalanceo
  const rebalancingOpps = []
  positions.forEach(pos => {
    const currentWeight = portfolioTotal ? (pos.currentValue / portfolioTotal) * 100 : 0
    const targetWeight = targets[pos.ticker] || 0

    if (targetWeight > 0 && currentWeight < targetWeight) {
      const targetValue = (targetWeight / 100) * portfolioTotal
      const valueDiff = targetValue - pos.currentValue
      rebalancingOpps.push({
        ticker: pos.ticker,
        currentWeight,
        targetWeight,
        valueDiff,
        sharesToBuy: pos.currentPrice ? valueDiff / pos.currentPrice : 0
      })
    }
  })
  rebalancingOpps.sort((a, b) => b.valueDiff - a.valueDiff)

  // 9. Próximos catalizadores corporativos
  const upcomingCatalysts = []
  positions.forEach(pos => {
    const company = COMPANIES[pos.ticker]
    if (company && company.upcomingEvents) {
      company.upcomingEvents.forEach(event => {
        const days = fmt.daysUntil(event.date)
        if (days !== null && days >= 0 && days <= 21) {
          upcomingCatalysts.push({
            ticker: pos.ticker,
            logo: company.logo || pos.logo,
            color: company.color || pos.color,
            ...event,
            days
          })
        }
      })
    }
  })
  upcomingCatalysts.sort((a, b) => a.days - b.days)

  // 10. Generar reporte semanal en Markdown
  const generateMarkdownReport = () => {
    const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
    
    let md = `# Reporte Semanal de Portfolio y Análisis de Riesgos\n`
    md += `*Fecha: ${dateStr} | Divisa Principal: ${currency}*\n\n`
    
    md += `## 1. Resumen de Cartera\n`
    md += `- **Valor Total**: ${fmt.currency(portfolioTotal)}\n`
    md += `- **Riesgo de Concentración**: Activos (${assetConcentrationRisk.level}), Sectores (${sectorConcentrationRisk.level})\n`
    md += `- **Riesgo de Deuda (Ponderado)**: ${totalWeightedDebtToEquity.toFixed(2)}x\n`
    md += `- **Riesgo de Valoración**: ${valuationRisk.level} (${totalUndervalued.toFixed(0)}% infravalorado, ${totalOvervalued.toFixed(0)}% sobrevalorado)\n`
    md += `- **Exposición Cambiaria**: USD ${usdWeight.toFixed(0)}% / EUR ${eurWeight.toFixed(0)}%\n\n`
    
    md += `## 2. Diagnóstico del Analista\n`
    md += `*   **Concentración**: ${assetConcentrationRisk.desc}\n`
    md += `*   **Sectores**: ${sectorConcentrationRisk.desc}\n`
    md += `*   **Deuda**: El ratio deuda/capital ponderado es de ${totalWeightedDebtToEquity.toFixed(2)}x. `
    if (leveragedCompanies.length > 0) {
      md += `Empresas con apalancamiento elevado: ${leveragedCompanies.map(c => `${c.ticker} (${c.debtToEquity.toFixed(1)}x)`).join(', ')} (límite: ${config.debtToEquityLimit}x). `
    } else {
      md += `Ninguna posición tiene apalancamiento excesivo (límite: ${config.debtToEquityLimit}x). `
    }
    md += `\n*   **Valoración**: ${valuationRisk.desc}\n\n`
    
    md += `## 3. Oportunidades Clave Identificadas\n`
    if (topDiscounts.length > 0) {
      md += `### Radar de Descuentos DCF:\n`
      topDiscounts.forEach((item, i) => {
        md += `${i + 1}. **${item.ticker}** (${item.name}) - Descuento: +${item.marginOfSafety.toFixed(1)}% | Calidad: ${item.qualityScore}/100 | Recomendación: ${item.recommendation?.action || '—'}\n`
      })
    }
    
    if (rebalancingOpps.length > 0) {
      md += `\n### Compras Sugeridas por Rebalanceo:\n`
      rebalancingOpps.slice(0, 3).forEach(opp => {
        md += `- **${opp.ticker}**: Falta agregar **${fmt.currency(opp.valueDiff)}** (~${opp.sharesToBuy.toFixed(2)} acciones) para subir de ${opp.currentWeight.toFixed(1)}% a tu objetivo de ${opp.targetWeight}%\n`
      })
    }

    if (upcomingCatalysts.length > 0) {
      md += `\n### Próximos Eventos en Cartera:\n`
      upcomingCatalysts.forEach(cat => {
        md += `- **${cat.ticker}**: ${cat.title} el ${fmt.date(cat.date)} (en ${cat.days} días)\n`
      })
    }
    
    return md
  }

  const copyToClipboard = () => {
    const md = generateMarkdownReport()
    navigator.clipboard.writeText(md)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Top Banner - AI Assistant style */}
      <div className="bg-gradient-to-r from-blue-900/40 via-indigo-950/40 to-slate-900/60 border border-blue-500/20 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30 flex-shrink-0 animate-pulse">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              Analista de Riesgos y Oportunidades
              <span className="bg-blue-500/20 text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-medium border border-blue-500/30">
                Automático
              </span>
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Escaneo dinámico semanal de fundamentales, valoraciones intrínsecas y asignaciones de activos.
            </p>
          </div>
        </div>
        <button
          onClick={copyToClipboard}
          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border border-slate-700/80 active:scale-95"
        >
          {copied ? (
            <>
              <Check size={14} className="text-emerald-400" />
              ¡Reporte Copiado!
            </>
          ) : (
            <>
              <Copy size={14} />
              Copiar Informe Semanal
            </>
          )}
        </button>
      </div>

      {/* Configuration Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden transition-all duration-300">
        <button
          onClick={() => {
            setIsConfigOpen(!isConfigOpen)
            if (!isConfigOpen && dbRules) {
              setTempConfig(dbRules)
            }
          }}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-850/50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Sliders size={16} />
            </div>
            <div>
              <span className="text-xs font-semibold text-white">Configuración del Motor de Reglas</span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Personaliza los umbrales de diversificación, apalancamiento, DCF y calidad.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saveSuccess && (
              <span className="text-emerald-400 text-[10px] font-semibold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <CheckCircle2 size={11} /> ¡Reglas aplicadas!
              </span>
            )}
            <span className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700 transition-colors font-semibold">
              {isConfigOpen ? 'Ocultar' : 'Ajustar'}
            </span>
          </div>
        </button>

        {isConfigOpen && (
          <div className="p-5 border-t border-slate-850 bg-slate-950/20 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Diversification Limits */}
              <div className="space-y-4 p-4 bg-slate-950/60 border border-slate-850 rounded-xl">
                <h4 className="text-[11px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Límites de Diversificación
                </h4>
                
                {/* Asset Concentration */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Máx. por Activo</span>
                    <span className="text-blue-400 font-bold tabular-nums">{tempConfig.assetConcentrationLimit}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="1"
                    value={tempConfig.assetConcentrationLimit}
                    onChange={(e) => handleRangeChange('assetConcentrationLimit', parseInt(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                  <p className="text-[9px] text-slate-500 leading-normal">
                    Alerta cuando un activo individual supera este peso en cartera.
                  </p>
                </div>

                {/* Sector Concentration */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Máx. por Sector</span>
                    <span className="text-blue-400 font-bold tabular-nums">{tempConfig.sectorConcentrationLimit}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="80"
                    step="5"
                    value={tempConfig.sectorConcentrationLimit}
                    onChange={(e) => handleRangeChange('sectorConcentrationLimit', parseInt(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                  <p className="text-[9px] text-slate-500 leading-normal">
                    Límite para evitar riesgos sectoriales en una sola industria.
                  </p>
                </div>
              </div>

              {/* Debt & DCF Thresholds */}
              <div className="space-y-4 p-4 bg-slate-950/60 border border-slate-850 rounded-xl">
                <h4 className="text-[11px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Límites de Deuda y DCF
                </h4>

                {/* Debt to Equity */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Máx. Deuda/Capital</span>
                    <span className="text-emerald-400 font-bold tabular-nums">{tempConfig.debtToEquityLimit?.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="4.0"
                    step="0.1"
                    value={tempConfig.debtToEquityLimit}
                    onChange={(e) => handleRangeChange('debtToEquityLimit', parseFloat(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                  <p className="text-[9px] text-slate-500 leading-normal">
                    Nivel máximo aceptable de Debt-to-Equity para calificar de deuda baja.
                  </p>
                </div>

                {/* Margins of Safety */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Margen Compra (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tempConfig.minMarginOfSafetyForBuy}
                      onChange={(e) => handleRangeChange('minMarginOfSafetyForBuy', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-white font-bold text-center focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Margen Venta (%)</span>
                    <input
                      type="number"
                      max="0"
                      min="-100"
                      value={tempConfig.maxMarginOfSafetyForSell}
                      onChange={(e) => handleRangeChange('maxMarginOfSafetyForSell', Math.min(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-white font-bold text-center focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[9px] text-slate-500 leading-normal">
                  Descuento DCF para calificar como COMPRA y sobrevaloración para calificar como VENTA.
                </p>
              </div>

              {/* Quality Weights */}
              <div className="space-y-4 p-4 bg-slate-950/60 border border-slate-850 rounded-xl">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <h4 className="text-[11px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                    Pesos de Calidad
                  </h4>
                  <button 
                    onClick={distributeEqually}
                    className="text-[9px] text-purple-400 hover:text-purple-300 font-semibold"
                  >
                    Repartir Equitativo
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Peso ROE (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tempConfig.qualityScoreWeights?.roe}
                      onChange={(e) => handleWeightChange('roe', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white font-bold text-center focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Peso FCF Marg. (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tempConfig.qualityScoreWeights?.fcfMargin}
                      onChange={(e) => handleWeightChange('fcfMargin', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white font-bold text-center focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Peso Deuda (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tempConfig.qualityScoreWeights?.debtToEquity}
                      onChange={(e) => handleWeightChange('debtToEquity', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white font-bold text-center focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block">Peso M. Bruto (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tempConfig.qualityScoreWeights?.grossMargin}
                      onChange={(e) => handleWeightChange('grossMargin', Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-white font-bold text-center focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Total weights validator */}
                <div className="flex items-center justify-between text-[10px] border-t border-slate-850 pt-2">
                  <span className="text-slate-400">Suma Total de Pesos:</span>
                  <span className={`font-bold ${totalWeightsSum === 100 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                    {totalWeightsSum}% {totalWeightsSum !== 100 && '(Se normalizará)'}
                  </span>
                </div>
              </div>

            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-850 pt-4">
              <button
                onClick={resetToFactoryDefaults}
                disabled={saveRulesMutation.isPending}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/60 transition-all font-medium"
              >
                <RotateCcw size={12} />
                Restablecer Fábrica
              </button>
              <button
                onClick={saveConfigChanges}
                disabled={saveRulesMutation.isPending}
                className="flex items-center gap-1.5 text-[11px] text-white bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg font-semibold transition-all shadow-md shadow-blue-900/20"
              >
                <Save size={12} />
                {saveRulesMutation.isPending ? 'Guardando...' : 'Aplicar Reglas'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Left column (Risks & Analysis), Right column (Radar & Opportunities) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: RISK DIAGNOSTICS (7/12 width) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <ShieldAlert size={16} className="text-slate-400" />
              <h3 className="text-sm font-semibold text-white">Análisis de Riesgos del Portafolio</h3>
            </div>

            {/* Risk cards stack */}
            <div className="space-y-4">
              
              {/* Asset Concentration Risk */}
              <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">1. Riesgo de Concentración de Activos</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] uppercase border ${
                    assetConcentrationRisk.level === 'Alto' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
                    assetConcentrationRisk.level === 'Moderado' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
                    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                  }`}>
                    Riesgo {assetConcentrationRisk.level}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{assetConcentrationRisk.desc}</p>
                {/* Visual indicator bar */}
                <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      assetConcentrationRisk.level === 'Alto' ? 'bg-red-500' :
                      assetConcentrationRisk.level === 'Moderado' ? 'bg-yellow-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, maxAsset?.weight || 0)}%` }}
                  />
                </div>
              </div>

              {/* Sector Concentration Risk */}
              <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">2. Concentración por Sector Económico</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] uppercase border ${
                    sectorConcentrationRisk.level === 'Alto' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
                    sectorConcentrationRisk.level === 'Moderado' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
                    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                  }`}>
                    Riesgo {sectorConcentrationRisk.level}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{sectorConcentrationRisk.desc}</p>
                {/* Sector weights list */}
                <div className="space-y-1.5 pt-1">
                  {sectorList.slice(0, 3).map((sec, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 font-medium">{sec.name}</span>
                      <div className="flex items-center gap-2 w-1/2">
                        <div className="flex-1 bg-slate-850 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-500 h-full" style={{ width: `${sec.weight}%` }} />
                        </div>
                        <span className="text-slate-300 font-semibold tabular-nums w-8 text-right">{sec.weight.toFixed(0)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Valuation Risk */}
              <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">3. Riesgo de Valoración de Mercado (DCF)</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] uppercase border ${
                    valuationRisk.level === 'Alto' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
                    valuationRisk.level === 'Moderado' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
                    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                  }`}>
                    Riesgo {valuationRisk.level}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{valuationRisk.desc}</p>
                
                {/* Visual bar stack for Valuation */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-850 h-3.5 rounded-lg flex overflow-hidden">
                    {valuationStats.comprar + valuationStats.acumular > 0 && (
                      <div 
                        className="h-full bg-emerald-500/80 hover:bg-emerald-500 transition-colors" 
                        style={{ width: `${valuationStats.comprar + valuationStats.acumular}%` }}
                        title={`Descuento/Acumular: ${(valuationStats.comprar + valuationStats.acumular).toFixed(0)}%`}
                      />
                    )}
                    {valuationStats.mantener > 0 && (
                      <div 
                        className="h-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors" 
                        style={{ width: `${valuationStats.mantener}%` }}
                        title={`Mantener (Valor razonable): ${valuationStats.mantener.toFixed(0)}%`}
                      />
                    )}
                    {valuationStats.reducir + valuationStats.vender > 0 && (
                      <div 
                        className="h-full bg-red-500/80 hover:bg-red-500 transition-colors" 
                        style={{ width: `${valuationStats.reducir + valuationStats.vender}%` }}
                        title={`Sobrevalorada (Reducir/Vender): ${(valuationStats.reducir + valuationStats.vender).toFixed(0)}%`}
                      />
                    )}
                    {valuationStats.sinModelo > 0 && (
                      <div 
                        className="h-full bg-slate-700/80 hover:bg-slate-700 transition-colors" 
                        style={{ width: `${valuationStats.sinModelo}%` }}
                        title={`Sin Modelo DCF: ${valuationStats.sinModelo.toFixed(0)}%`}
                      />
                    )}
                  </div>
                  {/* Legend labels */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] text-slate-500 pt-0.5">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded bg-emerald-500" />
                      Descuento: {(valuationStats.comprar + valuationStats.acumular).toFixed(0)}%
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded bg-yellow-500" />
                      Neutral: {valuationStats.mantener.toFixed(0)}%
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded bg-red-500" />
                      Sobrevalorado: {(valuationStats.reducir + valuationStats.vender).toFixed(0)}%
                    </span>
                    {valuationStats.sinModelo > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-slate-700" />
                        Otros: {valuationStats.sinModelo.toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Leverage and Currency Risk Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Financial Leverage Risk */}
                <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs border-b border-slate-850 pb-1.5">
                    <span className="text-slate-400 font-medium">4. Ratio Deuda/Capital</span>
                    <span className="text-slate-300 font-semibold tabular-nums">{totalWeightedDebtToEquity.toFixed(2)}x</span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    {totalWeightedDebtToEquity > config.debtToEquityLimit 
                      ? 'La carga de deuda promedio ponderada de tu portafolio es elevada. Revisa posiciones apalancadas.'
                      : 'El ratio medio de deuda se mantiene en un rango conservador y seguro (< 1.2x).'}
                  </p>
                  {leveragedCompanies.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[9px] text-red-400 font-semibold block uppercase">Holdings de alta deuda:</span>
                      {leveragedCompanies.map((c, i) => (
                        <div key={i} className="flex justify-between text-[10px] text-slate-400">
                          <span>{c.ticker} ({c.name})</span>
                          <span className="font-semibold text-red-300">{c.debtToEquity.toFixed(1)}x</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Currency Risk */}
                <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs border-b border-slate-850 pb-1.5">
                    <span className="text-slate-400 font-medium">5. Exposición de Divisa</span>
                    <span className="text-slate-500 text-[10px]">USD vs EUR</span>
                  </div>
                  
                  <div className="space-y-2 pt-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">Dólares (USD)</span>
                      <span className="text-blue-400 font-bold tabular-nums">{usdWeight.toFixed(0)}%</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">Euros (EUR)</span>
                      <span className="text-indigo-400 font-bold tabular-nums">{eurWeight.toFixed(0)}%</span>
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal pt-1">
                      {usdWeight > 75 
                        ? 'Altamente expuesto a fluctuaciones del tipo de cambio USD/EUR. Las caídas del dólar recortan ganancias.'
                        : 'Exposición cambiaria diversificada y equilibrada.'}
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: RADAR & OPPORTUNITIES (5/12 width) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Discount Radar card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Activity size={16} className="text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Radar de Descuentos DCF</h3>
            </div>

            {topDiscounts.length > 0 ? (
              <div className="space-y-3">
                {topDiscounts.map((item) => (
                  <div key={item.ticker} className="p-3.5 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs"
                        style={{ backgroundColor: item.color + '22', color: item.color }}
                      >
                        {item.ticker.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-white font-semibold text-xs">{item.ticker}</span>
                          {item.inPortfolio && (
                            <span className="bg-blue-600/10 text-blue-400 text-[8px] px-1 py-0.2 rounded font-medium border border-blue-500/20">
                              Cartera
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 text-[10px] truncate max-w-[120px]">{item.name}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold text-emerald-400">+{item.marginOfSafety.toFixed(0)}% descuento</p>
                      <p className="text-[10px] text-slate-500">Valor Calidad: <span className="font-semibold text-slate-300">{item.qualityScore}/100</span></p>
                    </div>

                    <a 
                      href={`/analysis?ticker=${item.ticker}`}
                      className="p-1 text-slate-500 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors flex-shrink-0"
                    >
                      <ArrowUpRight size={13} />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No hay activos con descuento en el radar en este momento.</p>
            )}
          </div>

          {/* Rebalancing Opportunities */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Layers size={16} className="text-indigo-400" />
              <h3 className="text-sm font-semibold text-white">Compras para Rebalanceo</h3>
            </div>

            {rebalancingOpps.length > 0 ? (
              <div className="space-y-3">
                {rebalancingOpps.slice(0, 3).map((opp) => (
                  <div key={opp.ticker} className="p-3 bg-slate-950 border border-slate-850 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between font-medium">
                      <span className="text-white font-bold">{opp.ticker}</span>
                      <span className="text-indigo-400 font-bold">Falta agregar: {fmt.currency(opp.valueDiff)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Peso: {opp.currentWeight.toFixed(1)}% → Objetivo: {opp.targetWeight}%</span>
                      <span>Compra sugerida: ~{opp.sharesToBuy.toFixed(2)} accs.</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 space-y-1">
                <p className="text-xs text-slate-500">No se detectaron desviaciones por debajo del objetivo.</p>
                <p className="text-[10px] text-slate-600">Configura objetivos en el rebalanceo de tu **Portfolio**.</p>
              </div>
            )}
          </div>

          {/* Upcoming Catalysts Events */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Calendar size={16} className="text-purple-400" />
              <h3 className="text-sm font-semibold text-white">Próximos Catalizadores (21 días)</h3>
            </div>

            {upcomingCatalysts.length > 0 ? (
              <div className="space-y-3">
                {upcomingCatalysts.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-850 rounded-xl text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div 
                        className="w-6 h-6 rounded flex items-center justify-center font-bold text-[10px]"
                        style={{ backgroundColor: cat.color + '22', color: cat.color }}
                      >
                        {cat.logo}
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-semibold truncate text-[11px]">{cat.ticker} — {cat.title}</p>
                        <p className="text-[9px] text-slate-500">{fmt.date(cat.date)}</p>
                      </div>
                    </div>

                    <span className="text-purple-400 font-bold bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded text-[9px] flex-shrink-0 whitespace-nowrap">
                      {cat.days === 0 ? 'Hoy' : `en ${cat.days}d`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 py-4 text-center">No hay eventos corporativos próximos en tu cartera.</p>
            )}
          </div>

        </div>
      </div>
      
      {/* Disclaimer */}
      <p className="text-[10px] text-slate-700 text-center">
        Nota: Todos los análisis y sugerencias son automáticos y basados en modelos matemáticos e históricos. No constituyen asesoramiento de inversión.
      </p>
    </div>
  )
}
