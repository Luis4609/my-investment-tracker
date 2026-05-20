import { useState } from 'react'
import { TrendingUp, TrendingDown, Download, RefreshCw } from 'lucide-react'
import { useQuotes, useWeeklyHistory } from '../hooks/useStockData'
import { COMPANY_LIST, COMPANIES } from '../data/companies'
import { fmt, changeColor, changeBg } from '../utils/formatters'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'
import { calculateAllScenarios } from '../utils/dcf'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'

export default function WeeklyReport() {
  const { data: quotes, isLoading, refetch, isFetching } = useQuotes()
  const [selectedTicker, setSelectedTicker] = useState('GOOGL')
  const { data: history } = useWeeklyHistory(selectedTicker)

  const selectedCompany = COMPANIES[selectedTicker]

  const weekDate = new Date()
  weekDate.setDate(weekDate.getDate() - weekDate.getDay() + 5 - 7) // viernes pasado

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">
            Semana del {fmt.date(weekDate.toISOString().split('T')[0])}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">Precios de cierre semanales y variación vs semana anterior</p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg transition-all"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
          Actualizar
        </button>
      </div>

      {/* Main table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-white">Resumen semanal de precios y fundamentales</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-800 bg-slate-900/50">
                <th className="text-left px-5 py-3 font-medium">Empresa</th>
                <th className="text-right px-4 py-3 font-medium">Precio</th>
                <th className="text-right px-4 py-3 font-medium">Cambio día</th>
                <th className="text-right px-4 py-3 font-medium">P/E</th>
                <th className="text-right px-4 py-3 font-medium">Mkt Cap</th>
                <th className="text-right px-4 py-3 font-medium">52W High</th>
                <th className="text-right px-4 py-3 font-medium">52W Low</th>
                <th className="text-right px-4 py-3 font-medium">Vol.</th>
                <th className="text-right px-4 py-3 font-medium">DCF Base</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <LoadingSpinner className="mx-auto" />
                  </td>
                </tr>
              ) : (
                COMPANY_LIST.map((company) => {
                  const q = quotes?.[company.ticker]
                  const change = q?.changePercent ?? 0
                  return (
                    <tr
                      key={company.ticker}
                      className={`border-b border-slate-800/50 hover:bg-slate-800/30 cursor-pointer transition-colors ${selectedTicker === company.ticker ? 'bg-slate-800/50' : ''}`}
                      onClick={() => setSelectedTicker(company.ticker)}
                    >
                      {/* Company */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                            style={{ backgroundColor: company.color + '33', color: company.color }}
                          >
                            {company.logo}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{company.ticker}</p>
                            <p className="text-xs text-slate-500">{company.name}</p>
                          </div>
                        </div>
                      </td>
                      {/* Price */}
                      <td className="px-4 py-3 text-right text-sm font-semibold text-white tabular-nums">
                        {q ? fmt.currency(q.price) : '—'}
                      </td>
                      {/* Day change */}
                      <td className="px-4 py-3 text-right">
                        <span className={`text-xs font-medium tabular-nums px-2 py-0.5 rounded-full ${changeBg(change)}`}>
                          {q ? fmt.percent(change) : '—'}
                        </span>
                      </td>
                      {/* P/E */}
                      <td className="px-4 py-3 text-right text-xs text-slate-300 tabular-nums">
                        {q?.pe ? fmt.number(q.pe, 1) + 'x' : company.keyMetrics.pe ? `${company.keyMetrics.pe}x` : '—'}
                      </td>
                      {/* Mkt Cap */}
                      <td className="px-4 py-3 text-right text-xs text-slate-300 tabular-nums">
                        {q?.mktCap ? fmt.large(q.mktCap) : '—'}
                      </td>
                      {/* 52W High */}
                      <td className="px-4 py-3 text-right text-xs text-slate-400 tabular-nums">
                        {q?.yearHigh ? fmt.currency(q.yearHigh, 0) : '—'}
                      </td>
                      {/* 52W Low */}
                      <td className="px-4 py-3 text-right text-xs text-slate-400 tabular-nums">
                        {q?.yearLow ? fmt.currency(q.yearLow, 0) : '—'}
                      </td>
                      {/* Volume */}
                      <td className="px-4 py-3 text-right text-xs text-slate-500 tabular-nums">
                        {q?.volume ? `${(q.volume / 1e6).toFixed(1)}M` : '—'}
                      </td>
                      {/* DCF Base */}
                      <td className="px-4 py-3 text-right">
                        <DCFCell company={company} currentPrice={q?.price} />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Price chart for selected company */}
      {selectedCompany && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
              style={{ backgroundColor: selectedCompany.color + '33', color: selectedCompany.color }}
            >
              {selectedCompany.logo}
            </div>
            <h3 className="text-sm font-semibold text-white">
              {selectedCompany.ticker} — Precio de cierre semanal (12 semanas)
            </h3>
          </div>
          {history?.length ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={history} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(d) => fmt.shortDate(d)}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v.toFixed(0)}`}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelFormatter={(d) => fmt.date(d)}
                  formatter={(v) => [fmt.currency(v), 'Cierre']}
                />
                <Line
                  type="monotone"
                  dataKey="close"
                  stroke={selectedCompany.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <LoadingSpinner />
            </div>
          )}
        </div>
      )}

      {/* Fundamentals summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-white">Fundamentales comparados</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-800 bg-slate-900/50">
                <th className="text-left px-5 py-3 font-medium">Empresa</th>
                <th className="text-right px-4 py-3 font-medium">P/E</th>
                <th className="text-right px-4 py-3 font-medium">P/S</th>
                <th className="text-right px-4 py-3 font-medium">ROE</th>
                <th className="text-right px-4 py-3 font-medium">Mg. Bruto</th>
                <th className="text-right px-4 py-3 font-medium">Mg. FCF</th>
                <th className="text-right px-4 py-3 font-medium">D/E</th>
                <th className="text-left px-4 py-3 font-medium">Sector</th>
              </tr>
            </thead>
            <tbody>
              {COMPANY_LIST.map((c) => {
                const m = c.keyMetrics
                return (
                  <tr key={c.ticker} className="border-b border-slate-800/50 hover:bg-slate-800/20 text-xs">
                    <td className="px-5 py-3 font-medium text-white">{c.ticker}</td>
                    <td className="px-4 py-3 text-right text-slate-300 tabular-nums">{m.pe ? `${m.pe}x` : '—'}</td>
                    <td className="px-4 py-3 text-right text-slate-300 tabular-nums">{m.ps ? `${m.ps}x` : '—'}</td>
                    <td className={`px-4 py-3 text-right tabular-nums ${m.roe > 20 ? 'text-emerald-400' : m.roe < 0 ? 'text-red-400' : 'text-slate-300'}`}>
                      {m.roe != null ? `${m.roe}%` : '—'}
                    </td>
                    <td className={`px-4 py-3 text-right tabular-nums ${m.grossMargin > 50 ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {m.grossMargin != null ? `${m.grossMargin}%` : '—'}
                    </td>
                    <td className={`px-4 py-3 text-right tabular-nums ${m.fcfMargin > 15 ? 'text-emerald-400' : m.fcfMargin < 5 ? 'text-yellow-400' : 'text-slate-300'}`}>
                      {m.fcfMargin != null ? `${m.fcfMargin}%` : '—'}
                    </td>
                    <td className={`px-4 py-3 text-right tabular-nums ${m.debtToEquity > 2 ? 'text-red-400' : 'text-slate-300'}`}>
                      {m.debtToEquity != null ? `${m.debtToEquity}x` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-left max-w-[140px] truncate">{c.sector}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function DCFCell({ company, currentPrice }) {
  const dcf = calculateAllScenarios(company, currentPrice)
  const iv = dcf.base.intrinsicValue
  const margin = dcf.base.marginOfSafety

  return (
    <div className="text-right">
      <p className="text-xs font-medium text-slate-300 tabular-nums">{fmt.currency(iv, 0)}</p>
      {margin != null && (
        <p className={`text-[10px] tabular-nums ${margin > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {margin > 0 ? '+' : ''}{margin.toFixed(0)}%
        </p>
      )}
    </div>
  )
}
