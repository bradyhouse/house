import { fetchFeed } from '@hetalhouse/vadli'
import { Album } from './album'

// The photos: a JSON feed, the same file the ImageCloud fiddle draws.
const FEED = 'https://bradyhouse.github.io/fiddles/f/svg/fiddle-0027-ImageCloud/photo-album.json'

// A Server Component: it runs on the server (here, at build time, because the fiddle is a static export), so it can fetch the
// feed itself with `fetchFeed` from the core package and hand the browser plain, ready-made photos. Whatever it passes to the
// client component must be serializable: plain JSON, no functions.
export default async function Page() {
  const items = await fetchFeed(FEED)
  const builtAt = new Date().toISOString()
  return <Album items={items} builtAt={builtAt} />
}
