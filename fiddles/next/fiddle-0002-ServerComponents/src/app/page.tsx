import { readFile } from 'node:fs/promises'
import path from 'node:path'
import PlanetList, { type Planet } from './PlanetList'

// An async SERVER component: it may await, and it may use Node APIs. With `output: 'export'` this
// runs once at build time and the result is baked into the HTML.
async function loadPlanets(): Promise<Planet[]> {
  const file = path.join(process.cwd(), 'src', 'data', 'planets.json')
  return JSON.parse(await readFile(file, 'utf8'))
}

export default async function Page() {
  const planets = await loadPlanets()
  return (
    <main>
      <h1>Server Components</h1>
      <p className="muted">
        The list below was read from disk by a server component at build time ({planets.length} planets). The filter is a
        client component receiving that data as props.
      </p>
      <PlanetList planets={planets} />
    </main>
  )
}
