'use client'

import Link from 'next/link'
import { useCart } from './CartProvider'

export default function CartLink() {
  const { items } = useCart()
  const count = items.reduce((n, i) => n + i.qty, 0)
  return <Link href="/cart">Cart ({count})</Link>
}
