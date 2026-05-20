import { Calendar, Clock, Bell } from 'lucide-react'
import { COMPANY_LIST, COMPANIES } from '../data/companies'
import { fmt } from '../utils/formatters'
import { Badge } from '../components/ui/Badge'
import { useNavigate } from 'react-router-dom'

const EVENT_TYPES = {
  earnings:   { label: 'Resultados', color: 'blue',   bg: 'bg-blue-500/10 border-blue-500/20' },
  conference: { label: 'Conferencia', color: 'purple', bg: 'bg-purple-500/10 border-purple-500/20' },
  event:      { label: 'Evento',     color: 'cyan',   bg: 'bg-cyan-500/10 border-cyan-500/20' },
  regulatory: { label: 'Regulatorio', color: 'orange', bg: 'bg-orange-500/10 border-orange-500/20' },
}

function getAllEvents() {
  const events = []
  COMPANY_LIST.forEach((company) => {
    company.upcomingEvents.forEach((ev) => {
      events.push({ ...ev, company })
    })
  })
  return events.sort((a, b) => new Date(a.date) - new Date(b.date))
}

export default function Events() {
  const navigate = useNavigate()
  const events = getAllEvents()

  const upcoming = events.filter((e) => (fmt.daysUntil(e.date) ?? -1) >= 0)
  const past = events.filter((e) => (fmt.daysUntil(e.date) ?? 0) < 0)

  const nextEarnings = upcoming.filter((e) => e.type === 'earnings').slice(0, 3)

  return (
    <div className="space-y-6">
      {/* Next earnings highlight */}
      <div className="grid grid-cols-3 gap-4">
        {nextEarnings.map((ev) => {
          const days = fmt.daysUntil(ev.date)
          return (
            <div
              key={ev.company.ticker + ev.date}
              className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 cursor-pointer hover:bg-blue-500/15 transition-all"
              onClick={() => navigate(`/analysis?ticker=${ev.company.ticker}`)}
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-sm"
                  style={{ backgroundColor: ev.company.color + '33', color: ev.company.color }}
                >
                  {ev.company.logo}
                </div>
                <span className="text-white font-semibold text-sm">{ev.company.ticker}</span>
              </div>
              <p className="text-xs text-slate-300">{ev.title}</p>
              <div className="flex items-center gap-1.5 mt-2">
                <Clock size={11} className="text-blue-400" />
                <span className="text-blue-400 text-xs font-medium">
                  {days === 0 ? 'Hoy' : `En ${days} días`}
                </span>
                <span className="text-slate-600 text-xs">— {fmt.date(ev.date)}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Upcoming events list */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-800">
          <Calendar size={16} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-white">Próximos eventos</h2>
          <span className="ml-auto text-xs text-slate-500">{upcoming.length} evento{upcoming.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="divide-y divide-slate-800/50">
          {upcoming.length === 0 && (
            <div className="py-12 text-center text-slate-600 text-sm">No hay eventos próximos</div>
          )}
          {upcoming.map((ev, i) => {
            const type = EVENT_TYPES[ev.type] || { label: 'Evento', color: 'slate', bg: '' }
            const days = fmt.daysUntil(ev.date)
            return (
              <div
                key={i}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-800/30 cursor-pointer transition-colors"
                onClick={() => navigate(`/analysis?ticker=${ev.company.ticker}`)}
              >
                {/* Date block */}
                <div className="text-center w-12 flex-shrink-0">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">
                    {new Date(ev.date + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' })}
                  </p>
                  <p className="text-xl font-bold text-white leading-none">
                    {new Date(ev.date + 'T00:00:00').getDate()}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    {new Date(ev.date + 'T00:00:00').getFullYear()}
                  </p>
                </div>

                {/* Divider */}
                <div className="w-px h-10 bg-slate-800 flex-shrink-0" />

                {/* Company */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm flex-shrink-0"
                  style={{ backgroundColor: ev.company.color + '33', color: ev.company.color }}
                >
                  {ev.company.logo}
                </div>

                {/* Event info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{ev.company.ticker}</span>
                    <Badge color={type.color} size="xs">{type.label}</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{ev.title}</p>
                </div>

                {/* Days until */}
                <div className="text-right flex-shrink-0">
                  {days === 0 ? (
                    <span className="text-xs font-bold text-yellow-400 bg-yellow-500/20 px-2 py-1 rounded-lg">HOY</span>
                  ) : (
                    <div>
                      <p className="text-lg font-bold text-white">{days}</p>
                      <p className="text-[10px] text-slate-600">días</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Past events */}
      {past.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-slate-500">Eventos pasados recientes</h2>
          </div>
          <div className="divide-y divide-slate-800/50">
            {past.reverse().map((ev, i) => {
              const type = EVENT_TYPES[ev.type] || { label: 'Evento', color: 'slate' }
              return (
                <div key={i} className="flex items-center gap-4 px-5 py-3 opacity-50">
                  <div className="text-center w-12 flex-shrink-0">
                    <p className="text-[10px] text-slate-500 uppercase font-medium">
                      {new Date(ev.date + 'T00:00:00').toLocaleDateString('es-ES', { month: 'short' })}
                    </p>
                    <p className="text-base font-bold text-slate-400 leading-none">
                      {new Date(ev.date + 'T00:00:00').getDate()}
                    </p>
                  </div>
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0"
                    style={{ backgroundColor: ev.company.color + '22', color: ev.company.color }}
                  >
                    {ev.company.logo}
                  </div>
                  <div className="flex-1">
                    <span className="text-xs text-slate-400">{ev.company.ticker} — {ev.title}</span>
                  </div>
                  <Badge color={type.color} size="xs">{type.label}</Badge>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Earnings calendar note */}
      <div className="flex items-center gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-500">
        <Bell size={14} className="flex-shrink-0 text-slate-600" />
        <p>
          Los eventos se actualizan manualmente en <code className="bg-slate-800 px-1 rounded">src/data/companies.js</code>.
          Con la API FMP configurada, los earnings se obtienen automáticamente del calendario oficial.
        </p>
      </div>
    </div>
  )
}
