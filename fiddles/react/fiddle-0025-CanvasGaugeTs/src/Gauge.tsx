import { useEffect, useRef } from 'react'

interface GaugeProps {
  /** 0–100 */
  value: number
}

const SIZE = 240

// YOUR WORK. See the README ("Steps") — build this in three passes:
//   1. draw the static dial once
//   2. redraw when `value` changes
//   3. make it crisp on retina screens (devicePixelRatio)
export default function Gauge({ value }: GaugeProps) {
  // A ref gives you the real <canvas> DOM node after the first render.
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Effects run AFTER React has put the canvas in the DOM — the only safe place to touch it.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // TODO(1): clear, then draw an arc track + a needle for `value`.
    //          Hint: angle = startAngle + (value / 100) * sweep, 0.75π → 2.25π reads like a speedometer.
    void ctx // remove this line once you use ctx

    // TODO(2): which variables must be in the dependency array below? Why?
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={SIZE}
      height={SIZE}
      data-testid="gauge"
      role="img"
      aria-label={`gauge value ${value}`}
    />
  )
}
