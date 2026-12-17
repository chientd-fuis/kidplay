import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Character files never change for a given name, so browsers keep them for a year.
  async headers() {
    return [
      { source: '/kidplay/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
