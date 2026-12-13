// A tiny simulated market feed, kept OUTSIDE React.
//
// React doesn't own this data — a timer does. `useSyncExternalStore` (see useFeed.ts) is the
// hook for exactly that: subscribe to a store that changes on its own, re-render on each new
// immutable snapshot. The seeded random walk makes the demo reproducible (?seed=7 to change it).

export type BookId = 'crypto' | 'equities' | 'futures'

export interface Position {
  symbol: string
  /** +1 long, −1 short */
  side: 1 | -1
  /** unrealised P&L, % */
  pnl: number
}

export interface Book {
  id: BookId
  name: string
  /** net tilt, −100 (all short) … +100 (all long) */
  tilt: number
  positions: Position[]
}

export interface Snapshot {
  tick: number
  paused: boolean
  /** 0 … 1 — how violent the random walk is */
  volatility: number
  books: Book[]
  /** exposure-weighted average tilt of all books */
  net: number
  /** margin used, % (0 … 100) */
  margin: number
}

const SYMBOLS: Record<BookId, string[]> = {
  crypto: ['BTC', 'ETH', 'SOL', 'AVAX', 'LINK'],
  equities: ['NVDA', 'AAPL', 'TSLA', 'AMD', 'MSFT'],
  futures: ['ES', 'NQ', 'CL', 'GC', 'ZN']
}
const NAMES: Record<BookId, string> = { crypto: 'Crypto', equities: 'Equities', futures: 'Futures' }

/** mulberry32 — a small seeded PRNG, so a given ?seed= always tells the same story. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const round1 = (v: number) => Math.round(v * 10) / 10

export class Feed {
  private listeners = new Set<() => void>()
  private timer: ReturnType<typeof setInterval> | undefined
  private rand: () => number
  private snap: Snapshot

  constructor(seed = 26) {
    this.rand = rng(seed)
    const books = (Object.keys(SYMBOLS) as BookId[]).map((id) => this.makeBook(id))
    this.snap = this.derive({ tick: 0, paused: false, volatility: 0.5, books, net: 0, margin: 0 })
  }

  // ── the store contract: subscribe + getSnapshot (both stable references) ──────────────
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    if (this.listeners.size === 1) this.start() // first subscriber starts the clock…
    return () => {
      this.listeners.delete(fn)
      if (this.listeners.size === 0) this.stop() // …last one out stops it (no leaks)
    }
  }
  getSnapshot = () => this.snap

  // ── controls ───────────────────────────────────────────────────────────────────────────
  setPaused(paused: boolean) {
    this.publish({ ...this.snap, paused })
  }
  setVolatility(volatility: number) {
    this.publish({ ...this.snap, volatility })
  }
  /** Slam every book to one tilt — a "shock" — and let the needles glide there. */
  shock(tilt: number) {
    const books = this.snap.books.map((b) => ({ ...b, tilt, positions: this.reposition(b, tilt) }))
    this.publish(this.derive({ ...this.snap, books }))
  }

  // ── internals ──────────────────────────────────────────────────────────────────────────
  private start() {
    this.timer = setInterval(() => this.step(), 1100)
  }
  private stop() {
    clearInterval(this.timer)
    this.timer = undefined
  }
  private publish(next: Snapshot) {
    this.snap = next // a NEW object every time — that is what tells React something changed
    this.listeners.forEach((fn) => fn())
  }
  private step() {
    if (this.snap.paused) return
    const vol = this.snap.volatility
    const books = this.snap.books.map((b) => {
      // mean-reverting walk: a pull back toward 0 plus noise scaled by the volatility slider
      const noise = (this.rand() - 0.5) * 2 * (6 + vol * 34)
      const tilt = round1(clamp(b.tilt * 0.94 + noise, -100, 100))
      return { ...b, tilt, positions: this.reposition(b, tilt) }
    })
    this.publish(this.derive({ ...this.snap, tick: this.snap.tick + 1, books }))
  }
  private makeBook(id: BookId): Book {
    const tilt = round1((this.rand() - 0.5) * 120)
    const book: Book = { id, name: NAMES[id], tilt, positions: [] }
    return { ...book, positions: this.reposition(book, tilt, true) }
  }
  /** Positions follow the tilt: more long names when long, more short when short. P&L drifts. */
  private reposition(b: Book, tilt: number, fresh = false): Position[] {
    const syms = SYMBOLS[b.id]
    return syms.slice(0, 4).map((symbol, i) => {
      const prev = b.positions[i]
      const bias = tilt / 100
      const side: 1 | -1 = this.rand() < 0.5 + bias * 0.4 ? 1 : -1
      const pnl = fresh || !prev ? (this.rand() - 0.45) * 6 : prev.pnl + (this.rand() - 0.48) * 1.2
      return { symbol, side: i === 0 && Math.abs(tilt) > 25 ? (tilt > 0 ? 1 : -1) : side, pnl: round1(pnl) }
    })
  }
  private derive(s: Snapshot): Snapshot {
    const net = round1(s.books.reduce((acc, b) => acc + b.tilt, 0) / s.books.length)
    // margin grows with how one-sided the book is AND with how wild the market is
    const gross = s.books.reduce((acc, b) => acc + Math.abs(b.tilt), 0) / s.books.length
    const margin = Math.round(clamp(28 + gross * 0.5 + s.volatility * 22, 0, 100))
    return { ...s, net, margin }
  }
}
