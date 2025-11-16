/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Note: appDir is now default in Next.js 14, no need for experimental flag
  env: {
    ADMIN_SUPABASE_URL: process.env.ADMIN_SUPABASE_URL,
    ADMIN_SUPABASE_ANON_KEY: process.env.ADMIN_SUPABASE_ANON_KEY,
  },
}

module.exports = nextConfig

