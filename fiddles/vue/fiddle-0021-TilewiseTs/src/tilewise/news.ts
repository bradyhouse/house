/**
 * Today's news → today's words. The secret word is a real 5-letter word taken from a current headline; the headline is shown (with the word
 * blanked out) in the "In the news" panel, so reading the news is part of solving the puzzle.
 *
 * Source: Wikipedia's "In the news" feed (en.wikipedia.org/api/rest_v1/feed/featured/YYYY/MM/DD → `news`). It sends
 * `Access-Control-Allow-Origin: *`, needs no key and no server, so a static page can call it directly. If the fetch fails (offline, blocked,
 * an empty day) the game falls back to its built-in word list — nothing breaks.
 */

export interface Candidate { word: string; story: number }

/** the news headlines of `date` (UTC, the feed's own day), plain text; throws on any network / shape problem */
export async function fetchHeadlines(date = new Date(), timeoutMs = 4500, doFetch: typeof fetch = fetch): Promise<string[]> {
  const y = date.getUTCFullYear(), m = String(date.getUTCMonth() + 1).padStart(2, '0'), d = String(date.getUTCDate()).padStart(2, '0')
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const r = await doFetch(`https://en.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`, { signal: ctl.signal, headers: { Accept: 'application/json' } })
    if (!r.ok) throw new Error(`news feed HTTP ${r.status}`)
    return parseHeadlines(await r.json())
  } finally { clearTimeout(t) }
}

/** `news[].story` is HTML ("<b><a>Chess</a></b> player X wins…"): reduce it to one clean sentence */
export function parseHeadlines(feed: unknown): string[] {
  const news = (feed as { news?: { story?: unknown }[] } | null)?.news
  if (!Array.isArray(news)) throw new Error('news feed has no stories')
  const out = news.map((n) => cleanHeadline(typeof n?.story === 'string' ? n.story : '')).filter((s) => s.length > 12)
  if (!out.length) throw new Error('news feed has no usable stories')
  return out
}

export function cleanHeadline(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim()
}

// words that are 5 letters long and valid but say nothing about the news
export const STOP = new Set(('about above after again their there these those where which while would could other under until since still might shall every being '
  + 'among along often first third whose whom whole today three seven eight its than then them they were what when will with have from into over also each both such very '
  + 'least large small early later newly other others times years month weeks right going taken makes made').split(' '))

/**
 * Every usable puzzle word in today's headlines: exactly 5 letters, in the game's word list, not a function word. One entry per distinct word
 * (first story wins). The order is the headlines' own order; callers shuffle with a date seed.
 */
export function candidates(stories: string[], valid: Set<string>): Candidate[] {
  const seen = new Set<string>(); const out: Candidate[] = []
  stories.forEach((s, story) => {
    for (const tok of s.match(/[A-Za-z]+/g) ?? []) {
      if (tok.length !== 5) continue
      const word = tok.toLowerCase()
      if (seen.has(word) || STOP.has(word) || !valid.has(word)) continue
      seen.add(word); out.push({ word, story })
    }
  })
  return out
}

/** the headline with every whole-word occurrence of `word` replaced by blanks — the fill-in-the-blank clue */
export function maskHeadline(text: string, word: string): string {
  return text.replace(new RegExp(`\\b${word}\\b`, 'gi'), '_____')
}

/**
 * The free hint for a puzzle that came from a headline: the stretch of the headline around the word, with the word blanked
 * ("…to win the World _____ Championship."). It is the SAME sentence the In the news panel shows, so the hint always agrees with the story —
 * a dictionary clue could point at the wrong sense ("plant" in "explosives plant" is not a thing that grows).
 */
export function headlineHint(text: string, word: string, span = 15): string {
  const m = new RegExp(`\\b${word}\\b`, 'i').exec(text); if (!m) return ''
  const end = m.index + word.length
  let a = Math.max(0, m.index - span), b = Math.min(text.length, end + span)
  if (a > 0) { const sp = text.indexOf(' ', a); if (sp >= 0 && sp < m.index) a = sp + 1 }      // start on a whole word
  if (b < text.length) { const sp = text.lastIndexOf(' ', b); if (sp > end) b = sp }          // end on a whole word
  return `${a > 0 ? '…' : ''}${maskHeadline(text.slice(a, b), word)}${b < text.length ? '…' : ''}`
}
