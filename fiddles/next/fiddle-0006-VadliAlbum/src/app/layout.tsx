import type { Metadata } from 'next'
import '@hetalhouse/vadli/style' // Vadli's stylesheet, once, for the whole app
import './globals.css'

export const metadata: Metadata = {
  title: 'Vadli in Next.js'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
