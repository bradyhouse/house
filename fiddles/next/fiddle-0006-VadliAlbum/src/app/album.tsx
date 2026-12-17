'use client'

import { useMemo, useRef, useState } from 'react'
import { Vadli, type VadliInstance, type VadliItem } from '@hetalhouse/vadli-react'

// A Client Component: the boundary between "rendered on the server" and "runs in the browser". Vadli animates and reads
// the DOM, so it can only run here. On the server this renders just an empty box; the control starts after hydration.
export function Album({ items, builtAt }: { items: VadliItem[]; builtAt: string }) {
  const [title, setTitle] = useState('Vadli - Hello World')
  // A structural option: how many photos the control gets. `items` is compared by reference, so it is memoized.
  const [count, setCount] = useState(items.length)
  const shown = useMemo(() => items.slice(0, count), [items, count])
  const [picks, setPicks] = useState<string[]>([])
  const [log, setLog] = useState<string[]>([])
  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 5))
  const vadli = useRef<VadliInstance>(null)

  return (
    <main className="page">
      <section className="stage" data-testid="stage">
        <Vadli
          ref={vadli}
          items={shown}
          speed={0.6}
          header={{ title }}
          footer={{ links: [{ label: 'Vadli on GitHub', href: 'https://github.com/hetalhouse/vadli' }] }}
          onReady={(all) => say(`ready: ${all.length} photos (in the browser)`)}
          onExpand={(item) => say(`opened ${item.name}`)}
          onCollapse={() => say('closed')}
          onSelectionChange={setPicks}
        />
      </section>

      <aside className="panel">
        <div>
          <h1>Vadli in Next.js</h1>
          <p>
            The same <code>&lt;Vadli /&gt;</code> from <code>@hetalhouse/vadli-react</code>, inside an App Router page: a Server Component fetches the photos (the ImageCloud fiddle&rsquo;s JSON feed) and a client component owns the control.
          </p>
        </div>

        <div className="card">
          <h2>Server vs browser</h2>
          <div className="stat">
            <span>Page rendered (server)</span>
            <b data-testid="built-at">{builtAt.slice(0, 19).replace('T', ' ')} UTC</b>
          </div>
          <div className="stat">
            <span>Photos the server fetched</span>
            <b data-testid="fetched">{items.length}</b>
          </div>
          <p>The server fetched the JSON feed with <code>fetchFeed</code> and sent only an empty box; the control started after hydration.</p>
        </div>

        <div className="card">
          <h2>Live option (no restart)</h2>
          <label>
            Title
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} data-testid="title-input" />
          </label>
        </div>

        <div className="card">
          <h2>Structural option (starts over)</h2>
          <label>
            Photos
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} data-testid="count-select">
              <option value={24}>24</option>
              <option value={96}>96</option>
              <option value={items.length}>All {items.length}</option>
            </select>
          </label>
        </div>

        <div className="card">
          <h2>Through the ref</h2>
          <div className="row">
            <button type="button" onClick={() => shown.slice(0, 3).forEach((i) => vadli.current?.select(i.id))} data-testid="pick3">
              Pick 3
            </button>
            <button type="button" onClick={() => vadli.current?.clearSelection()}>
              Clear picks
            </button>
            <button type="button" onClick={() => void vadli.current?.expand(shown[0].id)} data-testid="open-first">
              Open the first
            </button>
          </div>
          <div className="stat">
            <span>Picks</span>
            <b data-testid="picks">{picks.length}</b>
          </div>
          <ul className="log" data-testid="log" aria-label="Events">
            {log.map((line, i) => (
              <li key={`${line}-${i}`}>{line}</li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  )
}
