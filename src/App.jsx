import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Layout } from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import WeeklyReport from './pages/WeeklyReport'
import Analysis from './pages/Analysis'
import Events from './pages/Events'
import Portfolio from './pages/Portfolio'
import Insights from './pages/Insights'
import { CurrencyProvider } from './context/CurrencyContext'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <CurrencyProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/"          element={<Dashboard />} />
              <Route path="/report"    element={<WeeklyReport />} />
              <Route path="/analysis"  element={<Analysis />} />
              <Route path="/events"    element={<Events />} />
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/insights"  element={<Insights />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </CurrencyProvider>
  )
}
