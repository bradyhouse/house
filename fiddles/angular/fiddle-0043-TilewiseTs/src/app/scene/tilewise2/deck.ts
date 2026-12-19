/**
 * The tilewise2 panel: ONE vertical panel that holds the whole app. A header (score chip, round, menu), a page area, and a bottom bar with back / forward and page dots.
 * The pages — Play (board + rack), Score, Plays, In the news, Rules — slide past inside the panel; pop-ups (the menu, the end of a round) are cards drawn over it.
 * Nothing leaves the panel's edges. It is one canvas surface; this file draws it and does its own hit-testing.
 */
import { CathodeSurface } from '@hetalhouse/cathode/stage'
import { surfaceContent } from '@hetalhouse/cathode/stage'
import type { PanelContent } from '@hetalhouse/cathode/stage'
import { BOARD_H, boardAnimating, drawBoard } from '../tilewise/board'
import { drawHelp } from '../tilewise/help'
import { drawNews } from '../tilewise/newsPanel'
import { drawRack, hitRack, rackKey } from '../tilewise/rack'
import type { RackAction } from '../tilewise/rack'
import { difficulty } from '../tilewise/game'
import { C, FONT, clearTo, drawTile, rrect } from '../tilewise/paint'
import type { Session } from './session'

export const DECK_W = 360, DECK_H = 800
const HEAD = 56, NAV = 52, PX = 8
const SLIDE_MS = 240

export const PAGES = [
  { id: 'play', label: 'PLAY' }, { id: 'score', label: 'SCORE' }, { id: 'plays', label: 'PLAYS' }, { id: 'news', label: 'IN THE NEWS' }, { id: 'rules', label: 'RULES' },
] as const
export type PageId = typeof PAGES[number]['id']
export type Popup = 'menu' | 'result' | null
export type MenuCommand = 'play' | 'score' | 'plays' | 'news' | 'rules' | 'new' | 'restart' | 'view' | 'maximize'
export interface DeckHost {
  onRack(a: RackAction): void
  onMenu(cmd: MenuCommand): void
  /** the result pop-up's PLAY AGAIN */
  onAgain(): void
  /** the wheel over the panel: zoom the camera (the stage gives panel-hovered wheel events to the panel, not to the camera) */
  onZoom(deltaY: number): void
  /** the big START / PLAY button (see Deck.setCta) was pressed */
  onCta?(kind: 'start' | 'play'): void
}
export const MENU_ITEMS: { cmd: MenuCommand; label: string; gap?: boolean }[] = [
  { cmd: 'play', label: 'Play' }, { cmd: 'score', label: 'Score' }, { cmd: 'plays', label: 'Plays' }, { cmd: 'news', label: 'In the news' }, { cmd: 'rules', label: 'Rules' },
  { cmd: 'maximize', label: 'Maximize', gap: true }, { cmd: 'view', label: 'Reset view' }, { cmd: 'new', label: 'New puzzle' }, { cmd: 'restart', label: 'Restart game' },
]

interface Region { id: string; x: number; y: number; w: number; h: number }
const inside = (r: Region, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

export type Cta = 'start' | 'play' | null

export interface Deck extends PanelContent {
  redraw(): void
  /** a big button at the foot of one page: START on the Rules page, PLAY on the News page. The host sets it and clears it. */
  readonly cta: Cta
  setCta(k: Cta): void
  /** press it from the keyboard; true when it was showing (and fired) */
  pressCta(): boolean
  readonly page: number
  readonly popup: Popup
  goto(i: number, instant?: boolean): void
  next(): void
  prev(): void
  open(p: Exclude<Popup, null>): void
  close(): void
}

/** Variants of the panel (tilewise3): a taller panel, a different top half of the Play page, different rules text. */
export interface DeckOptions {
  height?: number
  play?: { height: number; draw(ctx: CanvasRenderingContext2D, now: number, glow: boolean): void; animating?(): boolean }
  rules?: (ctx: CanvasRenderingContext2D) => void
  /** the News page (default: the list of headlines); `H` is the height available */
  news?: (ctx: CanvasRenderingContext2D, s: Session, H: number) => void
}

export function deckContent(s: Session, host: DeckHost, opts: DeckOptions = {}): Deck {
  const DECK_HH = opts.height ?? DECK_H, PAGE_H = DECK_HH - HEAD - NAV, TOP_H = opts.play?.height ?? BOARD_H
  let invalidate = () => {}, raf = 0
  let page = 0, popup: Popup = null, hover: string | null = null
  let cta: Cta = null
  const CTA_PAGE = { start: 4, play: 3 } as const                          // START lives on Rules, PLAY on In the news
  const ctaRect = { x: 24, y: PAGE_H - 68, w: DECK_W - 48, h: 52 }       // in page coordinates
  let anim: { from: number; to: number; t0: number } | null = null

  // ── regions (what can be pressed right now) ────────────────────────────────────────────────────
  const menuCard = { x: DECK_W - 232, y: HEAD - 2, w: 224, h: MENU_ITEMS.length * 44 + 16 }
  const resultCard = { x: 24, y: 170, w: DECK_W - 48, h: 340 }
  function regions(): Region[] {
    if (popup === 'menu') {
      return MENU_ITEMS.map((m, i): Region => ({ id: 'm:' + m.cmd, x: menuCard.x + 6, y: menuCard.y + 8 + i * 44 + (m.gap ? 0 : 0), w: menuCard.w - 12, h: 44 }))
    }
    if (popup === 'result') return [
      { id: 'r:again', x: resultCard.x + 16, y: resultCard.y + resultCard.h - 64, w: resultCard.w - 32 - 96, h: 48 },
      { id: 'r:close', x: resultCard.x + resultCard.w - 16 - 88, y: resultCard.y + resultCard.h - 64, w: 88, h: 48 },
    ]
    const r: Region[] = [
      { id: 'chip', x: 10, y: 8, w: 150, h: 40 }, { id: 'menu', x: DECK_W - 54, y: 8, w: 46, h: 40 },
      { id: 'prev', x: 10, y: HEAD + PAGE_H + 6, w: 64, h: 40 }, { id: 'next', x: DECK_W - 74, y: HEAD + PAGE_H + 6, w: 64, h: 40 },
    ]
    PAGES.forEach((_, i) => r.push({ id: 'dot:' + i, x: DECK_W / 2 - PAGES.length * 14 + i * 28, y: HEAD + PAGE_H + 28, w: 28, h: 22 }))
    if (cta && page === CTA_PAGE[cta] && !anim) r.push({ id: 'cta', x: ctaRect.x, y: HEAD + ctaRect.y, w: ctaRect.w, h: ctaRect.h })
    if (page === 1) r.push({ id: 'b:new', x: 24, y: HEAD + PAGE_H - 116, w: DECK_W - 48, h: 44 }, { id: 'b:restart', x: 24, y: HEAD + PAGE_H - 60, w: DECK_W - 48, h: 44 })
    return r
  }
  const rackY = HEAD + TOP_H
  /** what is under (x, y): a region id, or `rack:<key>` */
  function hit(x: number, y: number): { id: string; rack?: RackAction } | null {
    for (const r of regions()) if (inside(r, x, y)) return { id: r.id }
    if (popup === 'menu' && !inside({ id: '', ...menuCard }, x, y)) return { id: 'backdrop' }
    if (popup) return null
    if (page === 0 && !anim) { const a = hitRack(s.game, x - PX, y - rackY); if (a) return { id: 'rack:' + rackKey(a), rack: a } }
    return null
  }

  // ── drawing ───────────────────────────────────────────────────────────────────────────────────
  const btn = (ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, label: string, o: { primary?: boolean; hot?: boolean; dim?: boolean } = {}) => {
    ctx.globalAlpha = o.dim ? 0.35 : 1
    ctx.fillStyle = o.primary ? (o.hot ? '#f8e8c4' : C.wood) : o.hot ? '#4a2d8c' : '#2e1a63'; rrect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill()
    ctx.fillStyle = o.primary ? C.ink : C.text; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1); ctx.globalAlpha = 1
  }
  const arrow = (ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: -1 | 1) => {
    ctx.strokeStyle = C.text; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(cx - dir * 5, cy - 9); ctx.lineTo(cx + dir * 5, cy); ctx.lineTo(cx - dir * 5, cy + 9); ctx.stroke()
  }
  const wrap = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
    const out: string[] = []; let line = ''
    for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t }
    if (line) out.push(line); return out
  }

  function drawHeader(ctx: CanvasRenderingContext2D) {
    const g = s.game, h = hover
    ctx.fillStyle = h === 'chip' ? '#2a1860' : '#1e1042'; rrect(ctx, 10, 8, 150, 40, 12); ctx.fill()
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = C.dim; ctx.font = `700 9px ${FONT}`; ctx.fillText('SCORE', 20, 21)
    ctx.fillStyle = g.score < 0 ? C.bad : g.won ? C.good : '#ffd0f4'; ctx.font = `800 24px ${FONT}`; ctx.fillText(String(g.score), 20, 43)
    ctx.fillStyle = C.text; ctx.font = `700 12px ${FONT}`; ctx.fillText(`ROUND ${s.round}`, 90, 25)
    ctx.fillStyle = C.dim; ctx.font = `500 11px ${FONT}`; ctx.fillText(`Total ${s.banked + g.score}`, 90, 41)
    ctx.fillStyle = C.dim; ctx.font = `500 11px ${FONT}`; ctx.textAlign = 'right'
    ctx.fillText(`Play ${Math.min(g.guesses.length + (g.over ? 0 : 1), g.maxPlays)} of ${g.maxPlays}`, DECK_W - 64, 31)
    // the menu button: three dots
    ctx.fillStyle = h === 'menu' || popup === 'menu' ? '#4a2d8c' : '#2e1a63'; rrect(ctx, DECK_W - 54, 8, 46, 40, 12); ctx.fill()
    ctx.fillStyle = C.text; for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.arc(DECK_W - 31 + dx, 28, 2.6, 0, 7); ctx.fill() }
  }

  function drawNav(ctx: CanvasRenderingContext2D) {
    const y0 = HEAD + PAGE_H
    ctx.fillStyle = '#0e0720'; ctx.fillRect(0, y0, DECK_W, NAV); ctx.fillStyle = '#2a1850'; ctx.fillRect(0, y0, DECK_W, 1)
    for (const [id, dir] of [['prev', -1], ['next', 1]] as const) {
      const r = regions().find((x) => x.id === id) ?? { x: id === 'prev' ? 10 : DECK_W - 74, y: y0 + 6, w: 64, h: 40 }
      ctx.fillStyle = hover === id ? '#4a2d8c' : '#2e1a63'; rrect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill(); arrow(ctx, r.x + r.w / 2, r.y + r.h / 2, dir)
    }
    ctx.fillStyle = C.text; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    ctx.fillText(PAGES[page].label, DECK_W / 2, y0 + 20)
    PAGES.forEach((_, i) => {
      const cx = DECK_W / 2 - PAGES.length * 14 + i * 28 + 14
      ctx.fillStyle = i === page ? '#ff5ccb' : hover === 'dot:' + i ? '#9d8fc8' : '#4a2b86'; ctx.beginPath(); ctx.arc(cx, y0 + 39, i === page ? 4.5 : 3.5, 0, 7); ctx.fill()
    })
  }

  function drawPage(ctx: CanvasRenderingContext2D, i: number, now: number, glow: boolean) {
    drawPageBody(ctx, i, now, glow)
    if (cta && CTA_PAGE[cta] === i) drawCta(ctx)
  }
  function drawPageBody(ctx: CanvasRenderingContext2D, i: number, now: number, glow: boolean) {
    const g = s.game
    if (i === 0) {
      ctx.save(); ctx.translate(PX, 0); if (opts.play) opts.play.draw(ctx, now, glow); else drawBoard(ctx, g, now, glow); ctx.restore()
      ctx.save(); ctx.translate(PX, TOP_H); drawRack(ctx, g, hover?.startsWith('rack:') ? hover.slice(5) : null); ctx.restore()
    } else if (i === 1) {
      const lvl = g.level, d = difficulty(lvl), n = difficulty(lvl + 1)
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
      ctx.fillStyle = C.dim; ctx.font = `700 11px ${FONT}`; ctx.fillText('SCORE THIS ROUND', 24, 34)
      ctx.fillStyle = g.score < 0 ? C.bad : g.won ? C.good : '#ffd0f4'; ctx.font = `800 72px ${FONT}`; ctx.fillText(String(g.score), 24, 108)
      ctx.fillStyle = C.text; ctx.font = `700 15px ${FONT}`; ctx.fillText(`Total ${s.banked + g.score}  ·  Round ${s.round}`, 24, 140)
      const line = (y: number, a: string, b: string, hot = false) => { ctx.fillStyle = C.dim; ctx.font = `500 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(a, 24, y); ctx.fillStyle = hot ? C.near : C.text; ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(b, DECK_W - 24, y); ctx.textAlign = 'left' }
      ctx.fillStyle = C.wood; ctx.font = `800 12px ${FONT}`; ctx.fillText('THIS ROUND', 24, 184)
      line(208, 'Play', `${Math.min(g.guesses.length + (g.over ? 0 : 1), g.maxPlays)} of ${g.maxPlays}`)
      line(230, 'Hints used', g.maxHints ? `${g.hints} of ${g.maxHints}  (−${g.hintCost} each)` : 'none at this level')
      line(252, 'Rack', `${g.rack.length} tiles`)
      line(274, 'Free hint', d.freeHint === 'full' ? 'full clue' : d.freeHint === 'letter' ? 'first letter' : 'none')
      ctx.fillStyle = C.wood; ctx.font = `800 12px ${FONT}`; ctx.fillText('NEXT ROUND IS HARDER', 24, 322)
      line(346, 'Rack', `${g.rack.length - d.extraDecoys + n.extraDecoys} tiles`, n.extraDecoys > d.extraDecoys)
      line(368, 'Plays', `${n.maxPlays}`, n.maxPlays < d.maxPlays)
      line(390, 'Hints', n.maxHints ? `${n.maxHints} × −${n.hintCost}` : 'none', n.maxHints < d.maxHints || n.hintCost > d.hintCost)
      line(412, 'Free hint', n.freeHint === 'full' ? 'full clue' : n.freeHint === 'letter' ? 'first letter' : 'none', n.freeHint !== d.freeHint)
      const b1 = { x: 24, y: PAGE_H - 116, w: DECK_W - 48, h: 44 }, b2 = { x: 24, y: PAGE_H - 60, w: DECK_W - 48, h: 44 }
      btn(ctx, b1, 'NEW PUZZLE', { primary: true, hot: hover === 'b:new' }); btn(ctx, b2, 'RESTART GAME', { hot: hover === 'b:restart' })
    } else if (i === 2) {
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
      ctx.fillStyle = C.wood; ctx.font = `800 13px ${FONT}`; ctx.fillText('THE PLAYS', 20, 30)
      const rows = Math.floor((PAGE_H - 60) / 20), list = s.entries.slice(-rows)
      if (!list.length) { ctx.fillStyle = C.dim; ctx.font = `500 13px ${FONT}`; ctx.fillText('Nothing yet. Your plays and hints show up here.', 20, 62) }
      list.forEach((e, k) => {
        const y = 62 + k * 20
        ctx.fillStyle = C.dim; ctx.font = `600 11px ${FONT}`; ctx.fillText(typeof e.ts === 'number' ? `#${e.ts}` : e.ts, 20, y)
        ctx.fillStyle = e.level === 'success' ? C.good : e.level === 'error' ? C.bad : e.level === 'warn' ? C.near : e.level === 'debug' ? C.dim : C.text
        ctx.font = `500 13px ${FONT}`; const t = e.text.length > 38 ? e.text.slice(0, 37) + '…' : e.text; ctx.fillText(t, 64, y)
      })
    } else if (i === 3) {
      ctx.save(); ctx.translate(PX, 0)
      const newsH = cta === 'play' ? PAGE_H - 70 : PAGE_H
      if (opts.news) opts.news(ctx, s, newsH)
      else drawNews(ctx, { stories: [...s.stories], story: s.story, secret: g.secret, over: g.over, won: g.won, status: s.newsStatus }, newsH)   // (with the PLAY button showing, the credit line sits above it); ctx.restore()
    } else {
      ctx.save(); ctx.translate(PX, 0); if (opts.rules) opts.rules(ctx); else drawHelp(ctx, false, { start: false }); ctx.restore()
    }
  }

  function drawCta(ctx: CanvasRenderingContext2D) {
    const r = ctaRect, hot = hover === 'cta'
    ctx.fillStyle = hot ? '#f8e8c4' : C.wood; ctx.shadowColor = '#ff5ccb'; ctx.shadowBlur = 14; rrect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.shadowBlur = 0
    ctx.fillStyle = C.ink; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(cta === 'start' ? 'START' : 'PLAY', r.x + r.w / 2, r.y + r.h / 2 + 1)
  }

  function drawPopup(ctx: CanvasRenderingContext2D) {
    if (!popup) return
    ctx.fillStyle = 'rgba(8,3,20,0.62)'; ctx.fillRect(0, 0, DECK_W, DECK_HH)
    if (popup === 'menu') {
      const c = menuCard
      ctx.fillStyle = '#12062a'; rrect(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill(); ctx.strokeStyle = '#7a3fd0'; ctx.lineWidth = 1.5; ctx.stroke()
      MENU_ITEMS.forEach((m, i) => {
        const y = c.y + 8 + i * 44, hot = hover === 'm:' + m.cmd
        if (hot) { ctx.fillStyle = '#2e1a63'; rrect(ctx, c.x + 6, y, c.w - 12, 44, 8); ctx.fill() }
        if (m.gap) { ctx.fillStyle = '#3a2370'; ctx.fillRect(c.x + 14, y, c.w - 28, 1) }
        ctx.fillStyle = C.text; ctx.font = `600 14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(m.label, c.x + 20, y + 23)
        if (m.cmd === PAGES[page].id) { ctx.fillStyle = '#ff5ccb'; ctx.beginPath(); ctx.arc(c.x + c.w - 22, y + 22, 4, 0, 7); ctx.fill() }
      })
    } else {
      const c = resultCard, g = s.game
      ctx.fillStyle = '#12062a'; rrect(ctx, c.x, c.y, c.w, c.h, 18); ctx.fill(); ctx.strokeStyle = g.won ? C.hit : '#ff5ccb'; ctx.lineWidth = 2; ctx.stroke()
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = g.won ? C.good : C.bad; ctx.font = `800 24px ${FONT}`; ctx.fillText(g.won ? 'SOLVED!' : 'OUT OF PLAYS', DECK_W / 2, c.y + 44)
      const ts = 40, tx = DECK_W / 2 - (5 * ts + 4 * 6) / 2
      for (let i = 0; i < 5; i++) drawTile(ctx, tx + i * (ts + 6), c.y + 62, ts, ts, g.secret[i], 1, g.won ? 'hit' : 'near')
      ctx.fillStyle = C.text; ctx.font = `700 15px ${FONT}`; ctx.fillText(`${g.score} points this round`, DECK_W / 2, c.y + 134)
      ctx.fillStyle = C.dim; ctx.font = `500 13px ${FONT}`; ctx.fillText(`Total ${s.banked + g.score} · Round ${s.round}`, DECK_W / 2, c.y + 154)
      if (s.story >= 0 && s.stories[s.story]) {
        ctx.fillStyle = C.wood; ctx.font = `500 12px ${FONT}`; ctx.textAlign = 'left'
        wrap(ctx, s.stories[s.story], c.w - 40).slice(0, 5).forEach((l, k) => ctx.fillText(l, c.x + 20, c.y + 182 + k * 17))
      } else { ctx.fillStyle = C.dim; ctx.font = `500 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(g.won ? 'Nicely done. The next round is harder.' : 'The word is above. Try the next one.', DECK_W / 2, c.y + 190) }
      const [again, close] = regions()
      btn(ctx, again, 'PLAY AGAIN', { primary: true, hot: hover === 'r:again' }); btn(ctx, close, 'CLOSE', { hot: hover === 'r:close' })
    }
  }

  const surface = new CathodeSurface({
    mode: 'world',
    paint: (canvas, { dpr, glow }) => {
      const k = clearTo(canvas, dpr); if (!k) return
      const { ctx } = k, now = performance.now()
      drawHeader(ctx)
      ctx.save(); ctx.beginPath(); ctx.rect(0, HEAD, DECK_W, PAGE_H); ctx.clip(); ctx.translate(0, HEAD)
      if (anim) {
        const k2 = Math.min(1, (now - anim.t0) / SLIDE_MS), e = easeInOut(k2), dir = anim.to > anim.from ? 1 : -1
        ctx.save(); ctx.translate(-dir * e * DECK_W, 0); drawPage(ctx, anim.from, now, glow); ctx.restore()
        ctx.save(); ctx.translate(dir * (1 - e) * DECK_W, 0); drawPage(ctx, anim.to, now, glow); ctx.restore()
        if (k2 >= 1) anim = null
      } else drawPage(ctx, page, now, glow)
      ctx.restore()
      drawNav(ctx)
      drawPopup(ctx)
    },
  })

  // ── motion loop: slides and the board's flips / shakes ──────────────────────────────────────────
  const moving = () => !!anim || (page === 0 && (opts.play?.animating ? opts.play.animating() : boardAnimating(s.game, performance.now())))
  const loop = () => { invalidate(); raf = moving() ? requestAnimationFrame(loop) : 0 }
  const kick = () => { invalidate(); if (!raf && moving()) raf = requestAnimationFrame(loop) }

  const content = surfaceContent(surface, DECK_W, DECK_HH, {
    attach: (fn) => { invalidate = fn },
    dispose: () => { cancelAnimationFrame(raf); invalidate = () => {}; surface.dispose() },
  }) as Deck
  const goto = (i: number, instant = false) => {
    const to = ((i % PAGES.length) + PAGES.length) % PAGES.length
    if (to === page && !anim) return
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { anim = null; page = to } else { anim = { from: page, to, t0: performance.now() }; page = to }
    kick()
  }
  content.goto = goto
  content.next = () => goto(page + 1)
  content.prev = () => goto(page - 1)
  content.open = (p) => { popup = p; kick() }
  content.close = () => { popup = null; kick() }
  content.redraw = kick
  content.setCta = (k) => { cta = k; kick() }
  content.pressCta = () => { if (!cta || popup || page !== CTA_PAGE[cta]) return false; const k = cta; host.onCta?.(k); return true }
  Object.defineProperty(content, 'cta', { get: () => cta })
  Object.defineProperty(content, 'page', { get: () => page })
  Object.defineProperty(content, 'popup', { get: () => popup })

  content.pointer = (e) => {
    if (e.kind === 'wheel') { host.onZoom(e.deltaY); return null }
    if (e.kind === 'leave') { if (hover) { hover = null; kick() } return null }
    if (e.x < 0) return null
    const h = hit(e.x, e.y), id = h?.id ?? null
    if (e.kind === 'move') { if (id !== hover) { hover = id; kick() } return id && id !== 'backdrop' ? 'pointer' : null }
    if (e.kind !== 'click' || !h) return null
    const id2 = h.id
    if (h.rack) { host.onRack(h.rack); return 'pointer' }
    if (id2 === 'backdrop') { content.close(); return null }
    if (id2 === 'cta') { content.pressCta(); return 'pointer' }
    if (id2 === 'chip') { goto(1); return 'pointer' }
    if (id2 === 'menu') { content.open('menu'); return 'pointer' }
    if (id2 === 'prev') { content.prev(); return 'pointer' }
    if (id2 === 'next') { content.next(); return 'pointer' }
    if (id2.startsWith('dot:')) { goto(Number(id2.slice(4))); return 'pointer' }
    if (id2 === 'b:new') { host.onMenu('new'); return 'pointer' }
    if (id2 === 'b:restart') { host.onMenu('restart'); return 'pointer' }
    if (id2.startsWith('m:')) { content.close(); host.onMenu(id2.slice(2) as MenuCommand); return 'pointer' }
    if (id2 === 'r:again') { content.close(); host.onAgain(); return 'pointer' }
    if (id2 === 'r:close') { content.close(); return 'pointer' }
    return null
  }
  return content
}
