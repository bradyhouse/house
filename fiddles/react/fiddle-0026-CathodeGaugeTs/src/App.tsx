import { useState } from 'react'
import CathodeGauge from './CathodeGauge'
import './App.css'

// The harness is done for you. A slider (and three jump buttons) own `value` and pass it DOWN.
// Your job is CathodeGauge.tsx — turn that prop into Cathode's pixels, and make the needle glide.
export default function App() {
  const [value, setValue] = useState(0)
  return (
    <main className="app">
      <h1>Cathode Gauge</h1>
      <CathodeGauge value={value} />
      <div className="jumps">
        {[-80, 0, 80].map((v) => (
          <button key={v} onClick={() => setValue(v)}>
            {v > 0 ? `+${v}` : v}
          </button>
        ))}
      </div>
      <label>
        value: <strong data-testid="readout">{value}</strong>
        <input
          type="range"
          min={-100}
          max={100}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
        />
      </label>
    </main>
  )
}
