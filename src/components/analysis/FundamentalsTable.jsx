import { fmt } from '../../utils/formatters'

function MetricRow({ label, value, format = 'number', benchmark, good = 'high' }) {
  const formatted = (() => {
    if (value == null) return '—'
    if (format === 'percent') return `${value.toFixed(1)}%`
    if (format === 'multiplier') return fmt.multiplier(value)
    return fmt.number(value)
  })()

  const isGood = benchmark != null
    ? (good === 'high' ? value >= benchmark : value <= benchmark)
    : null

  return (
    <tr className="border-b border-slate-800/50 last:border-0">
      <td className="py-2.5 text-xs text-slate-500">{label}</td>
      <td className="py-2.5 text-xs text-right font-medium tabular-nums">
        <span className={isGood === true ? 'text-emerald-400' : isGood === false ? 'text-red-400' : 'text-slate-300'}>
          {formatted}
        </span>
      </td>
    </tr>
  )
}

export function FundamentalsTable({ company }) {
  const m = company.keyMetrics

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <p className="text-xs font-medium text-slate-400 mb-3">Fundamentales clave</p>
      <table className="w-full">
        <tbody>
          <MetricRow label="P/E (TTM)"          value={m.pe}           format="multiplier" benchmark={35} good="low" />
          <MetricRow label="P/S (TTM)"           value={m.ps}           format="multiplier" benchmark={20} good="low" />
          <MetricRow label="P/B"                 value={m.pb}           format="multiplier" benchmark={10} good="low" />
          <MetricRow label="ROE"                 value={m.roe}          format="percent"    benchmark={15} good="high" />
          <MetricRow label="Deuda/Equity"        value={m.debtToEquity} format="multiplier" benchmark={1}  good="low" />
          <MetricRow label="Margen Bruto"        value={m.grossMargin}  format="percent"    benchmark={40} good="high" />
          <MetricRow label="Margen FCF"          value={m.fcfMargin}    format="percent"    benchmark={15} good="high" />
        </tbody>
      </table>
      <p className="text-[10px] text-slate-600 mt-3">
        Verde = favorable vs benchmarks sectoriales generales. No es una recomendación de inversión.
      </p>
    </div>
  )
}
