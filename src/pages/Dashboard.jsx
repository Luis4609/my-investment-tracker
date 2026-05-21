import { TrendingUp, TrendingDown, BarChart3, AlertCircle } from 'lucide-react'
import { useQuotes, useApiStatus } from '../hooks/useStockData'
import { StockCard } from '../components/dashboard/StockCard'
import { SkeletonCard } from '../components/ui/LoadingSpinner'
import { COMPANY_LIST } from '../data/companies'
import { fmt, changeColor } from '../utils/formatters'
import { calculateAllScenarios } from '../utils/dcf'

export default function Dashboard() {
  const { data: quotes, isLoading, isError } = useQuotes()
  const { data: statusData } = useApiStatus()
  const hasApiKey = statusData?.hasApiKey ?? false

  // Summary stats
  const gainers = COMPANY_LIST.filter((c) => (quotes?.[c.ticker]?.changePercent ?? 0) > 0).length
  const losers  = COMPANY_LIST.length - gainers

  const buys = COMPANY_LIST.filter((c) => {
    const q = quotes?.[c.ticker]
    if (!q) return false
    const dcf = calculateAllScenarios(c, q.price)
    return ['COMPRAR', 'ACUMULAR'].includes(dcf.recommendation?.action)
  }).length

  return (
    <div className="space-y-6">
      {/* API key warning */}
      {!hasApiKey && (
        <div className="flex items-center gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-sm text-yellow-400">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>
            Mostrando datos de demo. Para precios reales, crea un archivo <code className="bg-yellow-500/20 px-1 rounded">.env</code> con{' '}
            <code className="bg-yellow-500/20 px-1 rounded">VITE_FMP_API_KEY=tu_clave</code> desde{' '}
            <a href="https://financialmodelingprep.com" target="_blank" rel="noreferrer" className="underline">financialmodelingprep.com</a>
          </span>
        </div>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Compañías seguidas"
          value={COMPANY_LIST.length}
          icon={<BarChart3 size={16} className="text-blue-400" />}
          color="blue"
        />
        <StatCard
          label="En alza hoy"
          value={gainers}
          icon={<TrendingUp size={16} className="text-emerald-400" />}
          color="emerald"
        />
        <StatCard
          label="En baja hoy"
          value={losers}
          icon={<TrendingDown size={16} className="text-red-400" />}
          color="red"
        />
        <StatCard
          label="Señal COMPRAR/ACUMULAR"
          value={quotes ? buys : '—'}
          icon={<BarChart3 size={16} className="text-purple-400" />}
          color="purple"
          subtitle="según DCF base"
        />
      </div>

      {/* Stock grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-300">Mis posiciones</h2>
          {isError && (
            <span className="text-xs text-red-400 bg-red-500/10 px-2 py-1 rounded">
              Error cargando datos
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading
            ? Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)
            : COMPANY_LIST.map((company) => (
                <StockCard
                  key={company.ticker}
                  company={company}
                  quote={quotes?.[company.ticker]}
                />
              ))}
        </div>
      </div>

      {/* Disclaimer */}
      <p className="text-[11px] text-slate-700 text-center pt-2">
        Los análisis DCF son modelos educativos y no constituyen asesoramiento financiero.
        Siempre realiza tu propio análisis antes de invertir.
      </p>
    </div>
  )
}

function StatCard({ label, value, icon, color, subtitle }) {
  const bgColors = {
    blue:    'bg-blue-500/10 border-blue-500/20',
    emerald: 'bg-emerald-500/10 border-emerald-500/20',
    red:     'bg-red-500/10 border-red-500/20',
    purple:  'bg-purple-500/10 border-purple-500/20',
  }
  return (
    <div className={`rounded-xl border p-4 ${bgColors[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-500">{label}</span>
        {icon}
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
      {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
    </div>
  )
}
