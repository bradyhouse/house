/**
 * The game session behind tilewise2: one game at a time, rounds that get harder, a running total, the plays log, and today's headlines.
 * (The same rules and bookkeeping tilewise.ts has, in a module of their own so the single-panel page does not depend on the multi-panel one.)
 */
import { VALID, addLetter, addTile, clear, hint, newGame, play, rngFrom, shuffleRack, shuffled, undo } from './game'
import type { Game, Guess } from './game'
import { candidates, fetchHeadlines, headlineHint } from './news'
import type { Candidate } from './news'
export type RackAction = { type: 'tile'; id: number } | { type: 'btn'; name: 'play' | 'undo' | 'clear' | 'shuffle' | 'hint' }
import { createPicker } from './stories'
import type { Pick, Picker, Story } from './stories'

export interface LogLine { ts: number | string; level: 'info' | 'warn' | 'error' | 'success' | 'debug'; text: string }
export type RoundEnd = 'won' | 'lost'

export interface Session {
  readonly game: Game
  readonly entries: readonly LogLine[]
  readonly round: number
  /** counts every puzzle STARTED by newPuzzle / restart / the rack's NEW — not the first puzzle, and not the news swapping it before play begins */
  readonly serial: number
  /** points from finished rounds; the running total is banked + game.score */
  readonly banked: number
  readonly stories: readonly string[]
  /** story mode: the story this puzzle's word was drawn from, the sentence it is in, and the word (null: a word-list puzzle) */
  readonly storyInfo: { story: Story; sentence: string; word: string } | null
  readonly story: number
  readonly newsStatus: string
  /** a rack tile, or a rack button (PLAY / UNDO / CLEAR / SHUFFLE / HINT) */
  act(a: RackAction): void
  letter(ch: string): void
  undo(): void
  /** PLAY, or — when the round is over — the next puzzle */
  submit(): void
  /** the clock ran out with the word still unplayed: play what is there (a non-word as a probe) or, with fewer than five tiles, lose the play */
  timeout(row: number): void
  newPuzzle(bank?: boolean): void
  /** round 1, an empty log, a zero total */
  restart(): void
  loadNews(doFetch?: typeof fetch): Promise<void>
}

/** Hooks for variants of the game (tilewise3's falling row): how many premium rows to lay out, which row a play scores on, and extra points after a play. */
export interface SessionOptions {
  rows?: number
  playRow?: () => number
  afterPlay?: (gu: Guess, row: number) => { bonus: number; text: string } | null
  /**
   * STORY MODE: puzzles come from recent news stories: a random word from a random story, a story and a word never used twice until all have been (see
   * stories.ts). `load` fetches the stories; `rng` picks (seed it for tests). Without this the session uses the plain headline list.
   */
  stories?: { load(doFetch?: typeof fetch): Promise<Story[]>; rng?: () => number }
}

export function createSession(q: URLSearchParams, onChange: () => void, onEnd: (e: RoundEnd) => void, onPlay: () => void = () => {}, opts: SessionOptions = {}): Session {
  const decoys = Number(q.get('decoys') ?? 5)
  let seedSource = q.get('seed') ?? new Date().toISOString().slice(0, 10)
  const useNews = q.get('news') === '1' || (q.get('news') !== '0' && !q.has('seed'))
  const dateKey = new Date().toISOString().slice(0, 10)
  let stories: string[] = [], pool: Candidate[] = [], poolAt = 0, story = -1
  let newsStatus = useNews ? 'Loading today’s headlines…' : 'Headlines are off for this fixed puzzle (?seed= / ?news=0).'
  let round = 1, banked = 0, plays = 0, serial = 0
  let entries: LogLine[] = []
  let picker: Picker | null = null, pick: Pick | null = null
  const storyMode = !!opts.stories

  /** story mode: the puzzle for a picked word; its free hint is the story's own sentence with the word blanked */
  function puzzleFromPick(p: Pick | null): Game {
    pick = p
    if (p) { stories = [p.sentence]; story = 0 } else { stories = []; story = -1 }
    const g = newGame(seedSource, decoys, p?.word, Math.max(0, round - 1), { rows: opts.rows })
    if (p && g.level < 3) g.clue = headlineHint(p.sentence, p.word) || g.clue
    return g
  }

  function puzzleFrom(c: Candidate | undefined): Game {
    story = c ? c.story : -1
    const g = newGame(seedSource, decoys, c?.word, Math.max(0, round - 1), { rows: opts.rows })                   // level = round − 1
    if (c && stories[c.story] && g.level < 3) g.clue = headlineHint(stories[c.story], c.word) || g.clue   // the free hint IS the headline, blanked
    return g
  }
  let game = puzzleFrom(undefined)
  const log = (l: LogLine) => { entries = [...entries, l] }

  function newPuzzle(bank = true) {
    seedSource = `${Date.now()}-${Math.random()}`
    if (bank) banked += game.score
    round++; plays = 0; serial++
    game = storyMode ? puzzleFromPick(picker?.next() ?? null) : puzzleFrom(pool.length ? pool[poolAt++ % pool.length] : undefined)
    log({ ts: '··', level: 'debug', text: `—— round ${round} ——` })
    onChange()
  }

  function submit() {
    if (game.over) { newPuzzle(); return }
    const row = opts.playRow?.() ?? game.guesses.length
    const gu: Guess | null = play(game, performance.now(), row)
    if (gu) {
      plays++
      const probe = gu.pts === 0 && !VALID.has(gu.word)
      log({ ts: plays, level: game.won ? 'success' : game.over ? 'error' : probe ? 'warn' : 'info', text: `${gu.word.toUpperCase()}  ${probe ? 'probe  0' : '+' + gu.pts}   ${gu.res.map((r) => (r === 'hit' ? '■' : r === 'near' ? '◧' : '□')).join('')}` })
      const extra = opts.afterPlay?.(gu, row)
      if (extra && extra.bonus) { game.score += extra.bonus; log({ ts: 'drop', level: 'success', text: extra.text }) }
      if (game.over && story >= 0) log({ ts: plays, level: 'info', text: `${game.secret.toUpperCase()} — ${stories[story]}` })
      onPlay()
      if (game.over) onEnd(game.won ? 'won' : 'lost')
    }
    onChange()
  }

  const self: Session = {
    get game() { return game }, get entries() { return entries }, get round() { return round }, get serial() { return serial }, get banked() { return banked },
    get stories() { return stories }, get story() { return story }, get storyInfo() { return pick ? { story: pick.story, sentence: pick.sentence, word: pick.word } : null }, get newsStatus() { return newsStatus },
    act(a) {
      if (a.type === 'tile') addTile(game, a.id)
      else if (a.name === 'play') return submit()
      else if (a.name === 'undo') undo(game)
      else if (a.name === 'clear') clear(game)
      else if (a.name === 'hint') {
        const h = hint(game)
        if (h) log({ ts: 'hint', level: 'warn', text: `HINT  letter ${h.pos + 1} is ${h.letter.toUpperCase()}   −${h.cost}` })
      } else shuffleRack(game)
      onChange()
    },
    letter(ch) { if (!game.over) { addLetter(game, ch); onChange() } },
    undo() { undo(game); onChange() },
    submit,
    timeout(row) {
      if (game.over) return
      const g = game
      if (g.cur.length === 5) {
        const w = g.cur.map((id) => g.rack.find((t) => t.id === id)!.ch).join('')
        if (!VALID.has(w)) g.pending = w                                    // too late to ask twice: it goes in as a probe
        submit(); return
      }
      // fewer than five tiles: the row lands empty. It costs a play, scores nothing and shows nothing.
      g.cur = []; g.pending = null
      g.guesses.push({ word: '·····', res: ['miss', 'miss', 'miss', 'miss', 'miss'], pts: 0, at: performance.now() }); plays++
      log({ ts: plays, level: 'warn', text: `too slow  row ${row + 1} landed empty` })
      const left = g.maxPlays - g.guesses.length
      if (left <= 0) { g.over = true; g.tone = 'bad'; g.message = `Out of plays. It was ${g.secret.toUpperCase()}.`; if (story >= 0) log({ ts: plays, level: 'info', text: `${g.secret.toUpperCase()} — ${stories[story]}` }); onEnd('lost') }
      else { g.message = `Too slow: the row landed empty. ${left} play${left > 1 ? 's' : ''} left.`; g.tone = 'bad' }
      onChange()
    },
    newPuzzle,
    restart() { entries = []; round = 0; poolAt = 0; banked = 0; newPuzzle(false) },
    async loadNews(doFetch?: typeof fetch) {
      if (storyMode) {
        try {
          const all = await opts.stories!.load(doFetch)
          picker = createPicker(all, VALID, opts.stories!.rng ?? Math.random)
          newsStatus = ''
          if (!game.guesses.length && !game.cur.length && !game.hints) game = puzzleFromPick(picker.next())     // the first puzzle, if play has not begun
        } catch (e) {
          newsStatus = 'Couldn’t reach the news — playing with the built-in word list.'; picker = null
          console.info('tilewise: stories unavailable', e)
        }
        onChange(); return
      }
      try {
        stories = await fetchHeadlines(new Date(), 4500, doFetch)
        pool = shuffled(candidates(stories, VALID), rngFrom(`news|${dateKey}`))
        newsStatus = ''
        if (!pool.length) { newsStatus = 'No usable words in today’s headlines — playing with the built-in word list.'; stories = [] }
        else if (!game.guesses.length && !game.cur.length && !game.hints) game = puzzleFrom(pool[poolAt++ % pool.length])
      } catch (e) {
        newsStatus = 'Couldn’t reach today’s headlines — playing with the built-in word list.'; stories = []
        console.info('tilewise2: headlines unavailable', e)
      }
      onChange()
    },
  }
  if (useNews) void self.loadNews()
  return self
}
