import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, ExternalLink } from 'lucide-react'
import { useQuotes } from '../hooks/useStockData'
import { COMPANIES, COMPANY_LIST } from '../data/companies'
import { DCFScenarioPanel } from '../components/analysis/DCFScenarioPanel'
import { FundamentalsTable } from '../components/analysis/FundamentalsTable'
import { fmt } from '../utils/formatters'
import { Badge } from '../components/ui/Badge'

const EVENT_TYPES = {
  earnings:   { label: 'Resultados', color: 'blue' },
  conference: { label: 'Conferencia', color: 'purple' },
  event:      { label: 'Evento',    color: 'cyan' },
  regulatory: { label: 'Regulatorio', color: 'orange' },
}

export default function Analysis() {
  const [searchParams] = useSearchParams()
  const initialTicker = searchParams.get('ticker') || 'GOOGL'
  const [selectedTicker, setSelectedTicker] = useState(initialTicker)
  const [open, setOpen] = useState(false)

  const { data: quotes } = useQuotes()
  const company = COMPANIES[selectedTicker]
  const quote = quotes?.[selectedTicker]

  return (
    <div className="space-y-6">
      {/* Company selector */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-3 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 hover:border-slate-500 transition-all min-w-[220px]"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
              style={{ backgroundColor: company.color + '33', color: company.color }}
            >
              {company.logo}
            </div>
            <div className="flex-1 text-left">
              <p className="text-white text-sm font-medium">{company.ticker}</p>
              <p className="text-slate-500 text-xs">{company.name}</p>
            </div>
            <ChevronDown size={14} className={`text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="absolute top-full mt-2 left-0 z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-xl overflow-hidden min-w-[220px]">
              {COMPANY_LIST.map((c) => (
                <button
                  key={c.ticker}
                  onClick={() => { setSelectedTicker(c.ticker); setOpen(false) }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 transition-colors text-left ${c.ticker === selectedTicker ? 'bg-slate-800' : ''}`}
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px]"
                    style={{ backgroundColor: c.color + '33', color: c.color }}
                  >
                    {c.logo}
                  </div>
                  <div>
                    <p className="text-white text-xs font-medium">{c.ticker}</p>
                    <p className="text-slate-500 text-[10px]">{c.name}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Price badge */}
        {quote && (
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-white tabular-nums">{fmt.currency(quote.price)}</span>
            <span className={`text-sm font-medium tabular-nums px-2 py-1 rounded-lg ${quote.changePercent >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
              {fmt.percent(quote.changePercent)}
            </span>
          </div>
        )}
      </div>

      {/* Company description */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-base font-semibold text-white mb-1">{company.fullName}</h2>
            <p className="text-sm text-slate-400">{company.description}</p>
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <Badge color="slate">{company.sector}</Badge>
              <Badge color="slate">{company.exchange}</Badge>
              <Badge color={company.broker === 'Trade Republic' ? 'purple' : 'blue'}>
                {company.broker}
              </Badge>
              <Badge color="slate">{company.dcf.currency}</Badge>
            </div>
          </div>
          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-3 text-right flex-shrink-0">
            {quote?.mktCap && (
              <div>
                <p className="text-xs text-slate-500">Mkt Cap</p>
                <p className="text-sm font-semibold text-white">{fmt.large(quote.mktCap)}</p>
              </div>
            )}
            {quote?.pe && (
              <div>
                <p className="text-xs text-slate-500">P/E</p>
                <p className="text-sm font-semibold text-white">{fmt.number(quote.pe, 1)}x</p>
              </div>
            )}
            {quote?.yearHigh && (
              <div>
                <p className="text-xs text-slate-500">52W Max</p>
                <p className="text-sm font-semibold text-white">{fmt.currency(quote.yearHigh, 0)}</p>
              </div>
            )}
            {quote?.yearLow && (
              <div>
                <p className="text-xs text-slate-500">52W Min</p>
                <p className="text-sm font-semibold text-white">{fmt.currency(quote.yearLow, 0)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* DCF — 2/3 width */}
        <div className="col-span-2 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Análisis DCF — 5 años, 3 escenarios</h3>
            <DCFScenarioPanel key={company.ticker} company={company} currentPrice={quote?.price} />
          </div>
        </div>

        {/* Right sidebar — 1/3 */}
        <div className="space-y-6">
          <FundamentalsTable company={company} />

          {/* Upcoming events */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-400 mb-3">Próximos eventos</p>
            <div className="space-y-3">
              {company.upcomingEvents.length ? (
                company.upcomingEvents.map((event, i) => {
                  const daysUntil = fmt.daysUntil(event.date)
                  const type = EVENT_TYPES[event.type] || { label: 'Evento', color: 'slate' }
                  return (
                    <div key={i} className="flex items-start gap-3">
                      <div className="text-center flex-shrink-0 w-10">
                        <p className="text-[10px] text-slate-500 uppercase">
                          {new Date(event.date + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' })}
                        </p>
                        <p className="text-sm font-bold text-white leading-none">
                          {new Date(event.date + 'T00:00:00').getDate()}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-300 font-medium truncate">{event.title}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge color={type.color} size="xs">{type.label}</Badge>
                          {daysUntil != null && (
                            <span className="text-[10px] text-slate-600">
                              {daysUntil > 0 ? `en ${daysUntil}d` : daysUntil === 0 ? 'hoy' : 'pasado'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-xs text-slate-600">No hay eventos registrados</p>
              )}
            </div>
          </div>

          {/* Scenario descriptions */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <p className="text-xs font-medium text-slate-400">Descripción de escenarios</p>
            {(['bear', 'base', 'bull']).map((key) => {
              const colors = { bear: 'text-red-400', base: 'text-blue-400', bull: 'text-emerald-400' }
              const labels = { bear: 'Bajista', base: 'Base', bull: 'Alcista' }
              return (
                <div key={key}>
                  <p className={`text-xs font-semibold ${colors[key]}`}>{labels[key]}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    {company.dcf.scenarios[key].description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <p className="text-[11px] text-slate-700 text-center">
        Este análisis DCF es únicamente educativo. Los valores intrínsecos son estimaciones basadas en supuestos que pueden variar.
        No constituye asesoramiento financiero. Consulta a un asesor cualificado antes de invertir.
      </p>
    </div>
  )
}
