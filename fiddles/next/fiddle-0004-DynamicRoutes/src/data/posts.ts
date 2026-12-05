export interface Post {
  slug: string
  title: string
  body: string
}

export const POSTS: Post[] = [
  { slug: 'hello', title: 'Hello', body: 'The first post. Its page was generated at build time from generateStaticParams.' },
  { slug: 'static-export', title: 'Static export', body: 'No server at runtime: every URL below is a prebuilt HTML file.' },
  { slug: 'catch-all', title: 'Catch-all', body: 'See /docs/a/b/c for a [...path] segment.' }
]
