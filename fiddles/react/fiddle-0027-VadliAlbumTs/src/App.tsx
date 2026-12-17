import { useMemo, useRef, useState } from 'react'
import { sampleItems } from '@hetalhouse/vadli'
import { Vadli, type VadliInstance, type VadliItem } from '@hetalhouse/vadli-react'
import '@hetalhouse/vadli/style'
import './App.css'

type View = 'cloud' | 'sheet'

export default function App() {
  // Options that must NOT change on every render: `items` is compared by reference, so memoize it.
  const [count, setCount] = useState(40)
  const items = useMemo(() => sampleItems(count), [count])

  // Live options: change them and the running control follows, with no restart.
  const [title, setTitle] = useState("Hetal & Brady's Wedding")
  const [view, setView] = useState<View>('cloud')
  const [showFooter, setShowFooter] = useState(true)

  // What the control reports back through its event callbacks.
  const [created, setCreated] = useState(0)
  const [picks, setPicks] = useState<string[]>([])
  const [log, setLog] = useState<string[]>([])
  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 5))

  // A ref gives the running control, for the things you want to *do* rather than describe.
  const vadli = useRef<VadliInstance>(null)

  return (
    <main className="page">
      <section className="stage" data-testid="stage">
        <Vadli
          ref={vadli}
          items={items}
          speed={0.6}
          header={{ title, subtitle: 'Saturday, September 19, 2026 · Asheville, North Carolina' }}
          footer={showFooter ? { links: [{ label: 'Vadli on GitHub', href: 'https://github.com/hetalhouse/vadli' }] } : null}
          view={view}
          onReady={(all) => {
            setCreated((n) => n + 1)
            say(`ready: ${all.length} photos`)
          }}
          onExpand={(item: VadliItem) => say(`opened ${item.name}`)}
          onCollapse={() => say('closed')}
          onSelectionChange={setPicks}
        />
      </section>

      <aside className="panel">
        <div>
          <h1>Vadli in React</h1>
          <p>
            <code>&lt;Vadli /&gt;</code> from <code>@hetalhouse/vadli-react</code>. Change a live option below and the control updates in place; change the photos and it starts over.
          </p>
        </div>

        <div className="card">
          <h2>Live options (no restart)</h2>
          <label>
            Title
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} data-testid="title-input" />
          </label>
          <div className="row" role="group" aria-label="View">
            <button type="button" aria-pressed={view === 'cloud'} onClick={() => setView('cloud')}>
              Cloud
            </button>
            <button type="button" aria-pressed={view === 'sheet'} onClick={() => setView('sheet')}>
              Contact sheet
            </button>
          </div>
          <label className="check">
            <input type="checkbox" checked={showFooter} onChange={(e) => setShowFooter(e.target.checked)} />
            Footer links
          </label>
        </div>

        <div className="card">
          <h2>Structural option (starts over)</h2>
          <label>
            Photos
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} data-testid="count-select">
              <option value={20}>20</option>
              <option value={40}>40</option>
              <option value={80}>80</option>
            </select>
          </label>
          <div className="stat">
            <span>Control created</span>
            <b data-testid="created">{created}×</b>
          </div>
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
        <p className="hint">Tip: pick a few photos, then use the heart in the header to see only your picks.</p>
      </aside>
    </main>
  )
}
