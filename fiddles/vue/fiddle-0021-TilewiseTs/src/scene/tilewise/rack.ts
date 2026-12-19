/** The Tilewise rack + buttons: wooden tiles you tap, and PLAY / UNDO / CLEAR / SHUFFLE — one canvas surface whose pointer() does its own hit-testing. */
import { CathodeSurface } from '@hetalhouse/cathode/stage'
import { surfaceContent } from '@hetalhouse/cathode/stage'
import type { PanelContent } from '@hetalhouse/cathode/stage'
import { PTS, letterStatus } from './game'
import type { Game } from './game'
import { C, FONT, clearTo, drawTile, rrect } from './paint'
import type { TileKind } from './paint'

const P = 16, GAP = 8, BTN_H = 36
export const RACK_W = 344
export type RackAction = { type: 'tile'; id: number } | { type: 'btn'; name: 'play' | 'undo' | 'clear' | 'shuffle' | 'hint' }
interface Rect { x: number; y: number; w: number; h: number }

function layout(g: Game) {
  const n = g.rack.length, cols = Math.ceil(n / 2)
  const s = Math.min(56, Math.floor((RACK_W - 2 * P - (cols - 1) * GAP) / cols))
  const tiles = g.rack.map((t, i): Rect & { id: number } => ({ id: t.id, x: P + (i % cols) * (s + GAP), y: P + Math.floor(i / cols) * (s + GAP), w: s, h: s }))
  const by = P + 2 * s + GAP + 14
  const BG = 6, bw = (RACK_W - 2 * P - 4 * BG) / 5
  const names = ['play', 'undo', 'clear', 'shuffle', 'hint'] as const
  const btns = names.map((name, i): Rect & { name: typeof names[number] } => ({ name, x: P + i * (bw + BG), y: by, w: bw, h: BTN_H }))
  return { tiles, btns, height: by + BTN_H + P }
}
export const rackHeight = (g: Game) => layout(g).height

/** Paint the rack tiles and the PLAY / UNDO / CLEAR / SHUFFLE / HINT buttons at (0,0) of `ctx` (RACK_W wide); `hover` is the key of the hovered tile ('t<id>') or button. */
export function drawRack(ctx: CanvasRenderingContext2D, g: Game, hover: string | null) {
  const L = layout(g), st = letterStatus(g)
      for (const r of L.tiles) {
        const ch = g.rack.find((t) => t.id === r.id)!.ch
        const kind: TileKind = st[ch] ?? 'wood'
        const used = g.cur.includes(r.id)
        drawTile(ctx, r.x, r.y - (hover === `t${r.id}` ? 3 : 0), r.w, r.h, ch, PTS[ch], kind, { alpha: used ? 0.22 : 1 })
      }
      const label = { play: g.over ? 'NEW' : g.pending ? 'ANYWAY' : 'PLAY', undo: 'UNDO', clear: 'CLEAR', shuffle: 'SHUFFLE', hint: 'HINT' }
      for (const b of L.btns) {
        const enabled = b.name === 'play' ? g.over || g.cur.length === 5 : b.name === 'shuffle' ? !g.over : b.name === 'hint' ? !g.over && g.hints < g.maxHints : !g.over && g.cur.length > 0
        const primary = b.name === 'play'
        ctx.globalAlpha = enabled ? 1 : 0.35
        ctx.fillStyle = primary ? C.wood : hover === b.name && enabled ? '#4a2d8c' : '#2e1a63'
        rrect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill()
        ctx.fillStyle = primary ? C.ink : C.text; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText(label[b.name], b.x + b.w / 2, b.y + b.h / 2 + 1)
        ctx.globalAlpha = 1
      }
}

/** what is at (x, y) in rack space: a tile you can still use, a button, or nothing */
export function hitRack(g: Game, x: number, y: number): RackAction | null {
  const L = layout(g)
  for (const t of L.tiles) if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h && !g.cur.includes(t.id) && !g.over) return { type: 'tile', id: t.id }
  for (const b of L.btns) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return { type: 'btn', name: b.name }
  return null
}
export const rackKey = (a: RackAction | null) => (a ? (a.type === 'tile' ? `t${a.id}` : a.name) : null)

export function rackContent(getGame: () => Game, onAction: (a: RackAction) => void): PanelContent & { redraw(): void } {
  let invalidate = () => {}, hover: string | null = null
  const key = (a: RackAction | null) => (a ? (a.type === 'tile' ? `t${a.id}` : a.name) : null)

  const hit = (x: number, y: number) => hitRack(getGame(), x, y)

  const surface = new CathodeSurface({
    mode: 'world',
    paint: (canvas, { dpr }) => {
      const k = clearTo(canvas, dpr); if (!k) return
      drawRack(k.ctx, getGame(), hover)
    },
  })

  const content = surfaceContent(surface, RACK_W, rackHeight(getGame()), {
    attach: (fn) => { invalidate = fn },
    dispose: () => { invalidate = () => {}; surface.dispose() },
  }) as PanelContent & { redraw(): void }
  content.pointer = (e) => {
    if (e.kind === 'leave') { if (hover) { hover = null; invalidate() } return null }
    if (e.x < 0) return null
    const a = hit(e.x, e.y)
    if (e.kind === 'move') { if (key(a) !== hover) { hover = key(a); invalidate() } return a ? 'pointer' : null }
    if (e.kind === 'click' && a) { onAction(a); return 'pointer' }
    return null
  }
  content.redraw = () => { content.height = rackHeight(getGame()); invalidate() }
  return content
}
