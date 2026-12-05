import { useEffect, useRef } from 'react'
import { drawGauge } from '@hetalhouse/cathode/core'

interface CathodeGaugeProps {
  /** −100 … +100 — negative = left pole, positive = right pole */
  value: number
}

// Logical (CSS) size. The canvas BACKING STORE is this × devicePixelRatio — drawGauge divides
// canvas.width by `dpr` to get back to logical px, so the two must agree.
const W = 360
const H = 160
const MIN = -100
const MAX = 100

// YOUR WORK — three passes (see the README):
//   1. call Cathode's drawGauge once, with `shown = value`
//   2. redraw whenever `value` changes
//   3. glide: animate `shown` toward `value` with requestAnimationFrame — and clean up
export default function CathodeGauge({ value }: CathodeGaugeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // TODO(1): size the backing store for retina (you did this in 0025), then:
    //
    //   drawGauge(canvas, {
    //     dpr,
    //     theme: 'phosphor',
    //     glow: true,
    //     shown: value,        // where the needle IS (step 3 animates this)
    //     value,               // where it is GOING (also colours the readout by sign)
    //     min: MIN,
    //     max: MAX,
    //     readout: …,          // the big figure, e.g. "+40"
    //     stance: …,           // e.g. "NET LONG" / "NET SHORT" / "FLAT" — derive it from the sign
    //     leftLabel: 'SHORT',
    //     rightLabel: 'LONG',
    //     sideLetters: ['S', 'L'],
    //     items: []
    //   })
    //
    // TODO(2): what belongs in the dependency array?
    // TODO(3): an effect can RETURN a function — React calls it before the next run and on unmount.
    //          What must it cancel so an old animation never fights a new one?
    void drawGauge
    void MIN
    void MAX
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      data-testid="gauge"
      role="img"
      aria-label={`gauge value ${value}`}
    />
  )
}
