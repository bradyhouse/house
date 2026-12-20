import { useEffect, useRef, useState } from 'react'
import { mountTilewise } from './scene/mount'
import './scene/scene.css'

/**
 * React only HOSTS the scene: mount it into a div when the component mounts, dispose it when it unmounts (the effect's cleanup), and keep one piece of
 * React state, `maxed`, so the hint line hides while the panel is maximized. The game, the stage and the clock are framework-free (src/scene/).
 */
export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const [maxed, setMaxed] = useState(false)
  useEffect(() => {
    const scene = mountTilewise(host.current!, { onMaxedChange: setMaxed })
    return () => scene.dispose()
  }, [])
  return (
    <>
      <div ref={host} className="tw-stage" />
      {!maxed && <div className="tw-hud">Tilewise · Drop · START, read the story, then PLAY · the row falls: PLAY early for a bonus, or wait for a better row · type or tap tiles · Enter plays · ◀ ▶ change page</div>}
    </>
  )
}
