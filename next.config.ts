import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Patent office and academic source images
      { protocol: 'https', hostname: 'patents.google.com' },
      { protocol: 'https', hostname: 'www.uspto.gov' },
      { protocol: 'https', hostname: 'upload.wikimedia.org' },
      { protocol: 'https', hostname: '*.wikipedia.org' },
      // Supabase storage (for app assets)
      { protocol: 'https', hostname: 'slelguoygbfzlpylpxfs.supabase.co' },
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
