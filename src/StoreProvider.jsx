import { useState } from 'react'
import { StoreContext } from './store-context.js'

export function StoreProvider({ children }) {
  const [cart, setCart] = useState({})
  const [theme, setTheme] = useState('light')

  function addProduct(id) {
    setCart((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }))
  }

  function removeProduct(id) {
    setCart((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function toggleTheme() {
    setTheme((current) => current === 'light' ? 'dark' : 'light')
  }

  return (
    <StoreContext.Provider value={{ cart, theme, addProduct, removeProduct, toggleTheme }}>
      {children}
    </StoreContext.Provider>
  )
}
