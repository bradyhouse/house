/** The Rules page for tilewise3 (drop mode): what falls, what scores, what the clock does. */
import { C, FONT } from '../tilewise/paint'

const P = 16, W = 344
const wrap = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
  const out: string[] = []; let line = ''
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t }
  if (line) out.push(line); return out
}

/** `compact`: a shorter text for pages that put a button at the foot of the Rules page (tilewise4's START); the default text is tilewise3's, unchanged */
export function drawDropRules(ctx: CanvasRenderingContext2D, compact = false): number {
  let y = P
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  const heading = (t: string) => { ctx.fillStyle = C.wood; ctx.font = `800 13px ${FONT}`; ctx.fillText(t, P, y + 12); y += 22 }
  const para = (t: string, color: string = C.text) => { ctx.fillStyle = color; ctx.font = `500 13px ${FONT}`; for (const l of wrap(ctx, t, W - 2 * P)) { ctx.fillText(l, P, y + 12); y += 18 } y += 8 }
  if (compact) {
    ctx.fillStyle = C.text; ctx.font = `800 24px ${FONT}`; ctx.fillText('Drop', P, y + 22); y += 38
    heading('THE IDEA')
    para('Find the secret word. The row you type in FALLS down the well over premium squares that differ row by row, and a word scores on the row it is in when you press PLAY.')
    heading('EACH PLAY')
    para('Tap tiles (or type), then PLAY. Green is the right spot, amber is in the word, dark is not in it. Not a word? PLAY again plays it as a 0-point probe.')
    heading('THE FALL')
    para('A row full of DL, TL and DW under your best letters is worth waiting for, but wait too long and the row lands. The dashed outline is where.', C.near)
    heading('POINTS')
    para('Tile values with that row\u2019s premium squares. PLAY while rows are still to fall for a DROP BONUS of 4 per row left; the line under the well shows what your word is worth now.')
    heading('THE STACK')
    para('Every play joins the stack, so each play gets less room and time. A row that lands with five tiles plays itself; with fewer, the play is lost.', C.good)
    heading('EVERY ROUND')
    para('Each round falls 15% faster, with a bigger rack, fewer plays and dearer hints.', C.near)
    return y
  }
  ctx.fillStyle = C.text; ctx.font = `800 24px ${FONT}`; ctx.fillText('Drop', P, y + 22); y += 38
  heading('THE IDEA')
  para('Find the secret word, but the row you are typing in FALLS down the well, one row at a time, over premium squares that are different in every row. A word scores on the row it is in when you press PLAY.')
  heading('EACH PLAY')
  para('Tap tiles (or type) to build a word in the falling row, then press PLAY. Colours work as before: green is the right spot, amber is in the word, dark is not in it. Not a word? PLAY again plays it as a 0-point probe.')
  heading('THE FALL')
  para('Watch the rows go by. A row full of DL, TL and DW under your best letters is worth waiting for, but wait too long and the row lands. The dashed outline is where it lands.', C.near)
  heading('POINTS')
  para('Tile values, with the premium squares of the row you are in. Press PLAY while rows are still to fall and you earn a DROP BONUS of 4 per row left. The line under the well shows what your word is worth right now.')
  heading('THE STACK')
  para('Every play joins the stack at the bottom, so the free space above shrinks and each play gives you less time. If the row lands with five tiles it plays by itself; with fewer, the play is lost.', C.good)
  heading('EVERY ROUND FALLS FASTER')
  para('Each round the rows fall 15% faster, and the usual things tighten: a bigger rack, fewer plays, hints that cost more and run out.', C.near)
  return y
}
