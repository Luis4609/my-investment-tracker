import React, { createContext, useContext, useState, useEffect } from 'react'

const CurrencyContext = createContext()

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(() => {
    return localStorage.getItem('currency_preference') || 'USD'
  })
  const [usdToEurRate, setUsdToEurRate] = useState(() => {
    return parseFloat(localStorage.getItem('currency_rate') || '0.92')
  })

  useEffect(() => {
    async function fetchRate() {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD')
        if (res.ok) {
          const data = await res.json()
          if (data && data.rates && data.rates.EUR) {
            setUsdToEurRate(data.rates.EUR)
            localStorage.setItem('currency_rate', data.rates.EUR.toString())
          }
        }
      } catch (err) {
        console.error('Error fetching exchange rate:', err)
      }
    }
    fetchRate()
  }, [])

  const setCurrency = (curr) => {
    setCurrencyState(curr)
    localStorage.setItem('currency_preference', curr)
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, usdToEurRate }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  return useContext(CurrencyContext)
}
