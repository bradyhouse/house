import Link from 'next/link'
import { notFound } from 'next/navigation'
import { POSTS } from '@/data/posts'

// Static export needs every param known at build time; anything else is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }))
}

// In Next 16 `params` is a Promise.
export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = POSTS.find((p) => p.slug === slug)
  if (!post) notFound()
  return (
    <>
      <h1>{post.title}</h1>
      <p>{post.body}</p>
      <p>
        <Link href="/">← all posts</Link>
      </p>
    </>
  )
}
