/**
 * The story layer. A STORY is a piece of recent news with enough text to draw 5-letter words from; the game picks a random word from a story, shows the story
 * first (the word blanked), and never uses a story or a word twice until it has used them all.
 *
 * Sources (a `StoryProvider` each; add one to add a source), all readable straight from a web page, no key, no server:
 *   - Wikipedia "In the news": today's handful of top stories, each with the summaries of the articles it links to (that is where most of the words come from);
 *   - Wikipedia "Current events": the portal's dated list of what happened, last few days (about 10 events a day).
 * A podcast / RSS provider would implement the same interface; see the notes in the PR on why none ships today.
 */
import { STOP, cleanHeadline } from './news'

export interface Story {
  id: string
  source: 'In the news' | 'Current events' | 'Podcast'
  /** YYYY-MM-DD (UTC) of the news */
  date: string
  headline: string
  /** everything we may draw words from: the headline plus the story's own text */
  text: string
  /** who to credit, e.g. a podcast and episode */
  credit?: string
}
export interface StoryContext { now: Date; days: number; doFetch: typeof fetch; timeoutMs: number }
export interface StoryProvider { name: string; fetch(ctx: StoryContext): Promise<Story[]> }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const ymd = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
const daysAgo = (now: Date, n: number) => new Date(now.getTime() - n * 86_400_000)
const squash = (s: string) => s.replace(/\s+/g, ' ').trim()

async function getJson(ctx: StoryContext, url: string): Promise<unknown> {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ctx.timeoutMs)
  try {
    const r = await ctx.doFetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } })
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
    return await r.json()
  } finally { clearTimeout(t) }
}

/**
 * Split text into sentences WITHOUT losing any of it: break after . ! ? plus whitespace when a capital letter, digit or opening quote follows, but not after an
 * initial or an abbreviation ("U.S.", "D.C.", "Mr.", "St."), and never inside a number ("223.42": no whitespace follows the dot).
 */
export function splitSentences(text: string): string[] {
  const ABBR = /(?:\b[A-Z]|\b(?:Mr|Mrs|Ms|Dr|St|Sen|Rep|Gov|Gen|Col|Lt|Sgt|Prof|Jr|Sr|vs|No|Inc|Ltd|Co|Corp|Mt|Ft))\.$/
  const out: string[] = []
  for (const part of text.split(/(?<=[.!?])\s+(?=["“‘(\[]?[A-Z0-9])/)) {
    const prev = out[out.length - 1]
    if (prev !== undefined && ABBR.test(prev)) out[out.length - 1] = `${prev} ${part}`
    else out.push(part)
  }
  return out.map(squash).filter(Boolean)
}
/** the first `n` sentences of a paragraph */
const firstSentences = (s: string, n: number) => splitSentences(s).slice(0, n).join(' ').trim() || s.trim()

// ── Wikipedia: In the news ──────────────────────────────────────────────────────────────────────
export function parseItn(feed: unknown, date: string): Story[] {
  const news = (feed as { news?: { story?: unknown; links?: { extract?: unknown }[] }[] } | null)?.news
  if (!Array.isArray(news)) return []
  const out: Story[] = []
  news.forEach((n, i) => {
    const headline = cleanHeadline(typeof n?.story === 'string' ? n.story : '')
    if (headline.length < 12) return
    const extras = (n.links ?? []).map((l) => (typeof l?.extract === 'string' ? squash(l.extract) : '')).filter(Boolean).map((e) => firstSentences(e, 2))
    out.push({ id: `itn:${date}:${i}`, source: 'In the news', date, headline, text: [headline, ...extras].join(' ') })
  })
  return out
}
export const itnProvider: StoryProvider = {
  name: 'Wikipedia In the news',
  async fetch(ctx) {
    const d = ctx.now
    const feed = await getJson(ctx, `https://en.wikipedia.org/api/rest_v1/feed/featured/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`)
    return parseItn(feed, ymd(d))
  },
}

// ── Wikipedia: Current events (the portal's page for each day) ──────────────────────────────────
/** the events of one day's page: the LEAF list items (an item that holds a sub-list is a region / topic heading); a trailing "(Reuters)" source tag is dropped */
export function parseCurrentEvents(html: string, date: string): Story[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out: Story[] = []
  doc.querySelectorAll('li').forEach((li) => {
    if (li.querySelector('ul, ol, li')) return
    // an event ends with one or MORE source credits, usually links: "(AFP via Hong Kong Free Press) (Reuters)". They are not story text: take them out
    li.querySelectorAll('a').forEach((a) => { if (/^\s*\(.*\)\s*$/.test(a.textContent ?? '')) a.remove() })
    let text = squash((li.textContent ?? '').replace(/\[\d+\]/g, ''))
    for (let prev = ''; prev !== text;) { prev = text; text = text.replace(/\s*\((?:[^()]*)\)\s*$/, '').trim() }      // and any credit that was plain text
    if (text.length < 40) return
    const headline = firstSentences(text, 1) || text
    out.push({ id: `ce:${date}:${out.length}`, source: 'Current events', date, headline, text })
  })
  return out
}
export const currentEventsProvider: StoryProvider = {
  name: 'Wikipedia Current events',
  async fetch(ctx) {
    const days = Array.from({ length: ctx.days }, (_, k) => daysAgo(ctx.now, k))
    const pages = await Promise.allSettled(days.map(async (d) => {
      const title = `Portal:Current_events/${d.getUTCFullYear()}_${MONTHS[d.getUTCMonth()]}_${d.getUTCDate()}`
      const j = (await getJson(ctx, `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=text&format=json&formatversion=2&origin=*`)) as { parse?: { text?: string } }
      return parseCurrentEvents(j.parse?.text ?? '', ymd(d))
    }))
    return pages.flatMap((p) => (p.status === 'fulfilled' ? p.value : []))
  },
}

/**
 * Any source that is published as a static JSON array of Stories next to the page (same origin, so no CORS and no key in the browser): a scheduled job
 * elsewhere does the fetching and filtering, the page just reads the result. A missing file is not an error, it just adds no stories.
 */
export function jsonProvider(name: string, url: string): StoryProvider {
  return {
    name,
    async fetch(ctx) {
      const j = await getJson(ctx, url).catch(() => [])
      return (Array.isArray(j) ? j : []).filter((x): x is Story => !!x && typeof x.id === 'string' && typeof x.text === 'string' && typeof x.headline === 'string' && typeof x.date === 'string')
    },
  }
}

export const DEFAULT_PROVIDERS: StoryProvider[] = [itnProvider, currentEventsProvider]

const CACHE_KEY = 'tilewise:stories:v1', CACHE_MS = 30 * 60_000
/**
 * Every provider's stories, newest first. Providers that fail are skipped; it throws only if NOTHING came back. Cached for 30 minutes in localStorage
 * (when the browser allows it) so a reload does not refetch.
 */
export async function fetchStories(opts: { providers?: StoryProvider[]; now?: Date; days?: number; doFetch?: typeof fetch; timeoutMs?: number; cache?: boolean } = {}): Promise<Story[]> {
  const now = opts.now ?? new Date()
  const useCache = opts.cache !== false
  if (useCache) {
    try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null'); if (c && Date.now() - c.at < CACHE_MS && Array.isArray(c.stories) && c.stories.length) return c.stories as Story[] } catch { /* no storage: fetch */ }
  }
  const ctx: StoryContext = { now, days: opts.days ?? 6, doFetch: opts.doFetch ?? ((...a) => fetch(...a)), timeoutMs: opts.timeoutMs ?? 6000 }
  const got = await Promise.allSettled((opts.providers ?? DEFAULT_PROVIDERS).map((p) => p.fetch(ctx)))
  const stories = got.flatMap((g) => (g.status === 'fulfilled' ? g.value : [])).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  if (!stories.length) throw new Error('no stories from any source')
  if (useCache) { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), stories })) } catch { /* ignore */ } }
  return stories
}

// ── words and the picker ────────────────────────────────────────────────────────────────────────
/** real words that say little about a story (found, holds, state ...): used only when a story has nothing more distinctive */
export const BLAND = new Set(('found holds state states woman women makes taken takes given gives place point group party shows using human users years times first lines '
  + 'named added going comes became begin begun asked later until after count total level could build times areas major minor early older young').split(' '))

/** the usable 5-letter words in a story: real words (in `valid`), not function words, each once */
export function wordsIn(story: Story, valid: Set<string>): string[] {
  const out = new Set<string>()
  for (const tok of story.text.match(/[A-Za-z]+/g) ?? []) {
    if (tok.length !== 5) continue
    const w = tok.toLowerCase()
    if (valid.has(w) && !STOP.has(w)) out.add(w)
  }
  return [...out]
}
/** the sentence of the story's text that contains `word` (the line shown with the word blanked) */
export function sentenceWith(story: Story, word: string): string {
  const re = new RegExp(`\\b${word}\\b`, 'i')
  return splitSentences(story.text).find((x) => re.test(x)) ?? story.headline
}

export interface Pick { story: Story; word: string; sentence: string }
export interface Picker { next(): Pick | null; readonly usedStories: number; readonly total: number }

/**
 * A random word from a random story, where
 *  - a story is not used again until every story with a usable word has been used (then the cycle restarts, never repeating the story just used);
 *  - a word is never used twice;
 *  - today's stories are likelier than older ones (3 : 2 : 1 for today / yesterday / earlier).
 */
export function createPicker(stories: Story[], valid: Set<string>, rng: () => number = Math.random, now: Date = new Date()): Picker {
  const usedStories = new Set<string>(), usedWords = new Set<string>(); let last: string | null = null
  const today = ymd(now)
  const age = (s: Story) => Math.round((Date.parse(today) - Date.parse(s.date)) / 86_400_000)
  const weight = (s: Story) => (age(s) <= 0 ? 3 : age(s) === 1 ? 2 : 1)
  return {
    get usedStories() { return usedStories.size }, get total() { return stories.length },
    next() {
      const all = stories.map((s) => ({ s, words: wordsIn(s, valid).filter((w) => !usedWords.has(w)) })).filter((x) => x.words.length)
      // bland words (found, holds, state ...) only when no story anywhere has a distinctive word left
      const sharp = all.map((x) => ({ s: x.s, words: x.words.filter((w) => !BLAND.has(w)) })).filter((x) => x.words.length)
      const live = sharp.length ? sharp : all
      if (!live.length) return null
      let pool = live.filter((x) => !usedStories.has(x.s.id))
      if (!pool.length) { usedStories.clear(); pool = live.filter((x) => x.s.id !== last); if (!pool.length) pool = live }
      const total = pool.reduce((n, x) => n + weight(x.s), 0); let r = rng() * total, chosen = pool[pool.length - 1]
      for (const x of pool) { r -= weight(x.s); if (r < 0) { chosen = x; break } }
      const word = chosen.words[Math.floor(rng() * chosen.words.length)]
      usedStories.add(chosen.s.id); usedWords.add(word); last = chosen.s.id
      return { story: chosen.s, word, sentence: sentenceWith(chosen.s, word) }
    },
  }
}
