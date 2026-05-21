import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { DEFAULT_RULES_CONFIG, parseDbRulesConfig } from '../utils/rulesEngine'

const router = Router()
const prisma = new PrismaClient()

// Zod Schema para validación de la configuración
const rulesConfigSchema = z.object({
  assetConcentrationLimit: z.number().min(1).max(100),
  sectorConcentrationLimit: z.number().min(1).max(100),
  debtToEquityLimit: z.number().min(0.1).max(10),
  minMarginOfSafetyForBuy: z.number().min(0).max(100),
  maxMarginOfSafetyForSell: z.number().min(-100).max(0),
  qualityScoreWeights: z.object({
    roe: z.number().min(0).max(100),
    fcfMargin: z.number().min(0).max(100),
    debtToEquity: z.number().min(0).max(100),
    grossMargin: z.number().min(0).max(100),
  }),
  qualityThresholds: z.object({
    roe: z.array(z.tuple([z.number(), z.number()])),
    fcf: z.array(z.tuple([z.number(), z.number()])),
    debt: z.array(z.tuple([z.number(), z.number()])),
    gross: z.array(z.tuple([z.number(), z.number()])),
  }).optional()
})

// GET /api/rules
router.get('/', async (req: Request, res: Response) => {
  try {
    const dbConfig = await prisma.rulesConfig.findUnique({
      where: { id: 1 }
    })
    
    if (!dbConfig) {
      return res.json(DEFAULT_RULES_CONFIG)
    }

    const config = parseDbRulesConfig(dbConfig)
    return res.json(config)
  } catch (err: any) {
    console.error('Error obteniendo configuración de reglas:', err.message)
    return res.status(500).json({ error: 'Error interno del servidor al cargar las reglas.' })
  }
})

// POST /api/rules
router.post('/', async (req: Request, res: Response) => {
  try {
    const validated = rulesConfigSchema.safeParse(req.body)
    if (!validated.success) {
      return res.status(400).json({ error: 'Configuración inválida.', details: validated.error.format() })
    }

    const data = validated.data
    
    // Serializar los thresholds opcionales a String para SQLite
    const thresholds = data.qualityThresholds || DEFAULT_RULES_CONFIG.qualityThresholds
    
    const dbConfig = await prisma.rulesConfig.upsert({
      where: { id: 1 },
      update: {
        assetConcentrationLimit: data.assetConcentrationLimit,
        sectorConcentrationLimit: data.sectorConcentrationLimit,
        debtToEquityLimit: data.debtToEquityLimit,
        minMarginOfSafetyForBuy: data.minMarginOfSafetyForBuy,
        maxMarginOfSafetyForSell: data.maxMarginOfSafetyForSell,
        qualityWeightsRoe: data.qualityScoreWeights.roe,
        qualityWeightsFcfMargin: data.qualityScoreWeights.fcfMargin,
        qualityWeightsDebtToEquity: data.qualityScoreWeights.debtToEquity,
        qualityWeightsGrossMargin: data.qualityScoreWeights.grossMargin,
        qualityThresholdsRoe: JSON.stringify(thresholds.roe),
        qualityThresholdsFcf: JSON.stringify(thresholds.fcf),
        qualityThresholdsDebt: JSON.stringify(thresholds.debt),
        qualityThresholdsGross: JSON.stringify(thresholds.gross),
      },
      create: {
        id: 1,
        assetConcentrationLimit: data.assetConcentrationLimit,
        sectorConcentrationLimit: data.sectorConcentrationLimit,
        debtToEquityLimit: data.debtToEquityLimit,
        minMarginOfSafetyForBuy: data.minMarginOfSafetyForBuy,
        maxMarginOfSafetyForSell: data.maxMarginOfSafetyForSell,
        qualityWeightsRoe: data.qualityScoreWeights.roe,
        qualityWeightsFcfMargin: data.qualityScoreWeights.fcfMargin,
        qualityWeightsDebtToEquity: data.qualityScoreWeights.debtToEquity,
        qualityWeightsGrossMargin: data.qualityScoreWeights.grossMargin,
        qualityThresholdsRoe: JSON.stringify(thresholds.roe),
        qualityThresholdsFcf: JSON.stringify(thresholds.fcf),
        qualityThresholdsDebt: JSON.stringify(thresholds.debt),
        qualityThresholdsGross: JSON.stringify(thresholds.gross),
      }
    })

    return res.json(parseDbRulesConfig(dbConfig))
  } catch (err: any) {
    console.error('Error guardando configuración de reglas:', err.message)
    return res.status(500).json({ error: 'Error interno al guardar las reglas.' })
  }
})

export default router
