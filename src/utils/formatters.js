export const fmt = {
  currency: (val, decimals = 2) => {
    if (val == null || isNaN(val)) return '—'
    const currency = localStorage.getItem('currency_preference') || 'USD'
    const rate = parseFloat(localStorage.getItem('currency_rate') || '0.92')
    const converted = currency === 'EUR' ? val * rate : val
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(converted)
  },

  percent: (val, decimals = 2) => {
    if (val == null || isNaN(val)) return '—'
    const sign = val > 0 ? '+' : ''
    return `${sign}${val.toFixed(decimals)}%`
  },

  large: (val) => {
    if (val == null || isNaN(val)) return '—'
    const currency = localStorage.getItem('currency_preference') || 'USD'
    const rate = parseFloat(localStorage.getItem('currency_rate') || '0.92')
    const converted = currency === 'EUR' ? val * rate : val
    const abs = Math.abs(converted)
    const sign = val < 0 ? '-' : ''
    const symbol = currency === 'EUR' ? '€' : '$'
    
    if (currency === 'EUR') {
      if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}T ${symbol}`
      if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}B ${symbol}`
      return `${sign}${abs.toFixed(0)}M ${symbol}`
    } else {
      if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}T`
      if (abs >= 1_000) return `${sign}${symbol}${(abs / 1_000).toFixed(1)}B`
      return `${sign}${symbol}${abs.toFixed(0)}M`
    }
  },

  number: (val, decimals = 1) => {
    if (val == null || isNaN(val)) return '—'
    return val.toFixed(decimals)
  },

  multiplier: (val) => {
    if (val == null || isNaN(val)) return '—'
    return `${val.toFixed(1)}x`
  },

  date: (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  },

  shortDate: (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
    })
  },

  daysUntil: (dateStr) => {
    if (!dateStr) return null
    const diff = new Date(dateStr + 'T00:00:00') - new Date()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  },
}

export function changeColor(val) {
  if (val == null) return 'text-slate-400'
  return val >= 0 ? 'text-emerald-400' : 'text-red-400'
}

export function changeBg(val) {
  if (val == null) return 'bg-slate-700'
  return val >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
}

export const RECOMMENDATION_STYLES = {
  COMPRAR:  { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40' },
  ACUMULAR: { bg: 'bg-blue-500/20',    text: 'text-blue-400',    border: 'border-blue-500/40' },
  MANTENER: { bg: 'bg-yellow-500/20',  text: 'text-yellow-400',  border: 'border-yellow-500/40' },
  REDUCIR:  { bg: 'bg-orange-500/20',  text: 'text-orange-400',  border: 'border-orange-500/40' },
  VENDER:   { bg: 'bg-red-500/20',     text: 'text-red-400',     border: 'border-red-500/40' },
}
