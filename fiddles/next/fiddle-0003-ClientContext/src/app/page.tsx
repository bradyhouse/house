'use client'

import { useCart } from './CartProvider'

const PRODUCTS = [
  { id: 'brush', name: 'Round brush' },
  { id: 'gesso', name: 'Gesso (500 ml)' },
  { id: 'canvas', name: 'Canvas panel' }
]

export default function Shop() {
  const { dispatch } = useCart()
  return (
    <>
      <h1>Shop</h1>
      <p className="muted">Add items here; the nav count and the /cart route read the same context.</p>
      {PRODUCTS.map((p) => (
        <div className="card" key={p.id}>
          {p.name}{' '}
          <button onClick={() => dispatch({ type: 'add', id: p.id, name: p.name })}>Add</button>
        </div>
      ))}
    </>
  )
}
