export default function About() {
  return (
    <>
      <h1>About</h1>
      <p className="muted">
        A server component: rendered once at build time (static export) and shipped as HTML — no component JS is sent
        to the browser for it.
      </p>
      <div className="card">Built at {new Date().toISOString()}</div>
    </>
  )
}
