import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Calendar,
  Briefcase,
  ChevronRight,
  Wifi,
  WifiOff,
  Sparkles,
} from 'lucide-react'
import { COMPANY_LIST } from '../../data/companies'
import { useApiStatus } from '../../hooks/useStockData'

const NAV_ITEMS = [
  { path: '/',          icon: LayoutDashboard, label: 'Dashboard',       end: true },
  { path: '/report',    icon: TrendingUp,      label: 'Informe Semanal' },
  { path: '/analysis',  icon: BarChart3,        label: 'Análisis DCF' },
  { path: '/events',    icon: Calendar,         label: 'Eventos' },
  { path: '/portfolio', icon: Briefcase,        label: 'Portfolio' },
  { path: '/insights',  icon: Sparkles,         label: 'Insights & Riesgos' },
]

export function Sidebar() {
  const { data: statusData } = useApiStatus()
  const hasApiKey = statusData?.hasApiKey ?? false

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-slate-900 border-r border-slate-800 flex flex-col z-30">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            IT
          </div>
          <div>
            <p className="text-white font-semibold text-sm">Investment</p>
            <p className="text-slate-500 text-xs -mt-0.5">Tracker</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ path, icon: Icon, label, end }) => (
          <NavLink
            key={path}
            to={path}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all group ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 font-medium'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={16} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} />}
              </>
            )}
          </NavLink>
        ))}

        {/* Separador + lista de empresas */}
        <div className="pt-4 pb-1">
          <p className="text-xs text-slate-600 px-3 font-medium uppercase tracking-wider">
            Mis posiciones
          </p>
        </div>
        {COMPANY_LIST.map((c) => (
          <NavLink
            key={c.ticker}
            to={`/analysis?ticker=${c.ticker}`}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-white hover:bg-slate-800 transition-all"
          >
            <span
              className="w-5 h-5 rounded flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
              style={{ backgroundColor: c.color }}
            >
              {c.logo}
            </span>
            <span className="flex-1 truncate">{c.ticker}</span>
            <span className="text-slate-700 text-[10px]">{c.broker === 'Trade Republic' ? 'TR' : 'T212'}</span>
          </NavLink>
        ))}
      </nav>

      {/* API status */}
      <div className="px-4 py-3 border-t border-slate-800">
        <div className={`flex items-center gap-2 text-xs ${hasApiKey ? 'text-emerald-500' : 'text-yellow-500'}`}>
          {hasApiKey ? <Wifi size={12} /> : <WifiOff size={12} />}
          {hasApiKey ? 'API conectada (FMP)' : 'Datos de demo'}
        </div>
        {!hasApiKey && (
          <p className="text-[10px] text-slate-600 mt-0.5 leading-tight">
            Añade VITE_FMP_API_KEY en .env
          </p>
        )}
      </div>
    </aside>
  )
}
