import { useNavigate } from 'react-router-dom'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { fmt, changeColor, changeBg, RECOMMENDATION_STYLES } from '../../utils/formatters'
import { calculateAllScenarios } from '../../utils/dcf'

export function StockCard({ company, quote }) {
  const navigate = useNavigate()
  const dcf = calculateAllScenarios(company, quote?.price)
  const rec = dcf.recommendation
  const recStyle = rec ? RECOMMENDATION_STYLES[rec.action] : null
  const change = quote?.changePercent ?? 0

  const Icon = change > 0.2 ? TrendingUp : change < -0.2 ? TrendingDown : Minus
  const priceColor = changeColor(change)

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-xl p-5 cursor-pointer hover:border-slate-600 hover:bg-slate-900/80 transition-all group"
      onClick={() => navigate(`/analysis?ticker=${company.ticker}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base flex-shrink-0"
            style={{ backgroundColor: company.color + '22', border: `1px solid ${company.color}44` }}
          >
            <span style={{ color: company.color }}>{company.logo}</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-semibold text-sm">{company.ticker}</span>
              <span className="text-[10px] text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded">
                {company.broker === 'Trade Republic' ? 'TR' : 'T212'}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate max-w-[120px]">{company.name}</p>
          </div>
        </div>

        {/* Recommendation badge */}
        {recStyle && (
          <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${recStyle.bg} ${recStyle.text} ${recStyle.border}`}>
            {rec.action}
          </span>
        )}
      </div>

      {/* Price */}
      <div className="mb-3">
        <div className="text-2xl font-bold text-white tabular-nums">
          {quote ? fmt.currency(quote.price) : <span className="text-slate-600 text-lg">Cargando…</span>}
        </div>
        <div className={`flex items-center gap-1.5 mt-1 text-sm ${priceColor}`}>
          <Icon size={14} />
          <span className="font-medium tabular-nums">
            {quote ? fmt.percent(change) : '—'}
          </span>
          <span className="text-slate-600 text-xs">hoy</span>
        </div>
      </div>

      {/* DCF scenarios */}
      {quote && (
        <div className="space-y-1.5 pt-3 border-t border-slate-800">
          <ScenarioRow label="Bajista" value={dcf.bear.intrinsicValue} current={quote.price} color="red" />
          <ScenarioRow label="Base" value={dcf.base.intrinsicValue} current={quote.price} color="blue" />
          <ScenarioRow label="Alcista" value={dcf.bull.intrinsicValue} current={quote.price} color="emerald" />
        </div>
      )}

      {/* 52-week range */}
      {quote?.yearHigh && (
        <div className="mt-3 pt-3 border-t border-slate-800">
          <RangeBar current={quote.price} low={quote.yearLow} high={quote.yearHigh} />
        </div>
      )}
    </div>
  )
}

function ScenarioRow({ label, value, current, color }) {
  const margin = ((value - current) / current) * 100
  const colors = {
    red:     'text-red-400',
    blue:    'text-blue-400',
    emerald: 'text-emerald-400',
  }
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-500">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-slate-300 tabular-nums font-medium">{fmt.currency(value, 0)}</span>
        <span className={`tabular-nums ${colors[color]}`}>
          ({margin > 0 ? '+' : ''}{margin.toFixed(0)}%)
        </span>
      </div>
    </div>
  )
}

function RangeBar({ current, low, high }) {
  const pct = Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
  return (
    <div>
      <div className="flex justify-between text-[10px] text-slate-600 mb-1">
        <span>{fmt.currency(low, 0)}</span>
        <span className="text-slate-500">52 sem.</span>
        <span>{fmt.currency(high, 0)}</span>
      </div>
      <div className="relative h-1 bg-slate-800 rounded-full">
        <div className="absolute inset-y-0 left-0 bg-slate-600 rounded-full" style={{ width: `${pct}%` }} />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 bg-white rounded-full shadow"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  )
}
