/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

const nextConfig = {
  // Set only by the GitHub Pages workflow: static HTML served from /<repo-name>.
  ...(process.env.GITHUB_PAGES ? { output: 'export', basePath } : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
