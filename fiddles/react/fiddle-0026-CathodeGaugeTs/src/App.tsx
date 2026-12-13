import { useState } from 'react'
import CathodeGauge, { type GaugeTheme } from './CathodeGauge'
import { feed, useFeed } from './useFeed'
import { useMedia } from './useMedia'
import type { Book } from './feed'
import './App.css'

const THEMES: { id: GaugeTheme; label: string }[] = [
  { id: 'phosphor', label: 'Phosphor' },
  { id: 'amber', label: 'Amber' },
  { id: 'paper', label: 'Paper' }
]

const signedPct = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`
const tone = (v: number): 'up' | 'down' | 'neutral' => (v > 0 ? 'up' : v < 0 ? 'down' : 'neutral')

/** A book's positions → Cathode's "chips": one per symbol, edge-coloured by side, P&L trailing. */
const chips = (book: Book) =>
  book.positions.map((p) => ({
    label: p.symbol,
    side: (p.side > 0 ? 'right' : 'left') as 'left' | 'right',
    value: signedPct(p.pnl),
    tone: tone(p.pnl)
  }))

export default function App() {
  const snap = useFeed() // external store → re-render on every tick
  const [theme, setTheme] = useState<GaugeTheme>('phosphor')
  // chips wrap to more rows on a phone, so the hero canvas needs more height there
  const narrow = useMedia('(max-width: 640px)')

  const marginTone = snap.margin >= 90 ? 'down' : snap.margin >= 70 ? 'warn' : 'up'
  const caption =
    snap.margin >= 90
      ? 'MARGIN CALL RISK — cut gross exposure'
      : snap.net < -25
        ? 'Book is leaning short. Watch for squeezes.'
        : snap.net > 25
          ? 'Book is leaning long. Watch the downside.'
          : 'Balanced. Nothing to do.'

  return (
    <main className="app" data-theme={theme}>
      <header className="top">
        <div>
          <h1>Cathode Gauge</h1>
          <p className="lede">
            React around <code>drawGauge</code> from <code>@hetalhouse/cathode/core</code>: a live, simulated long/short
            book. Needles glide with <code>requestAnimationFrame</code>; the feed is an external store read with{' '}
            <code>useSyncExternalStore</code>.
          </p>
        </div>
        <span className="tick" data-testid="tick" title="feed ticks">
          tick {snap.tick}
          {snap.paused && ' · paused'}
        </span>
      </header>

      <section className="controls" aria-label="controls">
        <div className="seg" role="group" aria-label="theme">
          {THEMES.map((t) => (
            <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <button className="pill" onClick={() => feed.setPaused(!snap.paused)} aria-pressed={snap.paused}>
          {snap.paused ? '▶ Resume' : '⏸ Pause'}
        </button>
        <label className="vol">
          volatility
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={snap.volatility}
            onChange={(e) => feed.setVolatility(Number(e.target.value))}
          />
        </label>
        <div className="shocks" role="group" aria-label="shock the book">
          <span>shock</span>
          {[-80, 0, 80].map((v) => (
            <button key={v} className="pill" onClick={() => feed.shock(v)}>
              {v > 0 ? `+${v}` : v}
            </button>
          ))}
        </div>
      </section>

      <section className="hero panel">
        <CathodeGauge
          testId="gauge-hero"
          label="Net book tilt"
          value={snap.net}
          theme={theme}
          height={narrow ? 262 : 232}
          sub={`${snap.books.length} books · gross ${snap.margin}% margin`}
          marks={[
            { value: -50, label: 'HEDGE', color: 'left' },
            { value: 50, label: 'HEDGE', color: 'right' }
          ]}
          meter={{
            value: snap.margin,
            min: 0,
            max: 100,
            label: 'Margin used',
            hint: 'keep under 70',
            valueText: `${snap.margin}%`,
            tone: marginTone,
            thresholds: [
              { value: 70, label: 'WARN', color: '#ffd890' },
              { value: 90, label: 'CALL', color: 'left' }
            ]
          }}
          caption={caption}
          items={snap.books.flatMap((b) => chips(b).slice(0, 2))}
        />
      </section>

      <section className="minis" aria-label="books">
        {snap.books.map((b) => (
          <article key={b.id} className="panel">
            <h2>{b.name}</h2>
            <CathodeGauge
              testId={`gauge-${b.id}`}
              label={`${b.name} tilt`}
              value={b.tilt}
              theme={theme}
              height={150}
              leftLabel="SHORT"
              rightLabel="LONG"
              items={chips(b)}
            />
          </article>
        ))}
      </section>

      <footer>
        <p>
          Everything on the canvas is drawn by Cathode; everything around it is React. See{' '}
          <a href="https://www.npmjs.com/package/@hetalhouse/cathode">@hetalhouse/cathode</a> for the Vue + three.js
          CRT version of the same gauge.
        </p>
      </footer>
    </main>
  )
}
