import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { drawGauge, type GaugeItem, type GaugeMark, type GaugeMeter } from '@hetalhouse/cathode/core'

export type GaugeTheme = 'phosphor' | 'amber' | 'paper'

export interface CathodeGaugeProps {
  /** −100 … +100: where the needle is GOING. The component animates it there. */
  value: number
  theme?: GaugeTheme
  /** logical (CSS) height in px — the width fills the container */
  height?: number
  min?: number
  max?: number
  leftLabel?: string
  rightLabel?: string
  sideLetters?: [string, string]
  /** the sub-line under the stance, e.g. "3 books · tick 12" */
  sub?: string
  marks?: GaugeMark[]
  meter?: GaugeMeter | null
  caption?: string
  items?: GaugeItem[]
  /** accessible name for the canvas */
  label: string
  testId?: string
}

const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`)
/** "stance" is DERIVED from the value — not state. Anything computable from props shouldn't be stored. */
const stanceOf = (v: number) => (v > 0 ? 'NET LONG' : v < 0 ? 'NET SHORT' : 'FLAT')

/**
 * A React wrapper around Cathode's framework-free `drawGauge`.
 *
 * Cathode draws; React owns the lifecycle. Three things worth reading closely:
 *  1. the needle position lives in a REF — it changes ~60×/s and must not trigger renders;
 *  2. the glide is a requestAnimationFrame loop that STOPS when the needle arrives;
 *  3. the effect returns a cleanup that cancels the frame, so a new target (or unmount) never
 *     leaves an old loop fighting the new one.
 */
export default function CathodeGauge({
  value,
  theme = 'phosphor',
  height = 180,
  min = -100,
  max = 100,
  leftLabel = 'SHORT',
  rightLabel = 'LONG',
  sideLetters = ['S', 'L'],
  sub,
  marks,
  meter,
  caption,
  items = [],
  label,
  testId = 'gauge'
}: CathodeGaugeProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shownRef = useRef(value) // where the needle IS right now (start on target: no sweep on load)
  const frameRef = useRef(0) // the pending animation frame, 0 = idle
  const [width, setWidth] = useState(360)

  // Fill the container. ResizeObserver reports the CSS width; we keep it in state because the
  // canvas must be re-sized (and so cleared and redrawn) when it changes.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(200, Math.floor(entry.contentRect.width))))
    ro.observe(el)
    setWidth(Math.max(200, Math.floor(el.clientWidth)))
    return () => ro.disconnect()
  }, [])

  // Everything `draw` reads, in one place, so the effects below stay short.
  const draw = (shown: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.dataset.shown = shown.toFixed(1) // where the needle really is — handy for tests and for debugging the glide
    drawGauge(canvas, {
      dpr: window.devicePixelRatio || 1,
      theme,
      glow: theme !== 'paper',
      shown,
      value,
      min,
      max,
      readout: signed(Math.round(value)),
      stance: stanceOf(value),
      sub,
      leftLabel,
      rightLabel,
      sideLetters,
      marks,
      meter,
      caption,
      items
    })
  }

  // Size the backing store for retina: pixels = CSS size × devicePixelRatio. drawGauge divides
  // canvas.width by dpr to get back to logical px, so the two must agree. (Setting width/height
  // clears the canvas, hence the immediate redraw.)
  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = Math.round(width * dpr)
    const h = Math.round(height * dpr)
    if (canvas.width !== w) canvas.width = w // only touch the size when it changed: assigning reallocates
    if (canvas.height !== h) canvas.height = h
    draw(shownRef.current) // also redraws on every prop change (theme, items, …) — it's cheap
  })

  // Glide toward `value`. Re-runs only when the target changes.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tick = () => {
      const gap = value - shownRef.current
      if (reduced || Math.abs(gap) < 0.1) {
        shownRef.current = value // arrived: snap, draw the final frame, and STOP asking for frames
        frameRef.current = 0
        draw(value)
        return
      }
      shownRef.current += gap * 0.18 // ease-out: a fixed fraction of the remaining distance
      draw(shownRef.current)
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current) // new target or unmount: cancel the old loop
    // `draw` is rebuilt every render and reads the latest props; only the target should restart the glide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <div ref={wrapRef} className="gauge-wrap">
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        data-testid={testId}
        role="img"
        aria-label={`${label}: ${signed(Math.round(value))}, ${stanceOf(value).toLowerCase()}`}
      />
    </div>
  )
}
