/** The News page of tilewise4: ONE story card — where the secret word was drawn from — instead of a list of headlines. The word is blanked until the round is over. */
import { maskHeadline } from '../tilewise/news'
import { splitSentences } from '../tilewise/stories'
import { C, FONT } from '../tilewise/paint'
import type { Session } from '../tilewise2/session'

const P = 16, W = 344
const wrap = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
  const out: string[] = []; let line = ''
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t }
  if (line) out.push(line); return out
}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
export const fmtDate = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${d} ${MONTHS[m - 1]}` }

export function drawStoryCard(ctx: CanvasRenderingContext2D, s: Session, H: number) {
  const g = s.game, info = s.storyInfo
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  if (!info) {
    ctx.fillStyle = C.wood; ctx.font = `800 13px ${FONT}`; ctx.fillText('THE STORY', P, P + 12)
    ctx.fillStyle = C.dim; ctx.font = `500 13px ${FONT}`
    let y = P + 38; for (const l of wrap(ctx, s.newsStatus || 'This puzzle comes from the built-in word list, not from a news story.', W - 2 * P)) { ctx.fillText(l, P, y); y += 19 }
    return
  }
  const { story, sentence } = info, over = g.over
  const show = (t: string) => (over ? t : maskHeadline(t, g.secret))
  let y = P
  ctx.fillStyle = C.wood; ctx.font = `800 12px ${FONT}`; ctx.fillText(`${story.credit ? story.credit.toUpperCase() : story.source.toUpperCase()} · ${fmtDate(story.date)}`, P, y + 12); y += 24
  ctx.fillStyle = C.dim; ctx.font = `500 12px ${FONT}`
  ctx.fillText(over ? (g.won ? 'Solved: this is where the word came from.' : 'Out of plays: this is where the word came from.') : 'The secret word is the blank in this story.', P, y + 8); y += 30
  ctx.fillStyle = C.text; ctx.font = `800 17px ${FONT}`
  for (const l of wrap(ctx, show(story.headline), W - 2 * P)) { ctx.fillText(l, P, y + 14); y += 23 }
  y += 8
  // the rest of the story's text, sentence by sentence; the one holding the word is picked out with a bar
  const body = story.text.startsWith(story.headline) ? story.text.slice(story.headline.length).trim() : story.text
  const sentences = splitSentences(body)
  const hasWord = (t: string) => new RegExp(`\\b${g.secret}\\b`, 'i').test(t)
  if (!hasWord(story.headline) && !sentences.some(hasWord)) sentences.unshift(sentence)               // the word's own sentence is always shown
  ctx.font = `500 13px ${FONT}`
  for (const t of sentences) {
    const mine = hasWord(t), lines = wrap(ctx, show(t), W - 2 * P - 14), h = lines.length * 18
    if (y + h > H - 34) break                                                                         // out of room: the rest is cut
    if (mine) { ctx.fillStyle = over ? (g.won ? C.hit : C.bad) : C.near; ctx.fillRect(P, y + 1, 3, h) }
    ctx.fillStyle = mine ? C.text : C.dim; ctx.font = `${mine ? 600 : 500} 13px ${FONT}`
    lines.forEach((l, i) => ctx.fillText(l, P + 12, y + 13 + i * 18)); y += h + 10
  }
  if (over) { ctx.fillStyle = g.won ? C.good : C.bad; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(g.secret.toUpperCase(), W - P, y + 12); ctx.textAlign = 'left' }
  ctx.fillStyle = C.dim; ctx.globalAlpha = 0.6; ctx.font = `500 10px ${FONT}`
  ctx.fillText(story.source === 'Podcast' ? 'from a podcast transcript' : 'via Wikipedia', P, H - 10); ctx.globalAlpha = 1
}
