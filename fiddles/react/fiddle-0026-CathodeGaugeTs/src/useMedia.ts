import { useSyncExternalStore } from 'react'

/**
 * Does a CSS media query match right now? The browser owns that fact (and changes it when the window
 * resizes), so it is another external store: subscribe to `change`, read `matches`.
 */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches
  )
}
