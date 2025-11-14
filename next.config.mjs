/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  // Turbopack config (Next.js 16 uses Turbopack by default)
  turbopack: {
    // Path aliases are handled by jsconfig.json
  },
};

export default nextConfig;
