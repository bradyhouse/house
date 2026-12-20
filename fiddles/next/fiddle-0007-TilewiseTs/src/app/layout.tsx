import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tilewise'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* the canvas text uses this web font (a plain stylesheet link: next/font/google would fetch at build time) */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  )
}
