/**
 * Tilewise rules — pure, no DOM, no cathode. A hidden 5-letter word sits in a rack of Scrabble tiles
 * (its 5 letters + decoys). Build a real word from the rack, get Wordle feedback, score Scrabble points.
 * Tiles are tracked by a fixed `id` (never by rack position) so shuffling can't change a placed tile.
 */
import { VALID_STR, ANSWERS_STR } from './words'
import { CLUES } from './clues'

export const ANSWERS = ANSWERS_STR.split(' ')
export const VALID = new Set(VALID_STR.split(' '))
ANSWERS.forEach((w) => VALID.add(w))

export const PTS: Record<string, number> = { a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10 }
const BAG = 'aaaaaaaaabbccddddeeeeeeeeeeeeffgggghhiiiiiiiiijkllllmmnnnnnnooooooooppqrrrrrrssssttttttuuuuvvwwxyyz'
export const MAX_PLAYS = 6

export type Res = 'hit' | 'near' | 'miss'
export type Premium = 'DL' | 'TL' | 'DW' | null
export interface Tile { id: number; ch: string }
export interface Guess { word: string; res: Res[]; pts: number; at: number }
export interface Game {
  secret: string; rack: Tile[]
  /** premium squares, one row of five per play (6 rows): scattered at random across the whole board, so each row differs */
  pm: Premium[][]
  guesses: Guess[]; cur: number[]
  score: number; over: boolean; won: boolean
  message: string; tone: '' | 'good' | 'bad'
  /** hints taken (letter reveals, paid); `clue` is the free hint the puzzle starts with (null when this round's difficulty takes it away) */
  hints: number; clue: string | null; reveals: number[]
  /** 0 = round 1. Each round is harder, see difficulty() */
  level: number
  maxPlays: number; maxHints: number; hintCost: number
  /** a word that is not in the list was tried: pressing PLAY again plays it as a 0-point probe (it still gives the colours) */
  pending: string | null
  /** when the last rejected word was tried (the board shakes the row) */
  rejectedAt: number
}

/**
 * What a round asks of you. Round 1 (level 0) is the gentle one; every round after it tightens a screw:
 *  - a bigger rack (up to +3 tiles), and from level 2 some of the extra tiles are COPIES of the secret's letters, so "this letter is in the word" stops being a giveaway
 *  - fewer plays (6 → 5 at level 2 → 4 at level 4)
 *  - hints cost more (20, 30, 40 … 60) and there are fewer of them (2 → 1 at level 3 → none at level 6)
 *  - the free hint shrinks: the full clue (levels 0–2), just the first letter (3–5), nothing (6+)
 * Level = round − 1.
 */
export function difficulty(level: number) {
  const d = Math.max(0, Math.floor(level))
  return {
    extraDecoys: Math.min(d, 3),
    lookalikes: d >= 2 ? Math.min(d - 1, 3) : 0,
    maxPlays: d < 2 ? 6 : d < 4 ? 5 : 4,
    maxHints: d < 3 ? 2 : d < 6 ? 1 : 0,
    hintCost: Math.min(20 + 10 * d, 60),
    freeHint: (d < 3 ? 'full' : d < 6 ? 'letter' : 'none') as 'full' | 'letter' | 'none',
  }
}

export function rngFrom(str: string): () => number {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  let a = h >>> 0
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function shuffled<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** `forcedSecret`: use this 5-letter word (e.g. one taken from today's headlines) instead of drawing from the built-in list */
/** Every square draws its own premium (about 4 in 10 get one); at most one DW per row, since two would quadruple a word. */
export function premiumBoard(r: () => number, rows = MAX_PLAYS): Premium[][] {
  return Array.from({ length: rows }, () => {
    let dw = false
    return Array.from({ length: 5 }, (): Premium => {
      const x = r()
      if (x < 0.60) return null
      if (x < 0.82) return 'DL'
      if (x < 0.93) return 'TL'
      if (dw) return 'DL'
      dw = true; return 'DW'
    })
  })
}

/** `opts.rows`: how many rows of premium squares to lay out (default: one per play; tilewise3's falling well has more) */
export function newGame(seed: string, decoys = 5, forcedSecret?: string, level = 0, opts: { rows?: number } = {}): Game {
  const dif = difficulty(level)
  const r = rngFrom(seed + '|' + decoys + '|' + dif.extraDecoys)
  const drawn = ANSWERS[Math.floor(r() * ANSWERS.length)]
  const secret = forcedSecret && /^[a-z]{5}$/.test(forcedSecret) ? forcedSecret : drawn
  const extra: string[] = []
  while (extra.length < decoys + dif.extraDecoys) extra.push(BAG[Math.floor(r() * BAG.length)])
  for (let i = 0; i < dif.lookalikes; i++) extra[i] = secret[Math.floor(r() * 5)]     // extra copies of the secret's own letters
  const rack = shuffled([...secret, ...extra], r).map((ch, id) => ({ id, ch }))
  const pm = premiumBoard(r, opts.rows)
  const clue = dif.freeHint === 'full' ? clueFor(secret) : dif.freeHint === 'letter' ? `It starts with ${secret[0].toUpperCase()}.` : null
  return {
    secret, rack, pm, guesses: [], cur: [], score: 0, over: false, won: false,
    message: clue ? 'Spell a 5-letter word. Free hint below.' : 'Spell a 5-letter word.', tone: '',
    hints: 0, clue, reveals: [], level, maxPlays: dif.maxPlays, maxHints: dif.maxHints, hintCost: dif.hintCost, pending: null, rejectedAt: -1e9,
  }
}

export const tileById = (g: Game, id: number) => g.rack.find((t) => t.id === id)!
export const curWord = (g: Game) => g.cur.map((id) => tileById(g, id).ch).join('')

export function evaluate(guess: string, secret: string): Res[] {
  const res: Res[] = Array(5).fill('miss'); const left: Record<string, number> = {}
  for (let i = 0; i < 5; i++) { if (guess[i] === secret[i]) res[i] = 'hit'; else left[secret[i]] = (left[secret[i]] || 0) + 1 }
  for (let i = 0; i < 5; i++) if (res[i] !== 'hit' && left[guess[i]] > 0) { res[i] = 'near'; left[guess[i]]-- }
  return res
}

export function scoreWord(w: string, pm: Premium[]): number {
  let sum = 0, dw = false
  for (let i = 0; i < 5; i++) {
    let v = PTS[w[i]]
    if (pm[i] === 'DL') v *= 2
    if (pm[i] === 'TL') v *= 3
    if (pm[i] === 'DW') dw = true
    sum += v
  }
  return dw ? sum * 2 : sum
}

/** per letter: best result seen; 'miss' only when the letter is certainly not in the secret */
export function letterStatus(g: Game): Record<string, Res> {
  const st: Record<string, Res> = {}; const rank = { miss: 0, near: 1, hit: 2 }
  for (const gu of g.guesses) for (let i = 0; i < 5; i++) {
    const c = gu.word[i], r = gu.res[i]
    if (r === 'miss') { if (!g.secret.includes(c) && !(c in st)) st[c] = 'miss' }
    else if (!(c in st) || rank[r] > rank[st[c]]) st[c] = r
  }
  return st
}

export function addTile(g: Game, id: number) {
  if (g.over || g.cur.length >= 5 || g.cur.includes(id)) return
  g.cur.push(id); g.message = ''; g.tone = ''; g.pending = null
}
export function addLetter(g: Game, ch: string) {
  const t = g.rack.find((t) => t.ch === ch && !g.cur.includes(t.id)); if (t) addTile(g, t.id)
}
export function undo(g: Game) { g.cur.pop(); g.message = ''; g.tone = ''; g.pending = null }
export function clear(g: Game) { g.cur = []; g.message = ''; g.tone = ''; g.pending = null }
export function shuffleRack(g: Game) { g.rack = shuffled(g.rack, Math.random) }

/**
 * Play the current five tiles. A word that is not in the list is NOT silently stuck on the row: the first PLAY rejects it (the row shakes, the message says
 * what to do) and remembers it; PLAY again on the same tiles plays it as a PROBE — it still costs a play and still shows the colours, but scores 0.
 * The word scores on the premium squares of `row` (default: the next row down the board; tilewise3 passes the row the falling word is in). Returns the Guess, or null when nothing was played.
 */
export function play(g: Game, now: number, row = g.guesses.length): Guess | null {
  if (g.over || g.cur.length !== 5) return null
  const w = curWord(g)
  const real = VALID.has(w)
  if (!real && g.pending !== w) {
    g.pending = w; g.rejectedAt = now; g.tone = 'bad'
    g.message = `${w.toUpperCase()} isn't a word. PLAY again to try it anyway (0 points), or CLEAR.`
    return null
  }
  const gu: Guess = { word: w, res: evaluate(w, g.secret), pts: real ? scoreWord(w, g.pm[row]) : 0, at: now }
  g.guesses.push(gu); g.score += gu.pts; g.cur = []; g.pending = null
  const left = g.maxPlays - g.guesses.length
  if (w === g.secret) {
    const bonus = 30 * left; g.score += bonus; g.over = g.won = true; g.tone = 'good'
    g.message = `Solved! ${gu.pts}${bonus ? ` + ${bonus} for plays to spare` : ''}.`
  } else if (left === 0) { g.over = true; g.tone = 'bad'; g.message = `Out of plays. It was ${g.secret.toUpperCase()}.` }
  else { g.message = `${w.toUpperCase()} ${real ? `scores ${gu.pts}` : 'was a probe: 0 points'}. ${left} play${left > 1 ? 's' : ''} left.`; g.tone = '' }
  return gu
}

/** the written clue every puzzle starts with, free; words without one (e.g. from a headline) get their first letter */
export const clueFor = (word: string) => CLUES[word] ?? `It starts with ${word[0].toUpperCase()}.`

/**
 * HINT reveals one letter of the secret in its spot. What it costs and how many you get depend on the round (difficulty()). The deduction is real:
 * the score can go below zero. Returns what was revealed, or null (and a message) when there are no hints left.
 */
export function hint(g: Game): { pos: number; letter: string; cost: number } | null {
  if (g.over) return null
  if (g.hints >= g.maxHints) { g.message = g.maxHints ? 'No more hints for this puzzle.' : 'No hints at this level.'; g.tone = 'bad'; return null }
  const open = [0, 1, 2, 3, 4].filter((i) => !g.reveals.includes(i))
  const pos = open[Math.floor(Math.random() * open.length)]; g.reveals.push(pos)
  const cost = g.hintCost
  g.message = `Letter ${pos + 1} is ${g.secret[pos].toUpperCase()} (−${cost} points).`
  g.hints++; g.score -= cost; g.tone = ''
  return { pos, letter: g.secret[pos], cost }
}
