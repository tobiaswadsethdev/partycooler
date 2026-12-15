/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Pages consolidated in the SaaS redesign — keep old bookmarks working.
  async redirects() {
    return [
      { source: '/protected/dashboard', destination: '/protected/home', permanent: false },
      { source: '/protected/products', destination: '/protected/inventory', permanent: false },
    ]
  },
}

export default nextConfig
