/**
 * The "In the news" panel: today's headlines, one of which hides the secret word as a blank — a fill-in-the-blank clue that is always on.
 * The story the word came from is picked out with a bar; when the game ends the blank fills in (green on a win, red on a loss).
 */
import { CathodeSurface } from '@hetalhouse/cathode/stage'
import { surfaceContent } from '@hetalhouse/cathode/stage'
import type { PanelContent } from '@hetalhouse/cathode/stage'
import { C, FONT, clearTo } from './paint'
import { maskHeadline } from './news'

export const NEWS_W = 344, NEWS_H = 360
const P = 16

export interface NewsView {
  /** headlines, plain text; empty = the news could not be loaded */
  stories: string[]
  /** index of the story the secret word came from (-1: this puzzle is not from the news) */
  story: number
  secret: string
  over: boolean
  won: boolean
  /** shown instead of the list when there are no headlines */
  status: string
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = ''
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t }
  if (line) out.push(line); return out
}

/** Paint today's headlines (NEWS_W wide, `H` tall) at (0,0) of `ctx`; the secret word is blanked in its headline until the game is over. */
export function drawNews(ctx: CanvasRenderingContext2D, v: NewsView, H: number) {
  let y = P
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
      ctx.fillStyle = C.wood; ctx.font = `800 13px ${FONT}`; ctx.fillText('TODAY’S HEADLINES', P, y + 12); y += 24
      if (!v.stories.length) {
        ctx.fillStyle = C.dim; ctx.font = `500 13px ${FONT}`
        for (const l of wrap(ctx, v.status, NEWS_W - 2 * P)) { ctx.fillText(l, P, y + 13); y += 19 }
        return
      }
      ctx.fillStyle = C.dim; ctx.font = `500 12px ${FONT}`
      ctx.fillText(v.story < 0 ? 'Today’s news (this puzzle is from the word list).' : v.over ? (v.won ? 'Solved: here is where the word came from.' : 'Out of plays: here is where the word came from.') : 'The secret word is the blank in one of these.', P, y + 10); y += 24
      v.stories.forEach((s, i) => {
        const mine = i === v.story
        ctx.font = `${mine ? 600 : 500} 13px ${FONT}`
        // the secret word is blanked until the game is over
        const shown = mine ? (v.over ? s : maskHeadline(s, v.secret)) : s
        const lines = wrap(ctx, shown, NEWS_W - 2 * P - 14)
        const h = lines.length * 18
        if (mine) { ctx.fillStyle = v.over ? (v.won ? C.hit : C.bad) : C.near; ctx.fillRect(P, y + 1, 3, h) }
        lines.forEach((l, j) => {
          ctx.fillStyle = mine ? C.text : C.dim
          ctx.fillText(l, P + 12, y + 13 + j * 18)
        })
        if (mine && v.over) {                                     // outline the revealed word in the finished headline
          ctx.fillStyle = v.won ? C.good : C.bad; ctx.font = `800 12px ${FONT}`
          ctx.fillText(v.secret.toUpperCase(), NEWS_W - P - ctx.measureText(v.secret.toUpperCase()).width, y + 13 + (lines.length) * 18 + 2)
          y += 18
        }
        y += h + 12
      })
      ctx.fillStyle = C.dim; ctx.globalAlpha = 0.6; ctx.font = `500 10px ${FONT}`
      ctx.fillText('via Wikipedia · In the news', P, H - 10); ctx.globalAlpha = 1
}

export function newsContent(view: () => NewsView): PanelContent & { redraw(): void } {
  let invalidate = () => {}
  const surface = new CathodeSurface({
    mode: 'world',
    paint: (canvas, { dpr }) => {
      const k = clearTo(canvas, dpr); if (!k) return
      drawNews(k.ctx, view(), NEWS_H)
    },
  })
  const content = surfaceContent(surface, NEWS_W, NEWS_H, {
    attach: (fn) => { invalidate = fn },
    dispose: () => { invalidate = () => {}; surface.dispose() },
  }) as PanelContent & { redraw(): void }
  content.redraw = () => invalidate()
  return content
}
