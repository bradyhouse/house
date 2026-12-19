/**
 * The framework-free engine every Tilewise fiddle shares: the game session + the Drop clock + news stories, wired together, with ONE way to hear about changes
 * (`subscribe` + a `version` number that goes up on every change). Each framework only has to re-render when `version` changes and call the methods below.
 */
import { createSession } from './session'
import type { Session } from './session'
import { createDrop, DROP_PER_ROW, WELL_ROWS } from './drop'
import type { Drop } from './drop'
import { fetchStories } from './stories'
import { rngFrom, curWord, letterStatus } from './game'
import type { Premium, Res } from './game'
import { maskHeadline } from './news'

export { WELL_ROWS, DROP_PER_ROW }

export interface Engine {
  readonly session: Session
  readonly drop: Drop
  /** goes up on every change (a tile, a play, the row falling, the news arriving) */
  readonly version: number
  /** a puzzle has just started: its story is showing and the row is NOT falling until begin() */
  readonly briefing: boolean
  subscribe(fn: () => void): () => void
  /** the PLAY button on the story card: the row starts to fall */
  begin(): void
  /** start / stop the clock (call from the framework's mount / unmount) */
  start(): void
  stop(): void
}

export function createEngine(q: URLSearchParams = new URLSearchParams(typeof location === 'undefined' ? '' : location.search)): Engine {
  const TICK = Number(q.get('tick') ?? 3000)                       // ms per row; ?tick=0 = practice (the row never falls)
  const subs = new Set<() => void>()
  let version = 0, briefing = true, lastSerial = 0, timer: ReturnType<typeof setInterval> | undefined, last = 0
  const bump = () => { version++; subs.forEach((f) => f()) }

  const session = createSession(q, onChange, () => {}, () => {}, {
    rows: WELL_ROWS,
    stories: { load: (f) => fetchStories({ doFetch: f }), rng: q.has('seed') ? rngFrom('stories|' + q.get('seed')) : Math.random },
    playRow: () => drop.row,                                       // a word scores on the row it is in
    afterPlay: (gu, row) => {
      if (gu.pts === 0 || !(TICK > 0)) return null                 // probes and practice mode earn no drop bonus
      const free = WELL_ROWS - (session.game.guesses.length - 1), left = Math.max(0, free - 1 - row)
      return left ? { bonus: left * DROP_PER_ROW, text: `DROP  ${left} row${left > 1 ? 's' : ''} to spare  +${left * DROP_PER_ROW}` } : null
    },
  })
  const drop = createDrop(() => session.game, TICK, (row) => session.timeout(row))
  function onChange() {
    if (session.serial !== lastSerial) { lastSerial = session.serial; briefing = true }     // every new round opens on its story
    bump()
  }
  const active = () => !briefing && !session.game.over && (typeof document === 'undefined' || !document.hidden)
  return {
    session, drop,
    get version() { return version }, get briefing() { return briefing },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn) } },
    begin() { briefing = false; bump() },
    start() {
      if (timer) return
      last = performance.now()
      timer = setInterval(() => { const now = performance.now(); drop.update(now - last, active()); last = now; if (drop.falling && active()) bump() }, 100)
    },
    stop() { if (timer) clearInterval(timer); timer = undefined },
  }
}

// ── the view-model: plain data a template can loop over, so no framework has to know the rules ─────────────────────────────────────
export type CellState = 'empty' | 'typed' | Res
export interface Cell { ch: string; state: CellState; premium: Premium }
export interface WellRow { kind: 'free' | 'falling' | 'stack'; cells: Cell[]; pts?: number }

export function wellRows(e: Engine): WellRow[] {
  const g = e.session.game, free = e.drop.freeRows, cur = curWord(g)
  const rows: WellRow[] = []
  for (let r = 0; r < WELL_ROWS; r++) {
    if (r < free) {
      const falling = r === e.drop.row && !g.over
      rows.push({ kind: falling ? 'falling' : 'free', cells: [0, 1, 2, 3, 4].map((i) => ({ ch: falling ? (cur[i] ?? '') : '', state: falling && cur[i] ? 'typed' : 'empty', premium: g.pm[r][i] })) })
    } else {
      const gu = g.guesses[WELL_ROWS - 1 - r]                      // the oldest play is at the bottom
      rows.push({ kind: 'stack', pts: gu?.pts, cells: [0, 1, 2, 3, 4].map((i) => ({ ch: gu && gu.word[i] !== '·' ? gu.word[i] : '', state: gu ? gu.res[i] : 'empty', premium: null })) })
    }
  }
  return rows
}

export interface RackTile { id: number; ch: string; used: boolean; status: Res | null }
export function rackTiles(e: Engine): RackTile[] {
  const g = e.session.game, st = letterStatus(g)
  return g.rack.map((t) => ({ id: t.id, ch: t.ch, used: g.cur.includes(t.id), status: st[t.ch] ?? null }))
}

export interface StoryView { sentence: string; source: string; date: string; status: string }
/** the news sentence the word came from, with the word blanked */
export function storyView(e: Engine): StoryView {
  const s = e.session, info = s.storyInfo
  return info
    ? { sentence: maskHeadline(info.sentence, info.word), source: info.story.source, date: info.story.date, status: s.newsStatus }
    : { sentence: s.game.clue ?? '', source: '', date: '', status: s.newsStatus }
}

export const totalScore = (e: Engine) => e.session.banked + e.session.game.score

/** keyboard: letters type, Enter plays, Backspace undoes. Returns true when it handled the key. */
export function handleKey(e: Engine, ev: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): boolean {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || e.briefing) return false
  if (/^[a-zA-Z]$/.test(ev.key)) { e.session.letter(ev.key.toLowerCase()); return true }
  if (ev.key === 'Enter') { e.session.submit(); return true }
  if (ev.key === 'Backspace') { e.session.undo(); return true }
  return false
}
