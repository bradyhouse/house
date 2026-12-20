'use client'
import { useEffect, useRef, useState } from 'react'
import type { Scene } from './scene/mount'
import './scene/scene.css'

/**
 * Next only HOSTS the scene. This is a client component, and the scene module is imported INSIDE the effect, so three.js and WebGL are never touched
 * during the static prerender (`next build` renders a bare shell; the browser mounts the 3D stage). One piece of React state, `maxed`, hides the hint
 * line while the panel is maximized. The game, the stage and the clock are framework-free (src/app/scene/).
 */
export default function Game() {
  const host = useRef<HTMLDivElement>(null)
  const [maxed, setMaxed] = useState(false)
  useEffect(() => {
    let scene: Scene | undefined, cancelled = false
    import('./scene/mount').then(({ mountTilewise }) => { if (!cancelled) scene = mountTilewise(host.current!, { onMaxedChange: setMaxed }) })
    return () => { cancelled = true; scene?.dispose() }
  }, [])
  return (
    <>
      <div ref={host} className="tw-stage" />
      {!maxed && <div className="tw-hud">Tilewise · Drop · START, read the story, then PLAY · the row falls: PLAY early for a bonus, or wait for a better row · type or tap tiles · Enter plays · ◀ ▶ change page</div>}
    </>
  )
}
