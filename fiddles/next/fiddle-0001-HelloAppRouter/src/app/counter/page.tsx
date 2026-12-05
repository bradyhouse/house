'use client'

import { useState } from 'react'

// 'use client' opts this file (and what it imports) into the browser bundle so it can hold state.
export default function Counter() {
  const [n, setN] = useState(0)
  return (
    <>
      <h1>Counter</h1>
      <p className="muted">A client component: hydrated in the browser, state lives in React.</p>
      <div className="card">
        <button onClick={() => setN(n - 1)}>−</button> <strong data-testid="count">{n}</strong>{' '}
        <button onClick={() => setN(n + 1)}>+</button>
      </div>
    </>
  )
}
