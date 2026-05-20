export function LoadingSpinner({ size = 24, className = '' }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-slate-700 border-t-blue-500 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-xl p-5 animate-pulse ${className}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 bg-slate-800 rounded-full" />
        <div className="space-y-1.5">
          <div className="h-3 bg-slate-800 rounded w-24" />
          <div className="h-2.5 bg-slate-800 rounded w-16" />
        </div>
      </div>
      <div className="h-7 bg-slate-800 rounded w-32 mb-2" />
      <div className="h-4 bg-slate-800 rounded w-20" />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <Icon size={40} className="text-slate-700 mb-4" />}
      <p className="text-slate-400 font-medium">{title}</p>
      {description && <p className="text-slate-600 text-sm mt-1">{description}</p>}
    </div>
  )
}
