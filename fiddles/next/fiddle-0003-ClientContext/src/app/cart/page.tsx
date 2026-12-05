'use client'

import { useCart } from '../CartProvider'

export default function Cart() {
  const { items, dispatch } = useCart()
  return (
    <>
      <h1>Cart</h1>
      {items.length === 0 && <p className="muted">Empty — add something from the shop.</p>}
      {items.map((i) => (
        <div className="card" key={i.id}>
          {i.name} × <strong>{i.qty}</strong> <button onClick={() => dispatch({ type: 'remove', id: i.id })}>Remove</button>
        </div>
      ))}
      <button disabled={items.length === 0} onClick={() => dispatch({ type: 'clear' })}>
        Clear
      </button>
    </>
  )
}
