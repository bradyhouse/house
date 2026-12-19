import type { NextConfig } from 'next'

// fiddle: static export so `fiddle publish` can host this on static pages. FIDDLE_BASE_PATH is set
// by publish (e.g. /fiddles/f/next/<name>); it is empty for `next dev`.
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.FIDDLE_BASE_PATH || ''
}

export default nextConfig
