import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useCurrency } from '../../context/CurrencyContext'

const PAGE_TITLES = {
  '/':          'Dashboard',
  '/report':    'Informe Semanal',
  '/analysis':  'Análisis DCF',
  '/events':    'Eventos & Calendario',
  '/portfolio': 'Mi Portfolio',
  '/insights':  'Insights & Riesgos',
}

export function Layout() {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] || 'Investment Tracker'
  const { currency, setCurrency } = useCurrency()
  const now = new Date().toLocaleDateString('es-ES', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />
      <main className="flex-1 ml-60 min-h-screen">
        {/* Top header */}
        <header className="sticky top-0 z-20 bg-slate-950/80 backdrop-blur border-b border-slate-800/50 px-8 py-4 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-white">{title}</h1>
          <div className="flex items-center gap-4">
            <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              <button
                onClick={() => setCurrency('USD')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${currency === 'USD' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency('EUR')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${currency === 'EUR' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-300'}`}
              >
                EUR (€)
              </button>
            </div>
            <p className="text-xs text-slate-500 capitalize">{now}</p>
          </div>
        </header>
        {/* Page content */}
        <div className="p-8">
          <Outlet key={currency} />
        </div>
      </main>
    </div>
  )
}
