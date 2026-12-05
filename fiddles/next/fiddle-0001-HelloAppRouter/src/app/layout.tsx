import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'Hello App Router'
}

// The root layout wraps every route and is NOT re-rendered on navigation — the nav persists.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/about">About</Link>
          <Link href="/counter">Counter</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  )
}
