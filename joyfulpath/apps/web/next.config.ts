import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Where the Next.js server forwards /api/* requests. Read when the app is built, so set it
// before `next build` (for example API_URL=https://api.example.org or http://api:3001 in Docker).
const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  allowedDevOrigins: (process.env.DEV_ORIGINS || 'localhost,127.0.0.1').split(','),
  serverExternalPackages: ['@prisma/client', '@joyfulpath/database'],
  images: {
    remotePatterns: [

      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
    ];
  },
};

export default withNextIntl(nextConfig);
