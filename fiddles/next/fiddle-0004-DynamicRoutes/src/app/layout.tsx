import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'Dynamic Routes'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Posts</Link>
          <Link href="/docs/getting/started">Docs</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  )
}
