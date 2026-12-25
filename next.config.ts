import type { NextConfig } from 'next';

// PREVIEW=1 makes a static copy of the site that runs from any folder. See scripts/preview.mjs.
const preview = process.env.PREVIEW === '1';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // types are checked by the normal build. The static copy leaves some routes out, which the route types do not expect.
  typescript: { ignoreBuildErrors: preview },
  // the first content is read from disk while pages are made on the server
  outputFileTracingIncludes: { '/*': ['./data/seed/**'] },
  output: preview ? 'export' : undefined,
  distDir: preview ? '.next-preview' : (process.env.NEXT_DIST ?? '.next'),
  // files ending in .api.ts exist only on a server, so the static copy leaves them out
  pageExtensions: preview ? ['tsx', 'ts'] : ['tsx', 'ts', 'api.ts'],
  images: { loader: 'custom', loaderFile: './lib/image-loader.ts', ...(preview ? { deviceSizes: [960], imageSizes: [480] } : { deviceSizes: [480, 960, 1600], imageSizes: [240] }) },
  ...(preview ? {} : {
    async headers() {
      const long = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
      return [
        { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }] },
        { source: '/img/:path*', headers: long }, { source: '/models/:path*', headers: long },
      ];
    },
  }),
};
export default config;
