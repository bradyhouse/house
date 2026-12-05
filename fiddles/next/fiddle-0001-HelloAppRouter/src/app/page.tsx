import Link from 'next/link'

export default function Home() {
  return (
    <>
      <h1>Hello, App Router</h1>
      <p className="muted">
        Every folder under <code>src/app</code> with a <code>page.tsx</code> is a route. This page is{' '}
        <code>app/page.tsx</code>; the nav above lives in <code>app/layout.tsx</code> and survives navigation.
      </p>
      <div className="card">
        <p>
          Try <Link href="/about">/about</Link> (a server component) and <Link href="/counter">/counter</Link> (a
          client component with state). Navigation is client-side — no full reload.
        </p>
      </div>
    </>
  )
}
