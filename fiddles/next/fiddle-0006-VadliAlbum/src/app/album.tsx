'use client'

import { useRef, useState } from 'react'
import { Vadli, type VadliInstance, type VadliItem } from '@hetalhouse/vadli-react'

// A Client Component: the boundary between "rendered on the server" and "runs in the browser". Vadli animates and reads
// the DOM, so it can only run here. On the server this renders just an empty box; the control starts after hydration.
export function Album({ items, builtAt }: { items: VadliItem[]; builtAt: string }) {
  const [title, setTitle] = useState("Hetal & Brady's Wedding")
  const [picks, setPicks] = useState<string[]>([])
  const [log, setLog] = useState<string[]>([])
  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 5))
  const vadli = useRef<VadliInstance>(null)

  return (
    <main className="page">
      <section className="stage" data-testid="stage">
        <Vadli
          ref={vadli}
          items={items}
          speed={0.6}
          header={{ title, subtitle: 'Saturday, September 19, 2026 · Asheville, North Carolina' }}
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
            The same <code>&lt;Vadli /&gt;</code> from <code>@hetalhouse/vadli-react</code>, inside an App Router page: a Server Component hands it data, a client component owns it.
          </p>
        </div>

        <div className="card">
          <h2>Server vs browser</h2>
          <div className="stat">
            <span>Page rendered (server)</span>
            <b data-testid="built-at">{builtAt.slice(0, 19).replace('T', ' ')} UTC</b>
          </div>
          <p>The server&rsquo;s HTML had only an empty box; the control started after hydration.</p>
        </div>

        <div className="card">
          <h2>Live option</h2>
          <label>
            Title
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} data-testid="title-input" />
          </label>
        </div>

        <div className="card">
          <h2>Through the ref</h2>
          <div className="row">
            <button type="button" onClick={() => items.slice(0, 3).forEach((i) => vadli.current?.select(i.id))} data-testid="pick3">
              Pick 3
            </button>
            <button type="button" onClick={() => vadli.current?.clearSelection()}>
              Clear picks
            </button>
            <button type="button" onClick={() => void vadli.current?.expand(items[0].id)} data-testid="open-first">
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
