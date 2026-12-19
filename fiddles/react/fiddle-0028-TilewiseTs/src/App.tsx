import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { createEngine, handleKey, rackTiles, storyView, totalScore, wellRows } from './tilewise/engine'
import type { Engine } from './tilewise/engine'
import './tilewise/tilewise.css'

/** Re-render whenever the engine's `version` changes (a tile, a play, the row falling, the news arriving). The engine itself is plain TypeScript. */
function useEngine(): Engine {
  const engine = useMemo(() => createEngine(), [])
  useSyncExternalStore(engine.subscribe, () => engine.version)
  useEffect(() => {
    engine.start()
    const onKey = (ev: KeyboardEvent) => { if (handleKey(engine, ev)) ev.preventDefault() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); engine.stop() }       // cleanup: no timer or listener outlives the component
  }, [engine])
  return engine
}

function Story({ e }: { e: Engine }) {
  const s = storyView(e)
  return (
    <section className="tw-story" aria-label="the story the word came from">
      <small>{s.source ? `${s.source} · ${s.date}` : 'Your clue'}{s.status ? ` · ${s.status}` : ''}</small>
      <p>{s.sentence}</p>
      {e.briefing && <button className="tw-go" onClick={() => e.begin()}>PLAY</button>}
    </section>
  )
}

function Well({ e }: { e: Engine }) {
  const rows = wellRows(e)
  return (
    <>
      <div className="tw-well" role="grid" aria-label="the well">
        {rows.map((r, i) => (
          <div key={i} className={`tw-row ${r.kind}`} role="row">
            {r.cells.map((c, j) => <div key={j} className={`tw-cell ${c.state}`} data-p={c.premium ?? undefined} role="gridcell">{c.ch}</div>)}
            <span className="tw-pts">{r.pts !== undefined ? `+${r.pts}` : ''}</span>
          </div>
        ))}
      </div>
      {e.drop.falling && !e.briefing && <div className="tw-bar"><i style={{ width: `${e.drop.progress * 100}%` }} /></div>}
    </>
  )
}

export default function App() {
  const e = useEngine()
  const { game, round, entries } = e.session
  return (
    <main className="tw">
      <div className="tw-top">
        <h1>TILEWISE</h1>
        <div className="tw-stats">round {round} · {game.maxPlays - game.guesses.length} plays left<br /><b>{totalScore(e)}</b> pts</div>
      </div>
      <Story e={e} />
      <Well e={e} />
      <p className={`tw-msg ${game.tone}`} aria-live="polite">{game.message}</p>
      {game.over && (
        <div className="tw-end"><p>{game.won ? 'Solved!' : `It was ${game.secret.toUpperCase()}.`}</p><button className="tw-go" onClick={() => e.session.submit()}>Play again</button></div>
      )}
      <div className="tw-rack">
        {rackTiles(e).map((t) => (
          <button key={t.id} className={`tw-tile ${t.status ?? ''}`} disabled={t.used || e.briefing || game.over} onClick={() => e.session.act({ type: 'tile', id: t.id })}>{t.ch}</button>
        ))}
      </div>
      <div className="tw-btns">
        {(['play', 'undo', 'clear', 'shuffle', 'hint'] as const).map((n) => (
          <button key={n} className={`tw-btn ${n}`} disabled={e.briefing} onClick={() => e.session.act({ type: 'btn', name: n })}>{n.toUpperCase()}</button>
        ))}
      </div>
      <ul className="tw-log">{entries.slice(-6).map((l, i) => <li key={i}>{l.text}</li>)}</ul>
    </main>
  )
}
