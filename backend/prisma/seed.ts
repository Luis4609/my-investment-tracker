import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Seed default RulesConfig
  const defaultRules = await prisma.rulesConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      assetConcentrationLimit: 20.0,
      sectorConcentrationLimit: 40.0,
      debtToEquityLimit: 1.5,
      minMarginOfSafetyForBuy: 20.0,
      maxMarginOfSafetyForSell: -20.0,
      qualityWeightsRoe: 25.0,
      qualityWeightsFcfMargin: 25.0,
      qualityWeightsDebtToEquity: 25.0,
      qualityWeightsGrossMargin: 25.0,
      qualityThresholdsRoe: "[[25, 1.0], [15, 0.8], [10, 0.6], [5, 0.4]]",
      qualityThresholdsFcf: "[[20, 1.0], [12, 0.8], [8, 0.6], [4, 0.4]]",
      qualityThresholdsDebt: "[[0.4, 1.0], [0.8, 0.8], [1.2, 0.6], [2.0, 0.4]]",
      qualityThresholdsGross: "[[60, 1.0], [40, 0.8], [25, 0.6], [15, 0.4]]"
    }
  })
  console.log('RulesConfig seeded:', defaultRules)

  // Seed some initial positions for demonstration
  // The user can customize this from the UI
  const googlePosition = await prisma.position.upsert({
    where: { ticker: 'GOOGL' },
    update: {},
    create: {
      ticker: 'GOOGL',
      shares: 10,
      avgPrice: 150.50,
      broker: 'Trading 212',
      notes: 'Mi inversión inicial en Inteligencia Artificial'
    }
  })

  const applePosition = await prisma.position.upsert({
    where: { ticker: 'AAPL' },
    update: {},
    create: {
      ticker: 'AAPL',
      shares: 15,
      avgPrice: 175.20,
      broker: 'Trade Republic',
      notes: 'Holding defensivo con alta recompra de acciones'
    }
  })

  // Seed transactions for these initial positions
  await prisma.transaction.createMany({
    data: [
      {
        ticker: 'GOOGL',
        type: 'BUY',
        shares: 10,
        price: 150.50,
        broker: 'Trading 212',
        notes: 'Compra inicial',
        date: new Date('2026-01-15')
      },
      {
        ticker: 'AAPL',
        type: 'BUY',
        shares: 15,
        price: 175.20,
        broker: 'Trade Republic',
        notes: 'Compra inicial',
        date: new Date('2026-02-10')
      }
    ]
  })

  console.log('Positions and Transactions seeded.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
