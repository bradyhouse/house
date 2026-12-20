/** The Tilewise board: 6 rows x 5 squares with the premium squares, the flip reveal, and the status line — one canvas surface for the stage. */
import { CathodeSurface } from '@hetalhouse/cathode/stage'
import { surfaceContent } from '@hetalhouse/cathode/stage'
import type { PanelContent } from '@hetalhouse/cathode/stage'
import { MAX_PLAYS, PTS, tileById } from './game'
import type { Game } from './game'
import { C, FONT, clearTo, drawTile, rrect } from './paint'

const P = 16, S = 56, GAP = 8
export const BOARD_W = P * 2 + 5 * S + 4 * GAP          // 344
export const BOARD_H = P + MAX_PLAYS * S + (MAX_PLAYS - 1) * GAP + 84
const FLIP_STAGGER = 90, FLIP_MS = 360, SHAKE_MS = 450

/** Paint one board (6 rows of 5 squares, the flip / shake animations, the status and hint lines) at (0,0) of `ctx`, BOARD_W x BOARD_H logical px. Used by the panel below and by tilewise2's single panel. */
export function drawBoard(ctx: CanvasRenderingContext2D, g: Game, now: number, glow: boolean) {
      for (let r = 0; r < MAX_PLAYS; r++) {
        const y = P + r * (S + GAP), gu = g.guesses[r], locked = r >= g.maxPlays, isCur = r === g.guesses.length && !g.over && !locked
        if (locked) {                                           // this round gives fewer plays: the extra rows are closed
          for (let i = 0; i < 5; i++) {
            const x = P + i * (S + GAP)
            ctx.fillStyle = '#0c0620'; rrect(ctx, x, y, S, S, 6); ctx.fill()
            ctx.save(); rrect(ctx, x, y, S, S, 6); ctx.clip(); ctx.strokeStyle = '#2a1850'; ctx.lineWidth = 2
            for (let k = -S; k < S; k += 10) { ctx.beginPath(); ctx.moveTo(x + k, y + S); ctx.lineTo(x + k + S, y); ctx.stroke() }
            ctx.restore()
          }
          continue
        }
        const shakeT = isCur ? (now - g.rejectedAt) / SHAKE_MS : 2                // a rejected word shakes its row
        ctx.save(); if (shakeT >= 0 && shakeT < 1) ctx.translate(Math.sin(shakeT * 46) * 6 * (1 - shakeT), 0)
        for (let i = 0; i < 5; i++) {
          const x = P + i * (S + GAP), pm = g.pm[r][i]
          // the square underneath: empty, or a premium colour with its label
          ctx.fillStyle = pm ? C[pm] : C.empty; rrect(ctx, x, y, S, S, 6); ctx.fill()
          if (gu) {
            const t = (now - gu.at - i * FLIP_STAGGER) / FLIP_MS
            const ch = gu.word[i]
            if (t < 0) drawTile(ctx, x, y, S, S, ch, PTS[ch], 'wood')
            else if (t < 1) drawTile(ctx, x, y, S, S, ch, PTS[ch], t < 0.5 ? 'wood' : gu.res[i], { scaleY: Math.abs(Math.cos(Math.PI * t)) })
            else drawTile(ctx, x, y, S, S, ch, PTS[ch], gu.res[i], { glow: glow && gu.res[i] === 'hit' })
          } else if (isCur && g.cur[i] !== undefined) {
            const ch = tileById(g, g.cur[i]).ch; drawTile(ctx, x, y, S, S, ch, PTS[ch], 'wood')
          }
          if ((gu || (isCur && g.cur[i] !== undefined)) && pm) {
            // a played tile covers its premium square, so keep a small tag in the corner
            ctx.fillStyle = C[pm]; rrect(ctx, x + 3, y + 3, 20, 12, 3); ctx.fill()
            ctx.fillStyle = '#fff'; ctx.font = `700 8px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
            ctx.fillText(pm, x + 13, y + 9.5)
          } else if (!gu && !(isCur && g.cur[i] !== undefined) && pm) {
            ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
            ctx.fillText(pm, x + S / 2, y + S - 8); ctx.globalAlpha = 1
          }
        }
        if (isCur && g.pending) { ctx.strokeStyle = C.bad; ctx.lineWidth = 3; rrect(ctx, P - 4, y - 4, 5 * S + 4 * GAP + 8, S + 8, 9); ctx.stroke() }   // "not a word": the row is outlined until you CLEAR or play it anyway
        ctx.restore()
      }
      // revealed letters (from hints): a faint letter in its column on the row being played
      if (!g.over) for (const i of g.reveals) {
        const x = P + i * (S + GAP), y = P + g.guesses.length * (S + GAP)
        if (g.cur[i] !== undefined) continue
        ctx.strokeStyle = C.good; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); rrect(ctx, x + 1, y + 1, S - 2, S - 2, 6); ctx.stroke(); ctx.setLineDash([])
        ctx.fillStyle = C.good; ctx.globalAlpha = 0.55; ctx.font = `800 28px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText(g.secret[i].toUpperCase(), x + S / 2, y + S / 2 + 1); ctx.globalAlpha = 1
      }
      // status line
      const sy = P + MAX_PLAYS * (S + GAP) - GAP + 26
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `500 14px ${FONT}`
      ctx.fillStyle = g.tone === 'good' ? C.good : g.tone === 'bad' ? C.bad : C.dim
      ctx.fillText(g.message, BOARD_W / 2, sy)
      // the clue, once asked for
      if (g.clue) { ctx.fillStyle = C.wood; ctx.font = `500 13px ${FONT}`; ctx.fillText(`Hint: ${g.clue}`, BOARD_W / 2, sy + 26) }
      if (!g.over && g.hints < g.maxHints) { ctx.fillStyle = C.dim; ctx.globalAlpha = 0.7; ctx.font = `500 12px ${FONT}`; ctx.fillText(`Still stuck? HINT reveals a letter (−${g.hintCost}).`, BOARD_W / 2, sy + 46); ctx.globalAlpha = 1 }
}

/** is anything on the board still moving (a flip reveal, a shaking row)? */
export const boardAnimating = (g: Game, now: number) => g.guesses.some((x) => now - x.at < 4 * FLIP_STAGGER + FLIP_MS + 40) || now - g.rejectedAt < SHAKE_MS + 40

export function boardContent(getGame: () => Game): PanelContent & { redraw(): void } {
  let invalidate = () => {}, raf = 0

  const animating = (now: number) => boardAnimating(getGame(), now)

  const surface = new CathodeSurface({
    mode: 'world',
    paint: (canvas, { dpr, glow }) => {
      const k = clearTo(canvas, dpr); if (!k) return
      drawBoard(k.ctx, getGame(), performance.now(), glow)
    },
  })

  const loop = () => { invalidate(); raf = animating(performance.now()) ? requestAnimationFrame(loop) : 0 }
  const content = surfaceContent(surface, BOARD_W, BOARD_H, {
    attach: (fn) => { invalidate = fn },
    dispose: () => { cancelAnimationFrame(raf); invalidate = () => {}; surface.dispose() },
  }) as PanelContent & { redraw(): void }
  content.redraw = () => { invalidate(); if (!raf && animating(performance.now())) raf = requestAnimationFrame(loop) }
  return content
}
