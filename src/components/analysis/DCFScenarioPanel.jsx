import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, ReferenceLine, Legend,
} from 'recharts'
import { buildScenarioChartData, buildFCFChartData, calculateAllScenarios } from '../../utils/dcf'
import { fmt, RECOMMENDATION_STYLES } from '../../utils/formatters'

export function DCFScenarioPanel({ company, currentPrice }) {
  const [wacc, setWacc] = useState(company.dcf.wacc)
  const [terminalGrowth, setTerminalGrowth] = useState(company.dcf.terminalGrowthRate)
  const [baseFCF, setBaseFCF] = useState(company.dcf.baseFCF)
  const [selectedScenario, setSelectedScenario] = useState('base')
  const [growthRates, setGrowthRates] = useState({
    bear: [...company.dcf.scenarios.bear.growthRates],
    base: [...company.dcf.scenarios.base.growthRates],
    bull: [...company.dcf.scenarios.bull.growthRates],
  })

  const resetSim = () => {
    setWacc(company.dcf.wacc)
    setTerminalGrowth(company.dcf.terminalGrowthRate)
    setBaseFCF(company.dcf.baseFCF)
    setGrowthRates({
      bear: [...company.dcf.scenarios.bear.growthRates],
      base: [...company.dcf.scenarios.base.growthRates],
      bull: [...company.dcf.scenarios.bull.growthRates],
    })
  }

  const simulatedCompany = {
    ...company,
    dcf: {
      ...company.dcf,
      wacc,
      terminalGrowthRate: terminalGrowth,
      baseFCF,
      scenarios: {
        bear: { ...company.dcf.scenarios.bear, growthRates: growthRates.bear },
        base: { ...company.dcf.scenarios.base, growthRates: growthRates.base },
        bull: { ...company.dcf.scenarios.bull, growthRates: growthRates.bull },
      }
    }
  }

  const results = calculateAllScenarios(simulatedCompany, currentPrice)
  const barData = buildScenarioChartData(results)
  const fcfData = buildFCFChartData(simulatedCompany)
  const rec = results.recommendation

  const scenarios = [
    { key: 'bear', label: 'Bajista', color: '#f87171', bgClass: 'bg-red-500/10 border-red-500/30' },
    { key: 'base', label: 'Base',    color: '#60a5fa', bgClass: 'bg-blue-500/10 border-blue-500/30' },
    { key: 'bull', label: 'Alcista', color: '#34d399', bgClass: 'bg-emerald-500/10 border-emerald-500/30' },
  ]

  return (
    <div className="space-y-6">
      {/* Recommendation banner */}
      {rec && (
        <div className={`flex items-center justify-between p-4 rounded-xl border ${RECOMMENDATION_STYLES[rec.action].bg} ${RECOMMENDATION_STYLES[rec.action].border}`}>
          <div>
            <p className="text-xs text-slate-400">Señal DCF — Escenario Base (Simulado)</p>
            <p className={`text-lg font-bold ${RECOMMENDATION_STYLES[rec.action].text}`}>{rec.action}</p>
            <p className="text-xs text-slate-400 mt-0.5">{rec.detail}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Precio actual</p>
            <p className="text-xl font-bold text-white">{fmt.currency(currentPrice)}</p>
          </div>
        </div>
      )}

      {/* Scenario cards */}
      <div className="grid grid-cols-3 gap-4">
        {scenarios.map(({ key, label, color, bgClass }) => {
          const s = results[key]
          const margin = s.marginOfSafety
          return (
            <div key={key} className={`p-4 rounded-xl border ${bgClass}`}>
              <p className="text-xs font-medium text-slate-400 mb-1">{label}</p>
              <p className="text-2xl font-bold text-white">{fmt.currency(s.intrinsicValue, 0)}</p>
              <p className="text-xs mt-1" style={{ color }}>
                {margin != null ? `${margin > 0 ? '+' : ''}${margin.toFixed(1)}% vs mercado` : '—'}
              </p>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>EV</span>
                  <span className="text-slate-300">{fmt.large(s.enterpriseValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>TV %</span>
                  <span className="text-slate-300">{s.terminalValuePct.toFixed(0)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>WACC</span>
                  <span className="text-slate-300">{(wacc * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Valor intrínseco vs precio actual */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400 mb-4">Valor intrínseco por escenario</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v.toFixed(0)}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8', fontSize: 11 }}
                formatter={(v) => [fmt.currency(v, 0), 'Valor intrínseco']}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {barData.map((entry, i) => (
                  <rect key={i} fill={entry.color} />
                ))}
              </Bar>
              {currentPrice && (
                <ReferenceLine y={currentPrice} stroke="#fbbf24" strokeDasharray="4 2" label={{ value: 'Precio', fill: '#fbbf24', fontSize: 10, position: 'right' }} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* FCF proyectado */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400 mb-4">FCF proyectado 5 años (M)</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={fcfData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="year" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}B`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                formatter={(v, name) => [fmt.large(v), name]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Line type="monotone" dataKey="Bajista" stroke="#f87171" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Base"    stroke="#60a5fa" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Alcista" stroke="#34d399" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Simulator & Assumptions grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Simulator controls */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <p className="text-xs font-medium text-slate-400">Simulador de Supuestos</p>
            <button
              onClick={resetSim}
              className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors font-medium"
            >
              Restablecer valores
            </button>
          </div>

          <div className="space-y-3">
            {/* WACC slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Tasa de Descuento (WACC)</span>
                <span className="text-blue-400 font-medium">{(wacc * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="0.04"
                max="0.20"
                step="0.005"
                value={wacc}
                onChange={(e) => setWacc(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* Terminal Growth slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Crecimiento Terminal</span>
                <span className="text-blue-400 font-medium">{(terminalGrowth * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="0.00"
                max="0.08"
                step="0.005"
                value={terminalGrowth}
                onChange={(e) => setTerminalGrowth(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>

            {/* Base FCF input */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">FCF Base ({company.dcf.currency}) (M)</span>
              </div>
              <input
                type="number"
                value={baseFCF}
                onChange={(e) => setBaseFCF(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-850 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
              />
            </div>

            {/* Scenario rates adjust */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Crecimientos por Año</span>
                <select
                  value={selectedScenario}
                  onChange={(e) => setSelectedScenario(e.target.value)}
                  className="bg-slate-850 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
                >
                  <option value="bear">Bajista</option>
                  <option value="base">Base</option>
                  <option value="bull">Alcista</option>
                </select>
              </div>

              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((yr) => {
                  const rate = growthRates[selectedScenario][yr - 1]
                  return (
                    <div key={yr} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-600">Año {yr}</span>
                        <span className="text-slate-400 font-medium">{(rate * 100).toFixed(0)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.00"
                        max="0.80"
                        step="0.01"
                        value={rate}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value)
                          setGrowthRates(prev => {
                            const copy = { ...prev }
                            const rates = [...copy[selectedScenario]]
                            rates[yr - 1] = val
                            copy[selectedScenario] = rates
                            return copy
                          })
                        }}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Assumptions table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-400 mb-3">Supuestos Activos del Modelo</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800">
                  <th className="text-left pb-2 font-medium">Parámetro</th>
                  <th className="text-right pb-2 font-medium text-red-400">Bajista</th>
                  <th className="text-right pb-2 font-medium text-blue-400">Base</th>
                  <th className="text-right pb-2 font-medium text-emerald-400">Alcista</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {[1, 2, 3, 4, 5].map((yr) => (
                  <tr key={yr} className="border-b border-slate-800/50">
                    <td className="py-1.5 text-slate-500">Crecimiento Año {yr}</td>
                    <td className="py-1.5 text-right text-red-400">{(growthRates.bear[yr - 1] * 100).toFixed(0)}%</td>
                    <td className="py-1.5 text-right text-blue-400">{(growthRates.base[yr - 1] * 100).toFixed(0)}%</td>
                    <td className="py-1.5 text-right text-emerald-400">{(growthRates.bull[yr - 1] * 100).toFixed(0)}%</td>
                  </tr>
                ))}
                <tr className="border-b border-slate-800/50">
                  <td className="py-1.5 text-slate-500">WACC</td>
                  <td colSpan={3} className="py-1.5 text-right">{(wacc * 100).toFixed(1)}%</td>
                </tr>
                <tr className="border-b border-slate-800/50">
                  <td className="py-1.5 text-slate-500">Crecim. terminal</td>
                  <td colSpan={3} className="py-1.5 text-right">{(terminalGrowth * 100).toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">FCF base</td>
                  <td colSpan={3} className="py-1.5 text-right">{fmt.large(baseFCF)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-slate-600 mt-3 italic leading-relaxed">
            * Nota: Los cambios en este panel son de simulación y solo se aplican temporalmente en esta vista.
          </p>
        </div>
      </div>
    </div>
  )
}
