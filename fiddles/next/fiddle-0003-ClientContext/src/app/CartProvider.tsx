'use client'

import { createContext, useContext, useReducer, type Dispatch } from 'react'

export interface Item {
  id: string
  name: string
  qty: number
}

type Action = { type: 'add'; id: string; name: string } | { type: 'remove'; id: string } | { type: 'clear' }

function reducer(items: Item[], a: Action): Item[] {
  switch (a.type) {
    case 'add': {
      const hit = items.find((i) => i.id === a.id)
      return hit ? items.map((i) => (i.id === a.id ? { ...i, qty: i.qty + 1 } : i)) : [...items, { id: a.id, name: a.name, qty: 1 }]
    }
    case 'remove':
      return items.filter((i) => i.id !== a.id)
    case 'clear':
      return []
  }
}

const CartContext = createContext<{ items: Item[]; dispatch: Dispatch<Action> } | null>(null)

// Mounted in the ROOT layout, so the state survives client-side navigation between routes —
// the provide/inject of the Vue fiddle, spelled createContext/useContext.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, dispatch] = useReducer(reducer, [])
  return <CartContext.Provider value={{ items, dispatch }}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
