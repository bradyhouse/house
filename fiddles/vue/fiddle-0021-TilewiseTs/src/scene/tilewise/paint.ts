/** Shared canvas drawing for Tilewise panels: the palette, the wooden tile, the rounded rect. */
/** Synthwave to match the backdrop (indigo-black ground, hot-pink and violet grids): violet panels, ivory tiles, mint / amber / plum for the Wordle results. */
export const C = {
  bg: '#120826', empty: '#1e1042', text: '#f2e9ff', dim: '#9d8fc8', good: '#9ff5c7', bad: '#ff8fb0',
  wood: '#f1dcb0', woodEdge: '#c29a5b', ink: '#2b1b3a',
  hit: '#27c9a0', hitEdge: '#169378', near: '#f5b83d', nearEdge: '#b8821f', miss: '#3b2f63', missEdge: '#2a2147',
  DL: '#15667f', TL: '#3b3bb8', DW: '#a3226b',
}
export const FONT = `'Bricolage Grotesque', system-ui, sans-serif`

export type TileKind = 'wood' | 'hit' | 'near' | 'miss'
const FILL: Record<TileKind, [string, string, string]> = {
  wood: [C.wood, C.woodEdge, C.ink], hit: [C.hit, C.hitEdge, '#fff'], near: [C.near, C.nearEdge, '#2a1d05'], miss: [C.miss, C.missEdge, '#c9bfe6'],
}

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r)
}

/** a Scrabble-style tile: face colour, a darker bottom edge, the letter and its point value; scaleY squashes it about its centre (the flip) */
export function drawTile(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ch: string, val: number, kind: TileKind, opts: { alpha?: number; scaleY?: number; glow?: boolean } = {}) {
  const [face, edge, ink] = FILL[kind]
  ctx.save()
  ctx.globalAlpha = opts.alpha ?? 1
  const sy = opts.scaleY ?? 1
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(1, Math.max(0.001, sy)); ctx.translate(-(x + w / 2), -(y + h / 2))
  if (opts.glow) { ctx.shadowColor = face; ctx.shadowBlur = 10 }
  ctx.fillStyle = edge; rrect(ctx, x, y + 3, w, h - 3, 6); ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = face; rrect(ctx, x, y, w, h - 4, 6); ctx.fill()
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `800 ${Math.round(h * 0.5)}px ${FONT}`
  ctx.fillText(ch.toUpperCase(), x + w / 2, y + (h - 4) / 2 + 1)
  ctx.font = `700 ${Math.max(8, Math.round(h * 0.2))}px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'
  ctx.fillText(String(val), x + w - 5, y + h - 9)
  ctx.restore()
}

export function clearTo(canvas: HTMLCanvasElement, dpr: number): { ctx: CanvasRenderingContext2D; W: number; H: number } | null {
  const ctx = canvas.getContext('2d'); if (!ctx) return null
  const W = canvas.width / dpr, H = canvas.height / dpr
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H)
  return { ctx, W, H }
}
