import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Standalone dihapus — output default optimal untuk deploy di Vercel */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
