import { sampleItems } from '@hetalhouse/vadli'
import { Album } from './album'

// A Server Component: it runs on the server (here, at build time, because the fiddle is a static export) and can
// prepare data for the browser. Whatever it passes to the client component must be serializable: plain JSON, no functions.
export default function Page() {
  const items = sampleItems(36)
  const builtAt = new Date().toISOString()
  return <Album items={items} builtAt={builtAt} />
}
