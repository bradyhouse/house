/** The Tilewise rules panel: what the goal is, what the colours mean, how points and hints work — and a START button that sends the camera to the game. */
import { CathodeSurface } from '@hetalhouse/cathode/stage'
import { surfaceContent } from '@hetalhouse/cathode/stage'
import type { PanelContent } from '@hetalhouse/cathode/stage'
import { C, FONT, clearTo, drawTile, rrect } from './paint'

export const HELP_W = 344, HELP_H = 800
const P = 18
const START = { x: P, y: HELP_H - P - 40, w: HELP_W - 2 * P, h: 40 }

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = ''
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t }
  if (line) out.push(line); return out
}

/** Paint the rules (HELP_W wide) at (0,0) of `ctx`; with `start` (default) the START PLAYING button sits at the bottom. Returns where the text ended. */
export function drawHelp(ctx: CanvasRenderingContext2D, hover: boolean, opts: { start?: boolean } = {}): number {
  let y = P
      const heading = (t: string) => { ctx.fillStyle = C.wood; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, P, y + 12); y += 22 }
      const para = (t: string, color = C.text) => { ctx.fillStyle = color; ctx.font = `500 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; for (const l of wrap(ctx, t, HELP_W - 2 * P)) { ctx.fillText(l, P, y + 12); y += 18 } y += 8 }

      ctx.fillStyle = C.text; ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('How to win', P, y + 22); y += 38
      heading('THE GOAL')
      para('A secret 5-letter word is hiding in your rack, and in today’s news: it is the blank in one of the headlines under IN THE NEWS. The rack holds its five letters plus extras that are NOT in it. Find it before you run out of plays.')
      heading('EACH PLAY')
      para('Tap tiles (or type) to spell a 5-letter word from the rack, then press PLAY. Every tile comes back coloured:')
      const row: [string, 'hit' | 'near' | 'miss', string][] = [['S', 'hit', 'right letter, right spot'], ['T', 'near', 'in the word, wrong spot'], ['Z', 'miss', 'not in the word']]
      for (const [ch, kind, text] of row) {
        drawTile(ctx, P, y, 30, 30, ch, 1, kind)
        ctx.fillStyle = C.text; ctx.font = `500 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, P + 42, y + 14); y += 36
      }
      y += 4
      para('Use the colours to narrow it down. All five green wins. Not a word? PLAY again to try it anyway: it scores 0, but you still see the colours.')
      heading('POINTS')
      para('Every play scores its tile values, like Scrabble. Premium squares are scattered at random across the board, and your word scores on the row you play it: DL doubles a letter, TL triples it, DW doubles the word. Win early for +30 per unused play.')
      heading('STUCK?')
      para('You start with a free hint under the board. HINT reveals a letter in its spot and costs points, which come off your score.', C.good)
      heading('EVERY ROUND IS HARDER')
      para('A bigger rack, fewer plays, a weaker free hint, and hints that cost more and run out.', C.near)

      if (opts.start === false) return y
      const b = START
      ctx.fillStyle = hover ? '#f2dfb4' : C.wood; rrect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill()
      ctx.fillStyle = C.ink; ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('START PLAYING', b.x + b.w / 2, b.y + b.h / 2 + 1)
  return y
}

export function helpContent(onStart: () => void): PanelContent {
  let invalidate = () => {}, hover = false
  const surface = new CathodeSurface({
    mode: 'world',
    paint: (canvas, { dpr }) => {
      const k = clearTo(canvas, dpr); if (!k) return
      drawHelp(k.ctx, hover)
    },
  })
  const inBtn = (x: number, y: number) => x >= START.x && x <= START.x + START.w && y >= START.y && y <= START.y + START.h
  const content = surfaceContent(surface, HELP_W, HELP_H, {
    attach: (fn) => { invalidate = fn },
    dispose: () => { invalidate = () => {}; surface.dispose() },
  })
  content.pointer = (e) => {
    if (e.kind === 'leave') { if (hover) { hover = false; invalidate() } return null }
    if (e.x < 0) return null
    const over = inBtn(e.x, e.y)
    if (e.kind === 'move') { if (over !== hover) { hover = over; invalidate() } return over ? 'pointer' : null }
    if (e.kind === 'click' && over) { onStart(); return 'pointer' }
    return null
  }
  return content
}
