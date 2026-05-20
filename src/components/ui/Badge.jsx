export function Badge({ children, color = 'slate', size = 'sm' }) {
  const colors = {
    slate:   'bg-slate-700 text-slate-300',
    emerald: 'bg-emerald-500/20 text-emerald-400',
    red:     'bg-red-500/20 text-red-400',
    blue:    'bg-blue-500/20 text-blue-400',
    yellow:  'bg-yellow-500/20 text-yellow-400',
    orange:  'bg-orange-500/20 text-orange-400',
    purple:  'bg-purple-500/20 text-purple-400',
    cyan:    'bg-cyan-500/20 text-cyan-400',
  }
  const sizes = {
    xs: 'text-[10px] px-1.5 py-0.5',
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
  }
  return (
    <span className={`inline-flex items-center rounded-full font-medium ${colors[color]} ${sizes[size]}`}>
      {children}
    </span>
  )
}
