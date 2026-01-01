import type { NextConfig } from "next";
import path from "node:path";

const LOADER = path.resolve(__dirname, 'src/visual-edits/component-tagger-loader.js');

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
  outputFileTracingRoot: path.resolve(__dirname, '../../'),
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  turbopack: {
    rules: {
      "*.{jsx,tsx}": {
        loaders: []
      }
    }
  }
};

export default nextConfig;
