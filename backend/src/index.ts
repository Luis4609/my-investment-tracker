import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'

import rulesRouter from './routes/rules'
import portfolioRouter from './routes/portfolio'
import insightsRouter from './routes/insights'
import stocksRouter from './routes/stocks'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(helmet())
app.use(morgan('dev'))
app.use(express.json())

// Rutas de la API
app.use('/api/rules', rulesRouter)
app.use('/api/portfolio', portfolioRouter)
app.use('/api/insights', insightsRouter)
app.use('/api/stocks', stocksRouter)

// Ruta de estado de salud
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() })
})

// Ruta de estado de la API FMP
app.get('/api/status', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.FMP_API_KEY && process.env.FMP_API_KEY !== 'tu_api_key_aqui',
    timestamp: new Date()
  })
})

// Servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`)
})
