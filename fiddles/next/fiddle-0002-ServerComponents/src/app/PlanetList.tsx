'use client'

import { useState } from 'react'

export interface Planet {
  name: string
  kind: string
  moons: number
}

// A client island: it receives plain serializable props from the server component and adds
// interactivity. Only THIS file (plus React) ships to the browser — not the fs read that fed it.
export default function PlanetList({ planets }: { planets: Planet[] }) {
  const [kind, setKind] = useState('all')
  const kinds = ['all', ...new Set(planets.map((p) => p.kind))]
  const shown = planets.filter((p) => kind === 'all' || p.kind === kind)
  return (
    <div className="card">
      <label htmlFor="kind">Filter (client state)</label>
      <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
        {kinds.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <ul>
        {shown.map((p) => (
          <li key={p.name}>
            {p.name} <span className="muted">— {p.kind}, {p.moons} moons</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
