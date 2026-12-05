import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'
import { CartProvider } from './CartProvider'
import CartLink from './CartLink'

export const metadata: Metadata = {
  title: 'Client Context'
}

// The layout is a server component, but it can render a client provider around its children.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <nav>
            <Link href="/">Shop</Link>
            <CartLink />
          </nav>
          <main>{children}</main>
        </CartProvider>
      </body>
    </html>
  )
}
