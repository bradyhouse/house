/** The falling well (Play page, top half): 9 rows x 5 columns. Free rows above show their premium squares; the typed row falls through them; played words stack at the bottom. */
import { PTS, scoreWord, tileById, VALID, curWord } from '../tilewise/game'
import type { Game } from '../tilewise/game'
import { C, FONT, drawTile, rrect } from '../tilewise/paint'
import { DROP_PER_ROW, WELL_ROWS } from './drop'
import type { Drop } from './drop'

export const WELL_W = 344
const P = 16, CW = 56, CH = 40, GX = 8, GY = 5
const rowY = (r: number) => P + r * (CH + GY)
const colX = (i: number) => P + i * (CW + GX)
export const WELL_H = P + WELL_ROWS * CH + (WELL_ROWS - 1) * GY + 92      // the wells' rows, then the status lines
const FLIP_STAGGER = 90, FLIP_MS = 360, SHAKE_MS = 450

export const wellAnimating = (g: Game, d: Drop, now: number) => d.falling || g.guesses.some((x) => now - x.at < 4 * FLIP_STAGGER + FLIP_MS + 40) || now - g.rejectedAt < SHAKE_MS + 40

export function drawWell(ctx: CanvasRenderingContext2D, g: Game, d: Drop, now: number, glow: boolean) {
  const free = d.freeRows, fr = d.row
  // ── the free zone: premium squares, the falling row on top of them ──
  for (let r = 0; r < free; r++) {
    const y = rowY(r), live = r === fr && !g.over
    for (let i = 0; i < 5; i++) {
      const pm = g.pm[r][i], x = colX(i)
      ctx.globalAlpha = live ? 1 : 0.5
      ctx.fillStyle = pm ? C[pm] : C.empty; rrect(ctx, x, y, CW, CH, 6); ctx.fill()
      if (pm) { ctx.fillStyle = '#fff'; ctx.font = `700 9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(pm, x + CW / 2, y + CH - 6) }
      ctx.globalAlpha = 1
    }
    // the row numbers, so "stay in row 4" means something
    ctx.fillStyle = live ? C.text : C.dim; ctx.globalAlpha = live ? 1 : 0.5; ctx.font = `700 9px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillText(String(r + 1), 3, y + CH / 2); ctx.globalAlpha = 1
  }
  // the landing row: where it will lock if you wait (like Tetris' ghost piece)
  if (!g.over) { ctx.strokeStyle = 'rgba(255,92,203,0.45)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; rrect(ctx, P - 4, rowY(free - 1) - 3, 5 * CW + 4 * GX + 8, CH + 6, 8); ctx.stroke(); ctx.setLineDash([]) }
  // ── the stack: played words, newest on top ──
  g.guesses.forEach((gu, k) => {
    const r = WELL_ROWS - 1 - k, y = rowY(r), empty = gu.word === '·····'
    for (let i = 0; i < 5; i++) {
      const x = colX(i)
      if (empty) { ctx.fillStyle = '#0c0620'; rrect(ctx, x, y, CW, CH, 6); ctx.fill(); ctx.fillStyle = C.dim; ctx.globalAlpha = 0.5; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×', x + CW / 2, y + CH / 2); ctx.globalAlpha = 1; continue }
      const ch = gu.word[i], t = (now - gu.at - i * FLIP_STAGGER) / FLIP_MS
      ctx.fillStyle = C.empty; rrect(ctx, x, y, CW, CH, 6); ctx.fill()
      if (t < 0) drawTile(ctx, x, y, CW, CH, ch, PTS[ch], 'wood')
      else if (t < 1) drawTile(ctx, x, y, CW, CH, ch, PTS[ch], t < 0.5 ? 'wood' : gu.res[i], { scaleY: Math.abs(Math.cos(Math.PI * t)) })
      else drawTile(ctx, x, y, CW, CH, ch, PTS[ch], gu.res[i], { glow: glow && gu.res[i] === 'hit' })
    }
    ctx.fillStyle = C.dim; ctx.font = `700 9px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`+${gu.pts}`, 2, y + CH / 2)
  })
  // ── the falling row: the typed tiles, a glow, and the clock to the next drop ──
  if (!g.over) {
    const y = rowY(fr), shakeT = (now - g.rejectedAt) / SHAKE_MS
    ctx.save(); if (shakeT >= 0 && shakeT < 1) ctx.translate(Math.sin(shakeT * 46) * 6 * (1 - shakeT), 0)
    for (let i = 0; i < 5; i++) if (g.cur[i] !== undefined) { const ch = tileById(g, g.cur[i]).ch; drawTile(ctx, colX(i), y, CW, CH, ch, PTS[ch], 'wood') }
    for (const i of g.reveals) if (g.cur[i] === undefined) {                                    // hint letters, as ghosts
      ctx.strokeStyle = C.good; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); rrect(ctx, colX(i) + 1, y + 1, CW - 2, CH - 2, 6); ctx.stroke(); ctx.setLineDash([])
      ctx.fillStyle = C.good; ctx.globalAlpha = 0.55; ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(g.secret[i].toUpperCase(), colX(i) + CW / 2, y + CH / 2 + 1); ctx.globalAlpha = 1
    }
    ctx.strokeStyle = g.pending ? C.bad : '#ff5ccb'; ctx.lineWidth = 2.5; ctx.shadowColor = '#ff5ccb'; ctx.shadowBlur = glow ? 10 : 0
    rrect(ctx, P - 4, y - 3, 5 * CW + 4 * GX + 8, CH + 6, 8); ctx.stroke(); ctx.shadowBlur = 0
    if (d.falling) { ctx.fillStyle = 'rgba(255,92,203,0.85)'; ctx.fillRect(P - 4, y + CH + 3, (5 * CW + 4 * GX + 8) * d.progress, 2.5) }     // the clock to the next drop
    ctx.restore()
  }
  // ── status lines ──
  const sy = P + WELL_ROWS * (CH + GY) - GY + 22
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `500 13px ${FONT}`
  ctx.fillStyle = g.tone === 'good' ? C.good : g.tone === 'bad' ? C.bad : C.dim; ctx.fillText(g.message, WELL_W / 2, sy)
  if (g.clue) { ctx.fillStyle = C.wood; ctx.font = `500 12px ${FONT}`; ctx.fillText(`Hint: ${g.clue}`, WELL_W / 2, sy + 22) }
  // the incentive, live: what this word is worth in THIS row, and the drop bonus for playing now
  ctx.font = `600 12px ${FONT}`
  if (!g.over && g.cur.length === 5) {
    const w = curWord(g), real = VALID.has(w), pts = real ? scoreWord(w, g.pm[fr]) : 0
    ctx.fillStyle = real ? '#ffd0f4' : C.bad
    ctx.fillText(real ? `${w.toUpperCase()} is worth ${pts} in row ${fr + 1}  +${d.bonus()} drop` : `${w.toUpperCase()} isn't a word: a probe, 0 points`, WELL_W / 2, sy + 44)
  } else if (!g.over) { ctx.fillStyle = C.dim; ctx.globalAlpha = 0.8; ctx.font = `500 11px ${FONT}`; ctx.fillText(d.falling ? `Row ${fr + 1} of ${free}. PLAY early: +${DROP_PER_ROW} per row left.` : 'Practice: the row does not fall.', WELL_W / 2, sy + 44); ctx.globalAlpha = 1 }
}
