'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createEngine, handleKey, rackTiles, storyView, totalScore, wellRows } from './tilewise/engine'
import type { Engine } from './tilewise/engine'
import './tilewise/tilewise.css'

/**
 * Client component: the game lives in the browser. The engine is created in an effect (never during the static prerender), otherwise `next build` would
 * start the news fetch on the server. The server renders an empty shell; the browser fills it in.
 */
export default function Game() {
  const [engine, setEngine] = useState<Engine | null>(null)
  useEffect(() => {
    const e = createEngine()
    setEngine(e)
    e.start()
    const onKey = (ev: KeyboardEvent) => { if (handleKey(e, ev)) ev.preventDefault() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); e.stop() }
  }, [])
  return engine ? <Board e={engine} /> : <main className="tw"><h1>TILEWISE</h1></main>
}

function Board({ e }: { e: Engine }) {
  useSyncExternalStore(e.subscribe, () => e.version, () => 0)
  const { game, round, entries } = e.session
  const s = storyView(e)
  return (
    <main className="tw">
      <div className="tw-top">
        <h1>TILEWISE</h1>
        <div className="tw-stats">round {round} · {game.maxPlays - game.guesses.length} plays left<br /><b>{totalScore(e)}</b> pts</div>
      </div>

      <section className="tw-story" aria-label="the story the word came from">
        <small>{s.source ? `${s.source} · ${s.date}` : 'Your clue'}{s.status ? ` · ${s.status}` : ''}</small>
        <p>{s.sentence}</p>
        {e.briefing && <button className="tw-go" onClick={() => e.begin()}>PLAY</button>}
      </section>

      <div className="tw-well" role="grid" aria-label="the well">
        {wellRows(e).map((r, i) => (
          <div key={i} className={`tw-row ${r.kind}`} role="row">
            {r.cells.map((c, j) => <div key={j} className={`tw-cell ${c.state}`} data-p={c.premium ?? undefined} role="gridcell">{c.ch}</div>)}
            <span className="tw-pts">{r.pts !== undefined ? `+${r.pts}` : ''}</span>
          </div>
        ))}
      </div>
      {e.drop.falling && !e.briefing && <div className="tw-bar"><i style={{ width: `${e.drop.progress * 100}%` }} /></div>}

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
