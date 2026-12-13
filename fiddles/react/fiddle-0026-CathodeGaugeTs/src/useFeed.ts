import { useSyncExternalStore } from 'react'
import { Feed, type Snapshot } from './feed'

// One feed for the whole page, created from ?seed= (defaults to 26). It only ticks while
// something is subscribed — see Feed.subscribe — so StrictMode's mount/unmount/mount is harmless.
const seed = Number(new URLSearchParams(window.location.search).get('seed')) || 26
export const feed = new Feed(seed)

/** The latest immutable snapshot; the component re-renders whenever the feed publishes a new one. */
export function useFeed(): Snapshot {
  return useSyncExternalStore(feed.subscribe, feed.getSnapshot)
}
