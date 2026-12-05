import { useState } from 'react'
import Gauge from './Gauge'
import './App.css'

// The harness is done for you: a slider owns `value` and passes it DOWN as a prop.
// Your job is Gauge.tsx — make the picture follow the prop.
export default function App() {
  const [value, setValue] = useState(40)
  return (
    <main className="app">
      <h1>Canvas Gauge</h1>
      <Gauge value={value} />
      <label>
        value: <strong data-testid="readout">{value}</strong>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
        />
      </label>
    </main>
  )
}
