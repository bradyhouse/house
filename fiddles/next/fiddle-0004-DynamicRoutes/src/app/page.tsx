import Link from 'next/link'
import { POSTS } from '@/data/posts'

export default function Index() {
  return (
    <>
      <h1>Dynamic Routes</h1>
      <p className="muted">
        <code>app/posts/[slug]/page.tsx</code> is one file that becomes one prebuilt page per entry below.
      </p>
      {POSTS.map((p) => (
        <div className="card" key={p.slug}>
          <Link href={`/posts/${p.slug}`}>{p.title}</Link>
        </div>
      ))}
    </>
  )
}
