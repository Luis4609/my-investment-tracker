// Plantilla de configuración financiera para la aplicación
// Copia este archivo a src/data/companies.js y edítalo con tus activos personales.
// FCF en millones USD | Shares en millones | netDebt en millones (positivo = deuda neta)

export const COMPANIES = {
  AAPL: {
    name: 'Apple',
    fullName: 'Apple Inc.',
    ticker: 'AAPL',
    exchange: 'NASDAQ',
    sector: 'Tecnología / Hardware',
    description: 'iPhone, iPad, Mac, Servicios (App Store, Apple Music, iCloud)',
    color: '#A2AAAD',
    logo: '',
    broker: 'Tu Broker Ejemplo',
    dcf: {
      baseFCF: 100000,          // Ejemplo: $100B FCF
      sharesOutstanding: 15400, // Acciones en circulación (M)
      netDebt: 65000,           // Deuda neta en millones
      wacc: 0.08,               // Coste promedio ponderado del capital (8.0%)
      terminalGrowthRate: 0.025, // Tasa de crecimiento terminal (2.5%)
      currency: 'USD',
      scenarios: {
        bear: {
          label: 'Bajista',
          description: 'Crecimiento lento de hardware y presión regulatoria en servicios',
          growthRates: [0.05, 0.05, 0.04, 0.04, 0.03],
        },
        base: {
          label: 'Base',
          description: 'Crecimiento sólido de servicios e integración progresiva de IA',
          growthRates: [0.10, 0.09, 0.08, 0.08, 0.07],
        },
        bull: {
          label: 'Alcista',
          description: 'Superciclo impulsado por IA y nuevos dispositivos de computación espacial',
          growthRates: [0.15, 0.14, 0.13, 0.12, 0.10],
        },
      },
    },
    keyMetrics: {
      pe: 28.5,
      ps: 7.2,
      pb: 35.0,
      roe: 140.0,
      debtToEquity: 1.4,
      grossMargin: 46.2,
      fcfMargin: 25.8,
    },
    upcomingEvents: [
      { date: '2026-07-28', type: 'earnings', title: 'Resultados Q3 2026' },
    ],
  },

  MSFT: {
    name: 'Microsoft',
    fullName: 'Microsoft Corporation',
    ticker: 'MSFT',
    exchange: 'NASDAQ',
    sector: 'Tecnología / Software',
    description: 'Sistemas operativos, Azure Cloud, suite Office, gaming (Xbox) e IA (Copilot, OpenAI)',
    color: '#00A4EF',
    logo: 'M',
    broker: 'Tu Broker Ejemplo',
    dcf: {
      baseFCF: 75000,           // Ejemplo: $75B FCF
      sharesOutstanding: 7430,  // Acciones en circulación (M)
      netDebt: -45000,          // Caja neta (negativo = caja neta)
      wacc: 0.08,
      terminalGrowthRate: 0.03,
      currency: 'USD',
      scenarios: {
        bear: {
          label: 'Bajista',
          description: 'Desaceleración de Azure y CapEx masivo de IA que no se rentabiliza',
          growthRates: [0.08, 0.07, 0.06, 0.05, 0.04],
        },
        base: {
          label: 'Base',
          description: 'Azure mantiene buen ritmo e IA se adopta ampliamente en Office enterprise',
          growthRates: [0.15, 0.14, 0.13, 0.12, 0.11],
        },
        bull: {
          label: 'Alcista',
          description: 'Liderazgo indiscutible en IA y migración masiva a la nube',
          growthRates: [0.22, 0.20, 0.18, 0.16, 0.14],
        },
      },
    },
    keyMetrics: {
      pe: 32.0,
      ps: 11.5,
      pb: 11.2,
      roe: 38.5,
      debtToEquity: 0.28,
      grossMargin: 69.8,
      fcfMargin: 31.2,
    },
    upcomingEvents: [
      { date: '2026-07-23', type: 'earnings', title: 'Resultados Q4 2026' },
    ],
  },
}

export const TICKER_LIST = Object.keys(COMPANIES)
export const COMPANY_LIST = Object.values(COMPANIES)

// Tickers que requieren FMP premium y usarán datos estáticos si no hay API premium
export const PREMIUM_TICKERS = Object.entries(COMPANIES)
  .filter(([, c]) => c.fmpPremium)
  .map(([ticker]) => ticker)
