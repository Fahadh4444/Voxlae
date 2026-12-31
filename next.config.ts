import type { NextConfig } from "next";

/**
 * No proxy rewrites. The only rewrite is a local one for changeable links.
 *
 * This file used to hold the strangler seam: a `fallback` rewrite sending every `/api/*` path Next did
 * not serve on to Spring. It was removed once every endpoint the frontend calls was served here —
 * verified by extracting all 69 `api.*` calls from the UI and matching each against the route table.
 *
 * Leaving it in would have been actively harmful after cutover: a mistyped or removed path would be
 * proxied to a Spring that no longer exists, producing a slow gateway error instead of an immediate
 * 404, and hiding exactly the kind of gap that seam existed to surface.
 */
const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/privacy.html', destination: '/privacy', permanent: true },
      { source: '/terms.html', destination: '/terms', permanent: true },
    ];
  },
  async rewrites() {
    // QR codes hold the link in capitals (HTTPS://VOXLAE.COM/R/CODE) because that makes a simpler
    // code. File-system routes are case-sensitive, so send /R/ to the /r/ route.
    return { beforeFiles: [{ source: '/R/:code', destination: '/r/:code' }], afterFiles: [], fallback: [] };
  },
  async headers() {
    const privateRoutes = ['/signup', '/signin', '/email-verification', '/select-role', '/account', '/admin/:path*', '/influencer/:path*', '/brand/:path*', '/freelancer/:path*', '/f/:path*'];
    return [
      ...privateRoutes.map(source => ({ source, headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] })),
      ...(process.env.VERCEL_ENV === 'preview' ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : []),
    ];
  },
};

export default nextConfig;
