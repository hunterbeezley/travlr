import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Warning: This allows production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: false,
  },
  // Collections and pins were replaced by stories. Temporary redirects, so
  // browsers don't remember them if a path is used again.
  async redirects() {
    return [
      { source: '/collections/:path*', destination: '/city/portland', permanent: false },
      { source: '/pins/:path*', destination: '/map', permanent: false },
      { source: '/explore/:path*', destination: '/city/portland', permanent: false },
      { source: '/saved', destination: '/profile', permanent: false },
      { source: '/analytics', destination: '/profile', permanent: false },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'amcvauzaplpftsgnhwrb.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    localPatterns: [
      {
        pathname: '/samples/**',
      },
    ],
  },
};

export default nextConfig;
