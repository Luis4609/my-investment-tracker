export function Card({ children, className = '', onClick }) {
  const base = 'bg-slate-900 border border-slate-800 rounded-xl'
  const interactive = onClick ? 'cursor-pointer hover:border-slate-600 transition-colors' : ''
  return (
    <div className={`${base} ${interactive} ${className}`} onClick={onClick}>
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon }) {
  return (
    <div className="flex items-start justify-between p-5 pb-3">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="p-2 bg-slate-800 rounded-lg">
            <Icon size={18} className="text-slate-400" />
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
