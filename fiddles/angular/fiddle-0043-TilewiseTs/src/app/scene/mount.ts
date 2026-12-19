/**
 * Tilewise · Drop on cathode's 3D stage, as a framework-free scene you MOUNT into any element. React, Next, Vue and Angular each host it the same way:
 * `const scene = mountTilewise(el, { onMaxedChange })` when the component mounts, `scene.dispose()` when it unmounts. Everything else (the stage, the
 * falling-row clock, the news stories, the keyboard) lives in here and is identical in all four fiddles.
 *
 * THE FLOW: the page opens on the Rules (START) -> the News page with the story the secret word came from (PLAY) -> the falling well. Every new round
 * opens on that story again; the clock only runs once you press PLAY. Query: ?tick=<ms per row> (default 3000; 0 = practice) · ?seed ?decoys ?news=0|1
 * ?curv ?winms ?float=0 ?skip=1 (straight to the well).
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CathodeStage3D } from '@hetalhouse/cathode/stage'
import type { StageControls } from '@hetalhouse/cathode/stage'
import { BG, FLOOR_Y, createBackdrop } from './tilewise/backdrop'
import { PAGES, deckContent } from './tilewise2/deck'
import type { MenuCommand } from './tilewise2/deck'
import { createSession } from './tilewise2/session'
import { fetchStories } from './tilewise/stories'
import { ANSWERS, VALID, difficulty, rngFrom, scoreWord } from './tilewise/game'
import { DROP_PER_ROW, WELL_ROWS, createDrop, tickFor } from './tilewise3/drop'
import { WELL_H, drawWell, wellAnimating } from './tilewise3/well'
import { drawDropRules } from './tilewise3/rules'
import { drawStoryCard } from './tilewise4/storyCard'

export interface SceneOptions {
  /** defaults to the page's own query string */
  query?: URLSearchParams
  /** the panel was maximized / restored: a host can hide its own hint line while the panel owns the screen */
  onMaxedChange?: (maxed: boolean) => void
}
export interface Scene { dispose(): void; readonly hook: Record<string, unknown> }

const FRAME = '#7a3fd0'
const DECK_HEIGHT = 840

export function mountTilewise(container: HTMLElement, opts: SceneOptions = {}): Scene {
  const q = opts.query ?? new URLSearchParams(location.search)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  /** "app mode": a phone or any touch-first screen. Decided once at mount. */
  const appMode = matchMedia('(max-width: 720px), (pointer: coarse)').matches
  const curvature = Number(q.get('curv') ?? (appMode ? 0 : 10))
  const WIN_MS = Number(q.get('winms') ?? 3200)
  const floating = !appMode && !reduceMotion && q.get('float') !== '0'
  const TICK = Number(q.get('tick') ?? 3000)
  let disposed = false
  const timers = new Set<ReturnType<typeof setTimeout>>()

  const stage = new CathodeStage3D({
    container,
    controls: (camera, el) => {
      const c = new OrbitControls(camera, el)
      c.enableRotate = false; c.enablePan = false; c.zoomToCursor = false      // one panel, always centred: zoom about the screen centre, never toward the cursor
      c.minDistance = 0.9; c.maxDistance = 14; c.zoomSpeed = 0.8               // minDistance must stay <= 1 (the stage keeps its target 1 unit ahead)
      return c as unknown as StageControls
    },
    cameraPosition: [0, 0, 5.5],
    background: BG,
    onPanelControl: (_id, control) => { if (control === 'maximize') toggleMax() },
    onPanelActivate: () => toggleMax(),                                         // double-click the title bar
    barStyle: 'cockpit',
    barColors: {
      bg: '#10062a', bgFocused: '#1a0b3d', line: '#4a2b86', lineFocused: '#ff5ccb', text: '#b79bff', textFocused: '#f2e9ff',
      box: '#4a2b86', boxFocused: '#7a3fd0', accent: '#ff5ccb', accentText: '#fff0fb', title: '#ff9ee6', titleFocused: '#ffd0f4',
    },
  })
  const backdrop = createBackdrop(stage.scene, { reduceMotion })

  // ── the game ────────────────────────────────────────────────────────────────────────────────────
  const session = createSession(q, onChange, onEnd, () => backdrop.pulse(), {
    rows: WELL_ROWS,
    stories: { load: (f) => fetchStories({ doFetch: f }), rng: q.has('seed') ? rngFrom('stories|' + q.get('seed')) : Math.random },   // latest news stories; a random word from a random story, none used twice
    playRow: () => drop.row,                                                   // a word scores on the row it is in
    afterPlay: (gu, row) => {
      if (gu.pts === 0 || !(TICK > 0)) return null                             // probes earn no bonus, and neither does practice mode (nothing falls)
      const free = WELL_ROWS - (session.game.guesses.length - 1), left = Math.max(0, free - 1 - row)
      return left ? { bonus: left * DROP_PER_ROW, text: `DROP  ${left} row${left > 1 ? 's' : ''} to spare  +${left * DROP_PER_ROW}` } : null
    },
  })
  const drop = createDrop(() => session.game, TICK, (row) => session.timeout(row))
  const deck = deckContent(session, {
    onRack: (a) => { if (!deck.popup) session.act(a) },
    onMenu: (cmd) => command(cmd),
    onAgain: () => { session.newPuzzle() },                                    // onChange opens the briefing
    onCta: (k) => { if (k === 'start') { deck.goto(3); deck.setCta('play') } else { deck.setCta(null); deck.goto(0) } },
    onZoom: (dy) => zoomBy(dy),
  }, {
    height: DECK_HEIGHT,
    play: { height: WELL_H, draw: (ctx, now, glow) => drawWell(ctx, session.game, drop, now, glow), animating: () => wellAnimating(session.game, drop, performance.now()) },
    news: (ctx, sess, h) => drawStoryCard(ctx, sess, h),                       // the News page is ONE story card, not a list
    rules: (ctx) => { drawDropRules(ctx, true) },                              // the compact text: the START button sits at the foot of this page
  })
  let lastSerial = 0
  function onChange() {
    if (session.serial !== lastSerial) { lastSerial = session.serial; briefing() }         // a puzzle was just started: show its story first
    if (!session.game.over && deck.popup === 'result') deck.close()            // a new puzzle started under an open result card
    if (!session.game.over) backdrop.warp(false)
    deck.redraw()
  }
  function onEnd(e: 'won' | 'lost') {
    const g = session.game
    if (e === 'won') backdrop.warp(true)
    const t = setTimeout(() => {
      timers.delete(t)
      if (disposed || session.game !== g) return                               // unmounted, or NEW was pressed first
      backdrop.warp(false); deck.goto(0, true); deck.open('result')
    }, e === 'won' ? WIN_MS : 900)
    timers.add(t)
  }
  const PAGE_OF: Record<string, number> = Object.fromEntries(PAGES.map((p, i) => [p.id, i]))
  /** a puzzle has started: open on the News page, where the headline it came from is shown with the word blanked, and wait for PLAY */
  function briefing() { deck.close(); deck.setCta('play'); deck.goto(3, true) }
  function command(cmd: MenuCommand) {
    if (cmd === 'view') frame()
    else if (cmd === 'maximize') toggleMax()
    else if (cmd === 'new') session.newPuzzle()
    else if (cmd === 'restart') session.restart()
    else deck.goto(PAGE_OF[cmd])
  }

  // ── the panel in the grid space ─────────────────────────────────────────────────────────────────
  stage.addPanel({ id: 'deck', title: 'Tilewise · Drop', content: deck, position: [0, 0.05, 0], look: { curvature }, border: appMode ? false : FRAME, controls: ['maximize'], movable: false })
  const panel = stage.panels.get('deck')!
  /** Maximize: the panel fills the screen; again (or Esc) goes back to where the camera was. */
  let maxed: { back: ReturnType<typeof stage.getCameraPose> } | null = null
  const setMaxed = (m: typeof maxed) => { const was = !!maxed; maxed = m; if (was !== !!m) opts.onMaxedChange?.(!!m) }
  function toggleMax() {
    if (maxed) { const b = maxed.back; setMaxed(null); void stage.flyTo(b, 700); return }
    const p = stage.framePose(['deck'], { margin: 0.02 }); if (!p) return
    const back = stage.getCameraPose(); setMaxed({ back }); void stage.flyTo(p, 700)
  }
  /** the wheel over the panel itself (the stage hands it to the panel, so the camera's own zoom never sees it): dolly toward / away from the panel's centre, staying centred */
  function zoomBy(deltaY: number) {
    const c = stage.camera.position, d = c.z - panel.group.position.z            // the camera looks straight at the panel, so dolly along that axis only
    const z = panel.group.position.z + Math.min(14, Math.max(1.3, d * Math.exp(deltaY * 0.0012)))
    setMaxed(null); stage.setCameraPose({ position: [c.x, c.y, z], target: [c.x, c.y, z - 1] })
  }
  const frame = () => {
    setMaxed(null)
    const p = stage.framePose(['deck'], { margin: appMode ? 0.02 : 0.22 }); if (p) void stage.flyTo(p, 800)
  }
  frame()
  // the page opens on the Rules with a START button; ?skip=1 goes straight to the well (for development and tests)
  if (q.get('skip') !== '1') { deck.goto(4, true); deck.setCta('start') }

  // a pink glow on the grid floor under the floating phone (wide screens only)
  let glow: THREE.Mesh | null = null
  if (!appMode) {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const x = c.getContext('2d')!, gr = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, 'rgba(255,92,203,0.9)'); gr.addColorStop(0.45, 'rgba(255,92,203,0.25)'); gr.addColorStop(1, 'rgba(255,92,203,0)')
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128)
    glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.55 }))
    glow.position.set(0, FLOOR_Y + 0.02, 0); stage.scene.add(glow)
  }

  let lastT = performance.now(), raf = 0
  const tick = (t: number) => {
    if (disposed) return
    const dt = t - lastT
    backdrop.update(Math.min(0.05, dt / 1000)); lastT = t
    if (deck.page === 0 && deck.cta) deck.setCta(null)                                            // you got to the well another way (menu, dots, Esc): nothing left to press
    drop.update(dt, deck.page === 0 && !deck.popup && !document.hidden && !session.game.over)   // the row only falls while you are looking at it
    if (floating) panel.group.rotation.y = Math.sin(t / 1000 * 0.3) * 0.035                      // a very slow sway, like something hung in space; no bobbing, so nothing shimmers
    stage.invalidate(); raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  // ── keys ────────────────────────────────────────────────────────────────────────────────────────
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (deck.popup) {
      if (e.key === 'Escape') deck.close()
      else if (e.key === 'Enter' && deck.popup === 'result') { e.preventDefault(); session.newPuzzle(); deck.close() }
      return
    }
    if (e.key === 'Enter' && deck.pressCta()) { e.preventDefault(); return }                      // Enter presses START / PLAY
    if (e.key === 'Escape') { if (maxed) toggleMax(); else if (deck.page !== 0) deck.goto(0); else frame() }
    else if (e.key === 'ArrowRight') deck.next()
    else if (e.key === 'ArrowLeft') deck.prev()
    else if (deck.page !== 0) return
    else if (e.key === 'Enter') { e.preventDefault(); session.submit() }
    else if (e.key === 'Backspace') session.undo()
    else if (/^[a-z]$/i.test(e.key)) session.letter(e.key.toLowerCase())
  }
  window.addEventListener('keydown', onKey)

  const hook: Record<string, unknown> = {
    stage, deck, session, drop, backdrop, appMode, frame, command, panel, toggleMax, zoomBy,
    get maxed() { return !!maxed }, get warping() { return backdrop.warping },
    rules: { VALID, answers: ANSWERS, difficulty, tickFor, WELL_ROWS, DROP_PER_ROW, scoreWord },
  }
  ;(window as unknown as Record<string, unknown>).__tilewise = hook

  return {
    hook,
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear()
      window.removeEventListener('keydown', onKey)
      if (glow) { glow.geometry.dispose(); (glow.material as THREE.Material).dispose(); stage.scene.remove(glow) }
      backdrop.dispose(); stage.dispose()
      if ((window as unknown as Record<string, unknown>).__tilewise === hook) delete (window as unknown as Record<string, unknown>).__tilewise
    },
  }
}
