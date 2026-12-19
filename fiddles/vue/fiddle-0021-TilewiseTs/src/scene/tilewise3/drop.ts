/**
 * Drop: the Tetris idea. The row you are typing in FALLS down a well, one row every `tickMs`, over premium squares that differ row by row. A word scores on
 * the row it is in when you press PLAY, so a good row is a prize you can play for early or miss by waiting. Pressing PLAY while rows remain also earns a drop
 * bonus. If the row lands before you play, it locks by itself (what is there is played; with fewer than five tiles the play is lost). Every play joins a
 * stack at the bottom, so the free space above shrinks and each play gives you less time. Rounds fall faster as you advance.
 */
import type { Game } from '../tilewise/game'

export const WELL_ROWS = 9
/** points per row still to fall when PLAY is pressed (Tetris pays for a hard drop the same way) */
export const DROP_PER_ROW = 4
export const MIN_TICK = 1200

export interface Drop {
  /** ms per row at this level (Infinity = the row does not fall: practice) */
  readonly tickMs: number
  readonly freeRows: number
  /** the row the typed word is in right now: 0 = the top of the well */
  readonly row: number
  /** how far through the current row's tick, 0..1 */
  readonly progress: number
  /** rows still to fall before it lands (0 = on the stack's top) */
  readonly remaining: number
  readonly falling: boolean
  /** advance the clock by dt ms; only counts while `active` (the Play page is showing, no pop-up, tab visible) */
  update(dtMs: number, active: boolean): void
  /** drop bonus for pressing PLAY now */
  bonus(): number
}

export const tickFor = (base: number, level: number) => (base > 0 ? Math.max(MIN_TICK, base * Math.pow(0.85, Math.max(0, level))) : Infinity)

export function createDrop(getGame: () => Game, baseTick: number, onTimeout: (row: number) => void): Drop {
  let elapsed = 0, seen: Game | null = null, count = -1
  const free = () => WELL_ROWS - getGame().guesses.length
  const tick = () => tickFor(baseTick, getGame().level)
  /** a new turn (a play was made, or a new puzzle): the row starts again at the top of what is left */
  const sync = () => { const g = getGame(); if (g !== seen || g.guesses.length !== count) { seen = g; count = g.guesses.length; elapsed = 0 } }
  const self: Drop = {
    get tickMs() { return tick() },
    get freeRows() { return free() },
    get row() { sync(); return Math.min(free() - 1, Math.floor(elapsed / tick())) },
    get progress() { sync(); const t = tick(); return Number.isFinite(t) ? (elapsed % t) / t : 0 },
    get remaining() { return free() - 1 - self.row },
    get falling() { return Number.isFinite(tick()) && !getGame().over },
    update(dt, active) {
      sync()
      const g = getGame(); if (!active || g.over || !Number.isFinite(tick())) return
      elapsed += Math.min(dt, 100)                                          // a throttled background tab must not jump the row
      if (elapsed >= free() * tick()) { const row = free() - 1; onTimeout(row); elapsed = 0 }     // play FIRST (while `row` still reads as the landing row), then start the next turn's clock
    },
    bonus() { return self.falling ? Math.max(0, self.remaining) * DROP_PER_ROW : 0 },       // practice mode (nothing falls) pays no drop bonus
  }
  return self
}
