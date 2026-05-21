import { useQuery } from '@tanstack/react-query'
import { apiService } from '../services/apiService'
import { TICKER_LIST } from '../data/companies'

/**
 * Hook para obtener cotizaciones enriquecidas para una lista de tickers.
 * @param {string[]} customTickers - Tickers adicionales además de la lista estática.
 */
export function useQuotes(customTickers = []) {
  const tickers = Array.from(new Set([...TICKER_LIST, ...customTickers]))
  return useQuery({
    queryKey: ['quotes', tickers],
    queryFn: async () => {
      return apiService.getStockQuotes(tickers)
    },
    staleTime: 5 * 60 * 1000,       // 5 minutos
    refetchInterval: 5 * 60 * 1000, // Refrescar automáticamente cada 5 minutos
    retry: 1,
  })
}

/**
 * Hook para obtener el historial semanal de precios de un ticker.
 * @param {string} ticker - Ticker a consultar.
 */
export function useWeeklyHistory(ticker) {
  return useQuery({
    queryKey: ['weeklyHistory', ticker],
    queryFn: async () => {
      return apiService.getStockHistory(ticker)
    },
    staleTime: 30 * 60 * 1000, // 30 minutos
    enabled: !!ticker,
    retry: 1,
  })
}

/**
 * Hook para obtener el calendario de reportes de ganancias.
 */
export function useEarningsCalendar() {
  return useQuery({
    queryKey: ['earningsCalendar'],
    queryFn: async () => {
      return apiService.getEarningsCalendar()
    },
    staleTime: 60 * 60 * 1000, // 1 hora
    retry: 1,
  })
}

/**
 * Hook para obtener el estado de conexión del backend/API.
 */
export function useApiStatus() {
  return useQuery({
    queryKey: ['apiStatus'],
    queryFn: async () => {
      return apiService.getStatus()
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 1,
  })
}
