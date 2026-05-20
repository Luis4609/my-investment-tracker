import { useState, useEffect } from 'react'
import { Plus, Trash2, Save, TrendingUp, TrendingDown, Briefcase, PieChart as PieIcon } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useQuotes } from '../hooks/useStockData'
import { COMPANIES, COMPANY_LIST } from '../data/companies'
import { fmt, changeColor, changeBg } from '../utils/formatters'
import { calculateAllScenarios } from '../utils/dcf'
import { useCurrency } from '../context/CurrencyContext'

const STORAGE_KEY = 'investment_positions'

const BROKERS = ['Trade Republic', 'Trading 212']

function loadPositions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

function savePositions(positions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(positions))
}

function getSectorColor(sector) {
  const colors = {
    'Tecnología / IA': '#3b82f6',
    'E-Commerce / Cloud': '#f97316',
    'Semiconductores': '#a855f7',
    'Consumo Básico': '#10b981',
    'Lujo / Retail': '#ec4899',
    'Telesalud': '#ef4444',
    'Fintech': '#eab308',
    'Banca Digital': '#06b6d4',
    'Fintech / E-Commerce': '#f43f5e',
    'Otros / Personalizado': '#64748b',
  }
  return colors[sector] || '#64748b'
}

function getCompanyQualityScore(ticker, company, quotes) {
  const metrics = company?.keyMetrics || {}
  const q = quotes?.[ticker] || {}

  // Usar ratios de la API online con fallback a estáticos de keyMetrics
  const roe = q.pe ? (q.netMargin * 100) : (metrics.roe ?? 15)
  const fcfMargin = metrics.fcfMargin ?? 12
  const debtToEquity = q.debtToEquity ?? metrics.debtToEquity ?? 0.8
  const grossMargin = q.grossMargin ?? metrics.grossMargin ?? 45

  let score = 0

  // 1. ROE (máx 25)
  if (roe >= 25) score += 25
  else if (roe >= 15) score += 20
  else if (roe >= 10) score += 15
  else if (roe >= 5) score += 10
  else score += 5

  // 2. FCF Margin (máx 25)
  if (fcfMargin >= 20) score += 25
  else if (fcfMargin >= 12) score += 20
  else if (fcfMargin >= 8) score += 15
  else if (fcfMargin >= 4) score += 10
  else score += 5

  // 3. Debt to Equity (máx 25, menor es mejor)
  if (debtToEquity <= 0.4) score += 25
  else if (debtToEquity <= 0.8) score += 20
  else if (debtToEquity <= 1.2) score += 15
  else if (debtToEquity <= 2.0) score += 10
  else score += 5

  // 4. Gross Margin (máx 25)
  if (grossMargin >= 60) score += 25
  else if (grossMargin >= 40) score += 20
  else if (grossMargin >= 25) score += 15
  else if (grossMargin >= 15) score += 10
  else score += 5

  return score
}

export default function Portfolio() {
  const { currency } = useCurrency()
  const [positions, setPositions] = useState(loadPositions)
  const customTickers = positions.map((p) => p.ticker)
  const { data: quotes } = useQuotes(customTickers)
  const [editingId, setEditingId] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ ticker: 'GOOGL', shares: '', avgPrice: '', broker: 'Trade Republic', notes: '' })
  const [chartType, setChartType] = useState('asset')
  const [activeTool, setActiveTool] = useState('dca')

  const TARGETS_KEY = 'investment_portfolio_targets'
  
  const [targets, setTargets] = useState(() => {
    try {
      const saved = localStorage.getItem(TARGETS_KEY)
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })
  
  const [editingTargets, setEditingTargets] = useState(false)
  const [targetInputs, setTargetInputs] = useState({})
  
  const [sandbox, setSandbox] = useState({ ticker: '', shares: '', price: '' })

  // Inicializar ticker del sandbox
  useEffect(() => {
    if (positions.length > 0 && !sandbox.ticker) {
      setSandbox(prev => ({ ...prev, ticker: positions[0].ticker }))
    } else if (positions.length === 0 && !sandbox.ticker && COMPANY_LIST.length > 0) {
      setSandbox(prev => ({ ...prev, ticker: COMPANY_LIST[0].ticker }))
    }
  }, [positions, sandbox.ticker])

  const startEditingTargets = () => {
    const initial = {}
    positions.forEach(p => {
      initial[p.ticker] = targets[p.ticker] || 0
    })
    setTargetInputs(initial)
    setEditingTargets(true)
  }

  const saveTargets = () => {
    localStorage.setItem(TARGETS_KEY, JSON.stringify(targetInputs))
    setTargets(targetInputs)
    setEditingTargets(false)
  }

  const applySandboxPurchase = () => {
    if (!sandboxResults) return
    const sShares = parseFloat(sandbox.shares)
    const sPrice = parseFloat(sandbox.price)
    
    if (sandboxResults.hasPosition) {
      // Actualizar posición existente
      setPositions(prev => prev.map(pos => {
        if (pos.ticker === sandbox.ticker) {
          return {
            ...pos,
            shares: pos.shares + sShares,
            avgPrice: sandboxResults.newAvgPrice,
            notes: pos.notes ? `${pos.notes} | DCA: +${sShares} @ ${fmt.currency(sPrice)}` : `DCA: +${sShares} @ ${fmt.currency(sPrice)}`
          }
        }
        return pos
      }))
    } else {
      // Crear nueva posición
      const newPos = {
        id: Date.now(),
        ticker: sandbox.ticker,
        shares: sShares,
        avgPrice: sPrice,
        broker: 'Trade Republic',
        notes: `Simulación ejecutada: ${sShares} acciones @ ${fmt.currency(sPrice)}`,
        addedAt: new Date().toISOString().split('T')[0]
      }
      setPositions(prev => [...prev, newPos])
    }
    
    // Limpiar inputs
    setSandbox(prev => ({ ...prev, shares: '', price: '' }))
  }

  useEffect(() => { savePositions(positions) }, [positions])

  function addPosition() {
    const tickerUpper = (form.ticker || '').trim().toUpperCase()
    if (!tickerUpper || !form.shares || !form.avgPrice) return
    const pos = {
      id: Date.now(),
      ticker: tickerUpper,
      shares: parseFloat(form.shares),
      avgPrice: parseFloat(form.avgPrice),
      broker: form.broker.trim() || 'Desconocido',
      notes: form.notes,
      addedAt: new Date().toISOString().split('T')[0],
    }
    setPositions((prev) => [...prev, pos])
    setForm({ ticker: 'GOOGL', shares: '', avgPrice: '', broker: 'Trade Republic', notes: '' })
    setShowAdd(false)
  }

  function removePosition(id) {
    setPositions((prev) => prev.filter((p) => p.id !== id))
  }

  // Portfolio totals
  const totals = positions.reduce((acc, pos) => {
    const q = quotes?.[pos.ticker]
    const currentPrice = q?.price || pos.avgPrice
    const invested = pos.shares * pos.avgPrice
    const currentValue = pos.shares * currentPrice
    const pnl = currentValue - invested
    const pnlPct = (pnl / invested) * 100
    acc.invested += invested
    acc.currentValue += currentValue
    acc.pnl += pnl
    return acc
  }, { invested: 0, currentValue: 0, pnl: 0 })

  const totalPnlPct = totals.invested ? (totals.pnl / totals.invested) * 100 : 0

  const chartData = positions.map((pos) => {
    const company = COMPANIES[pos.ticker] || {
      name: pos.ticker,
      fullName: pos.ticker,
      ticker: pos.ticker,
      color: '#64748b',
      logo: pos.ticker.charAt(0).toUpperCase(),
      sector: 'Otros / Personalizado',
    }
    const q = quotes?.[pos.ticker]
    const currentPrice = q?.price || pos.avgPrice
    const currentValue = pos.shares * currentPrice
    return {
      ticker: pos.ticker,
      name: company.name,
      sector: company.sector,
      value: currentValue,
      color: company.color || '#64748b',
    }
  })

  const sectorDataMap = {}
  chartData.forEach((item) => {
    if (!sectorDataMap[item.sector]) {
      sectorDataMap[item.sector] = {
        name: item.sector,
        value: 0,
        color: getSectorColor(item.sector),
      }
    }
    sectorDataMap[item.sector].value += item.value
  })
  const sectorData = Object.values(sectorDataMap)

  // Calculate weighted quality score
  let totalScoreValue = 0
  positions.forEach((pos) => {
    const company = COMPANIES[pos.ticker]
    const q = quotes?.[pos.ticker]
    const currentPrice = q?.price || pos.avgPrice
    const currentValue = pos.shares * currentPrice
    const score = getCompanyQualityScore(pos.ticker, company, quotes)
    totalScoreValue += score * currentValue
  })
  const portfolioQualityScore = totals.currentValue ? (totalScoreValue / totals.currentValue) : 0

  const sandboxTickers = Array.from(new Set([
    ...positions.map(p => p.ticker),
    ...COMPANY_LIST.map(c => c.ticker)
  ])).sort()

  const sandboxResults = (() => {
    const sShares = parseFloat(sandbox.shares)
    const sPrice = parseFloat(sandbox.price)
    if (!sandbox.ticker || isNaN(sShares) || sShares <= 0 || isNaN(sPrice) || sPrice <= 0) return null

    const pos = positions.find(p => p.ticker === sandbox.ticker)
    const q = quotes?.[sandbox.ticker]
    const currentPrice = q?.price || sPrice

    // Datos actuales (si existen)
    const hasPosition = !!pos
    const oldShares = pos ? pos.shares : 0
    const oldAvgPrice = pos ? pos.avgPrice : 0
    const oldInvested = oldShares * oldAvgPrice
    const oldCurrentValue = oldShares * currentPrice

    // Nuevas proyecciones
    const addedInvested = sShares * sPrice
    const newTotalShares = oldShares + sShares
    const newAvgPrice = (oldInvested + addedInvested) / newTotalShares
    
    const newCurrentValue = newTotalShares * currentPrice
    const newTotalPortfolioValue = totals.currentValue + (sShares * currentPrice)
    const newWeight = newTotalPortfolioValue ? (newCurrentValue / newTotalPortfolioValue) * 100 : 0

    const newInvestedTotal = newTotalShares * newAvgPrice
    const newPnl = newCurrentValue - newInvestedTotal
    const newPnlPct = newInvestedTotal ? (newPnl / newInvestedTotal) * 100 : 0

    return {
      hasPosition,
      oldAvgPrice,
      newAvgPrice,
      oldWeight: totals.currentValue ? (oldCurrentValue / totals.currentValue) * 100 : 0,
      newWeight,
      cost: addedInvested,
      newPnlPct,
    }
  })()

  return (
    <div className="lg:h-[calc(100vh-140px)] lg:flex lg:flex-col lg:overflow-hidden space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 flex-shrink-0">
        <SummaryCard label="Capital invertido" value={fmt.currency(totals.invested)} />
        <SummaryCard label="Valor actual" value={fmt.currency(totals.currentValue)} />
        <SummaryCard
          label="P&L total"
          value={fmt.currency(totals.pnl)}
          positive={totals.pnl >= 0}
        />
        <SummaryCard
          label="Rentabilidad"
          value={fmt.percent(totalPnlPct)}
          positive={totalPnlPct >= 0}
        />
        <SummaryCard
          label="Calidad de Cartera"
          value={positions.length > 0 ? `${portfolioQualityScore.toFixed(0)}/100` : '—'}
          customColor={
            positions.length === 0 ? 'text-slate-500' :
            portfolioQualityScore >= 80 ? 'text-emerald-400' :
            portfolioQualityScore >= 60 ? 'text-blue-400' : 'text-amber-400'
          }
        />
      </div>

      {/* Add position form modal overlay */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 w-full max-w-lg shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-sm font-semibold text-white">Añadir posición</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Empresa (Ticker)</label>
                <input
                  type="text"
                  list="tickers-list"
                  value={form.ticker}
                  onChange={(e) => setForm({ ...form, ticker: e.target.value })}
                  placeholder="e.g. AAPL"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 font-semibold"
                />
                <datalist id="tickers-list">
                  {COMPANY_LIST.map((c) => (
                    <option key={c.ticker} value={c.ticker}>{c.name}</option>
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Broker</label>
                <input
                  type="text"
                  list="brokers-list"
                  value={form.broker}
                  onChange={(e) => setForm({ ...form, broker: e.target.value })}
                  placeholder="e.g. DEGIRO"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
                <datalist id="brokers-list">
                  <option value="Trade Republic" />
                  <option value="Trading 212" />
                  <option value="Interactive Brokers" />
                  <option value="DEGIRO" />
                  <option value="eToro" />
                  <option value="Revolut" />
                </datalist>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Número de acciones</label>
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.shares}
                  onChange={(e) => setForm({ ...form, shares: e.target.value })}
                  placeholder="10"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 placeholder-slate-600"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Precio medio de compra ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.avgPrice}
                  onChange={(e) => setForm({ ...form, avgPrice: e.target.value })}
                  placeholder="150.00"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 placeholder-slate-600"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-slate-400 mb-1 block">Notas (opcional)</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Compra DCA, acciones fraccionadas, etc."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 placeholder-slate-600"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={addPosition}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg transition-colors"
              >
                <Save size={14} /> Guardar posición
              </button>
              <button
                onClick={() => setShowAdd(false)}
                className="text-sm text-slate-400 hover:text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Left Side: Chart and Tools */}
        <div className="lg:col-span-5 flex flex-col space-y-4 min-h-0">
          {/* Donut Chart / Diversification */}
          {positions.length > 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-[200px] flex-shrink-0 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 flex-shrink-0">
                <h3 className="text-xs font-semibold text-white">Distribución y Diversificación</h3>
                <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                  <button
                    onClick={() => setChartType('asset')}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${chartType === 'asset' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
                  >
                    Por Activo
                  </button>
                  <button
                    onClick={() => setChartType('sector')}
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-all ${chartType === 'sector' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
                  >
                    Por Sector
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-4 items-center flex-1 min-h-0">
                <div className="col-span-2 h-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartType === 'asset' ? chartData : sectorData}
                        cx="50%"
                        cy="50%"
                        innerRadius={35}
                        outerRadius={50}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {(chartType === 'asset' ? chartData : sectorData).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
                        itemStyle={{ color: '#f8fafc' }}
                        formatter={(value) => [fmt.currency(value), chartType === 'asset' ? 'Valor' : 'Total']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="col-span-3 space-y-1 overflow-y-auto h-full pr-1 custom-scrollbar">
                  {(chartType === 'asset' ? chartData : sectorData)
                    .sort((a, b) => b.value - a.value)
                    .map((entry, index) => {
                      const percentage = totals.currentValue ? (entry.value / totals.currentValue) * 100 : 0
                      return (
                        <div key={index} className="flex items-center justify-between text-[10px] py-0.5 border-b border-slate-800/30 last:border-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
                            <span className="text-slate-300 font-medium truncate">
                              {entry.name} {chartType === 'asset' && `(${entry.ticker})`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-right">
                            <span className="text-slate-500 font-semibold">{percentage.toFixed(1)}%</span>
                            <span className="text-white font-medium">{fmt.currency(entry.value, 0)}</span>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-center items-center h-[200px] flex-shrink-0 text-slate-500">
              <PieIcon size={24} className="mb-2 text-slate-700" />
              <p className="text-xs">Añade posiciones para ver la distribución</p>
            </div>
          )}

          {/* Card 2: Advanced Tools Tabbed Panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col flex-1 min-h-0 space-y-3">
            {/* Tab Headers */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 flex-shrink-0">
              <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                <button
                  onClick={() => setActiveTool('dca')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${activeTool === 'dca' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
                >
                  <TrendingUp size={12} />
                  Simulador DCA
                </button>
                <button
                  onClick={() => setActiveTool('rebalance')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${activeTool === 'rebalance' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
                >
                  <Briefcase size={12} />
                  Rebalanceo %
                </button>
              </div>

              {activeTool === 'rebalance' && positions.length > 0 && (
                <button
                  onClick={editingTargets ? saveTargets : startEditingTargets}
                  disabled={editingTargets && Object.values(targetInputs).reduce((acc, v) => acc + (parseFloat(v) || 0), 0) !== 100 && Object.keys(targetInputs).length > 0}
                  className={`text-[10px] px-2 py-0.5 rounded-md transition-colors font-semibold ${
                    editingTargets 
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-850 disabled:text-slate-600 disabled:cursor-not-allowed'
                      : 'bg-slate-850 hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  {editingTargets ? 'Guardar' : 'Configurar %'}
                </button>
              )}
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-1 custom-scrollbar">
              {activeTool === 'dca' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[9px] text-slate-500 block mb-0.5">Activo</label>
                      <select 
                        value={sandbox.ticker}
                        onChange={(e) => setSandbox(prev => ({ ...prev, ticker: e.target.value }))}
                        className="w-full text-xs bg-slate-950 border border-slate-800 rounded-md p-1.5 text-white focus:outline-none focus:border-blue-600 font-semibold"
                      >
                        {sandboxTickers.map(ticker => {
                          const c = COMPANIES[ticker]
                          return (
                            <option key={ticker} value={ticker}>
                              {ticker} {c ? `- ${c.name}` : ''}
                            </option>
                          )
                        })}
                      </select>
                    </div>
                    
                    <div>
                      <label className="text-[9px] text-slate-500 block mb-0.5">Acciones</label>
                      <input 
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Ej. 5"
                        value={sandbox.shares}
                        onChange={(e) => setSandbox(prev => ({ ...prev, shares: e.target.value }))}
                        className="w-full text-xs bg-slate-950 border border-slate-850 rounded-md p-1.5 text-white focus:outline-none focus:border-blue-600 font-medium"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] text-slate-500 block mb-0.5">Precio</label>
                      <input 
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Ej. 165.50"
                        value={sandbox.price}
                        onChange={(e) => setSandbox(prev => ({ ...prev, price: e.target.value }))}
                        className="w-full text-xs bg-slate-950 border border-slate-850 rounded-md p-1.5 text-white focus:outline-none focus:border-blue-600 font-medium"
                      />
                    </div>
                  </div>

                  {sandboxResults ? (
                    <div className="bg-slate-950 border border-slate-850/60 rounded-xl p-3 space-y-2">
                      <h4 className="text-[10px] font-semibold text-slate-400">Impacto Proyectado:</h4>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="space-y-0.5">
                          <p className="text-slate-500 text-[9px]">Precio Medio:</p>
                          <p className="text-white font-medium">
                            {sandboxResults.oldAvgPrice ? fmt.currency(sandboxResults.oldAvgPrice) : '—'} → <span className="text-blue-400 font-semibold">{fmt.currency(sandboxResults.newAvgPrice)}</span>
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-slate-500 text-[9px]">Peso:</p>
                          <p className="text-white font-medium">
                            {sandboxResults.oldWeight.toFixed(1)}% → <span className="text-purple-400 font-semibold">{sandboxResults.newWeight.toFixed(1)}%</span>
                          </p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-slate-500 text-[9px]">Costo:</p>
                          <p className="text-emerald-400 font-semibold">{fmt.currency(sandboxResults.cost)}</p>
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-slate-500 text-[9px]">Rentabilidad:</p>
                          <p className={`font-semibold ${sandboxResults.newPnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {fmt.percent(sandboxResults.newPnlPct)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={applySandboxPurchase}
                        className="w-full mt-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1"
                      >
                        <Plus size={12} />
                        {sandboxResults.hasPosition ? 'Aplicar Compra' : 'Registrar Posición'}
                      </button>
                    </div>
                  ) : (
                    <div className="bg-slate-950/40 border border-slate-800/40 rounded-xl py-4 text-center text-[11px] text-slate-600">
                      Introduce cantidad y precio para simular el impacto.
                    </div>
                  )}
                </div>
              )}

              {activeTool === 'rebalance' && (
                <div className="space-y-3 h-full">
                  {positions.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-500">
                      Añade posiciones para poder reequilibrar.
                    </div>
                  ) : editingTargets ? (
                    <div className="space-y-2">
                      <p className="text-[10px] text-slate-400 mb-2">Asigna el peso objetivo de cada activo (debe sumar 100%):</p>
                      <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                        {positions.map(p => (
                          <div key={p.ticker} className="flex items-center justify-between text-xs">
                            <span className="text-slate-300 font-semibold">{p.ticker}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={targetInputs[p.ticker] ?? ''}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0
                                  setTargetInputs(prev => ({ ...prev, [p.ticker]: val }))
                                }}
                                className="w-14 text-right bg-slate-950 border border-slate-850 rounded p-0.5 text-white text-xs focus:outline-none focus:border-blue-600 font-semibold"
                              />
                              <span className="text-slate-500">%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-850">
                        <span className="text-slate-400">Total asignado:</span>
                        <span className={`font-bold ${Object.values(targetInputs).reduce((acc, v) => acc + (parseFloat(v) || 0), 0) === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {Object.values(targetInputs).reduce((acc, v) => acc + (parseFloat(v) || 0), 0)}% / 100%
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                      {Object.keys(targets).length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-500 space-y-2">
                          <p>No has configurado objetivos aún.</p>
                          <button 
                            onClick={startEditingTargets}
                            className="text-xs px-3 py-1 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-md transition-colors font-medium border border-blue-500/20"
                          >
                            Configurar objetivos
                          </button>
                        </div>
                      ) : (
                        positions.map((pos) => {
                          const q = quotes?.[pos.ticker]
                          const currentPrice = q?.price || pos.avgPrice
                          const currentValue = pos.shares * currentPrice
                          const actualWeight = totals.currentValue ? (currentValue / totals.currentValue) * 100 : 0
                          const targetWeight = targets[pos.ticker] || 0
                          const valueDifference = (targetWeight / 100) * totals.currentValue - currentValue

                          let rebalanceAction = { label: 'Balanceado', class: 'text-slate-400 bg-slate-850/40 border border-slate-700/30' }
                          if (valueDifference > 5) {
                            rebalanceAction = { label: `Comprar ${fmt.currency(valueDifference, 0)}`, class: 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 font-semibold' }
                          } else if (valueDifference < -5) {
                            rebalanceAction = { label: `Reducir ${fmt.currency(Math.abs(valueDifference), 0)}`, class: 'text-red-400 bg-red-500/10 border border-red-500/20' }
                          }

                          return (
                            <div key={pos.ticker} className="flex items-center justify-between text-[11px] py-1 border-b border-slate-850/30 last:border-0">
                              <div className="min-w-0">
                                <p className="text-white font-semibold">{pos.ticker}</p>
                                <p className="text-[9px] text-slate-500">
                                  {actualWeight.toFixed(1)}% vs Obj: {targetWeight}%
                                </p>
                              </div>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-md whitespace-nowrap ${rebalanceAction.class}`}>
                                {rebalanceAction.label}
                              </span>
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Positions Table Card */}
        <div className="lg:col-span-7 flex flex-col min-h-0 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-2">
              <Briefcase size={15} className="text-slate-400" />
              <h2 className="text-sm font-semibold text-white">Mis posiciones</h2>
              <span className="text-xs text-slate-600">{positions.length}</span>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs px-2.5 py-1 rounded-md transition-colors"
            >
              <Plus size={12} /> Añadir
            </button>
          </div>

          <div className="flex-1 overflow-auto min-h-0 custom-scrollbar">
            {positions.length === 0 ? (
              <div className="py-12 text-center h-full flex flex-col justify-center items-center">
                <Briefcase size={32} className="text-slate-800 mb-2" />
                <p className="text-slate-500 text-sm">No tienes posiciones registradas</p>
                <p className="text-slate-700 text-xs mt-1">Haz clic en "Añadir" para registrar tu primera posición</p>
              </div>
            ) : (
              <table className="min-w-[1100px] w-full text-xs">
                <thead className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800">
                  <tr className="text-[10px] text-slate-500 bg-slate-900/95 backdrop-blur-sm">
                    <th className="text-left px-4 py-2.5 font-medium">Empresa</th>
                    <th className="text-right px-3 py-2.5 font-medium">Acciones</th>
                    <th className="text-right px-3 py-2.5 font-medium">Pr. Medio</th>
                    <th className="text-right px-3 py-2.5 font-medium">Precio</th>
                    <th className="text-right px-3 py-2.5 font-medium">Invertido</th>
                    <th className="text-right px-3 py-2.5 font-medium">Valor</th>
                    <th className="text-right px-3 py-2.5 font-medium">P&L</th>
                    <th className="text-right px-3 py-2.5 font-medium">%</th>
                    <th className="text-right px-3 py-2.5 font-medium">Val. Int.</th>
                    <th className="text-right px-3 py-2.5 font-medium">Descuento</th>
                    <th className="text-center px-3 py-2.5 font-medium">Acción DCA</th>
                    <th className="text-center px-3 py-2.5 font-medium">Broker</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {positions.map((pos) => {
                    const company = COMPANIES[pos.ticker] || {
                      name: pos.ticker,
                      fullName: pos.ticker,
                      ticker: pos.ticker,
                      color: '#475569',
                      logo: pos.ticker.charAt(0).toUpperCase(),
                    }
                    const q = quotes?.[pos.ticker]
                    const currentPrice = q?.price || pos.avgPrice
                    const invested = pos.shares * pos.avgPrice
                    const currentValue = pos.shares * currentPrice
                    const pnl = currentValue - invested
                    const pnlPct = (pnl / invested) * 100
                    const isPos = pnl >= 0

                    const hasDcf = !!company.dcf
                    const dcf = hasDcf ? calculateAllScenarios(company, currentPrice) : null
                    const intrinsicValue = dcf?.base?.intrinsicValue
                    const mos = dcf?.base?.marginOfSafety

                    // Sugerencias de acción inteligentes basadas en el margen de seguridad
                    let suggestion = { label: 'Sin Modelo', colorClass: 'text-slate-500 bg-slate-800/40 border border-slate-700/30' }
                    if (hasDcf && mos != null) {
                      if (mos >= 20) {
                        if (pos.avgPrice > currentPrice) {
                          suggestion = { label: 'Promediar Abajo (DCA)', colorClass: 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 font-semibold' }
                        } else {
                          suggestion = { label: 'Infravalorada (Añadir)', colorClass: 'text-blue-400 bg-blue-500/10 border border-blue-500/20' }
                        }
                      } else if (mos < -20) {
                        suggestion = { label: 'Sobrevalorada (Reducir)', colorClass: 'text-red-400 bg-red-500/10 border border-red-500/20 font-medium' }
                      } else {
                        suggestion = { label: 'Neutral (Mantener)', colorClass: 'text-slate-400 bg-slate-800/50 border border-slate-700/50' }
                      }
                    }

                    return (
                      <tr key={pos.id} className="border-b border-slate-850 hover:bg-slate-800/20 text-xs">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-6 h-6 rounded-md flex items-center justify-center font-bold text-[10px] flex-shrink-0"
                              style={{ backgroundColor: company.color + '22', color: company.color }}
                            >
                              {company.logo}
                            </div>
                            <div className="min-w-0">
                              <p className="text-white font-medium truncate" title={pos.ticker}>{pos.ticker}</p>
                              {pos.notes && <p className="text-[9px] text-slate-600 truncate max-w-[100px]" title={pos.notes}>{pos.notes}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {pos.shares.toFixed(3)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums">
                          {fmt.currency(pos.avgPrice)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-white tabular-nums font-medium">
                          {fmt.currency(currentPrice)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-400 tabular-nums">
                          {fmt.currency(invested)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-white tabular-nums font-medium">
                          {fmt.currency(currentValue)}
                        </td>
                        <td className={`px-3 py-2.5 text-right tabular-nums font-medium ${isPos ? 'text-emerald-400' : 'text-red-400'}`}>
                          {isPos ? '+' : ''}{fmt.currency(pnl)}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-md ${changeBg(pnlPct)}`}>
                            {fmt.percent(pnlPct)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300 tabular-nums font-medium">
                          {hasDcf ? fmt.currency(intrinsicValue) : '—'}
                        </td>
                        <td className={`px-3 py-2.5 text-right tabular-nums font-semibold ${hasDcf ? (mos >= 0 ? 'text-emerald-400' : 'text-red-400') : 'text-slate-500'}`}>
                          {hasDcf && mos != null ? `${mos >= 0 ? '+' : ''}${mos.toFixed(1)}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`text-[9px] px-2 py-0.5 rounded-md whitespace-nowrap ${suggestion.colorClass}`}>
                            {suggestion.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          {(() => {
                            const norm = (pos.broker || '').trim().toLowerCase()
                            if (norm === 'trade republic') {
                              return <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-medium">TR</span>
                            }
                            if (norm === 'trading 212') {
                              return <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-medium">T212</span>
                            }
                            return (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 font-medium truncate inline-block max-w-[65px]" title={pos.broker}>
                                {pos.broker}
                              </span>
                            )
                          })()}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            onClick={() => removePosition(pos.id)}
                            className="p-0.5 text-slate-600 hover:text-red-400 transition-colors rounded"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Fixed Footer totals */}
          {positions.length > 0 && (
            <div className="bg-slate-950 border-t border-slate-800 px-5 py-2.5 flex items-center justify-between text-xs font-semibold tabular-nums flex-shrink-0">
              <span className="text-slate-500 text-[10px] tracking-wider uppercase">Resumen Cartera</span>
              <div className="flex items-center gap-5">
                <div>
                  <span className="text-slate-500 mr-1.5 font-normal">Valor:</span>
                  <span className="text-white font-bold">{fmt.currency(totals.currentValue)}</span>
                </div>
                <div>
                  <span className="text-slate-500 mr-1.5 font-normal">P&L:</span>
                  <span className={`font-bold ${totals.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {totals.pnl >= 0 ? '+' : ''}{fmt.currency(totals.pnl)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 mr-1.5 font-normal">P&L %:</span>
                  <span className={`font-bold ${totalPnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {fmt.percent(totalPnlPct)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[10px] text-slate-700 text-center flex-shrink-0 py-1">
        Las posiciones se guardan localmente en tu navegador. Los precios actuales requieren la API FMP configurada.
      </p>
    </div>
  )
}

function SummaryCard({ label, value, positive, customColor }) {
  const color = customColor || (positive === undefined ? 'text-white' : positive ? 'text-emerald-400' : 'text-red-400')
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-xl font-bold tabular-nums ${color}`}>{value}</p>
    </div>
  )
}
