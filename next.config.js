/**
 * Two build modes from one codebase:
 *
 *   npm run build        -> server build (Railway / `next start`). The browser
 *                           calls /api/* proxy routes (app/api/**\/route.server.ts),
 *                           which call iNaturalist with an identifying User-Agent
 *                           and a cache shared by all visitors.
 *   npm run build:static -> static export to ./out (any static host).
 *   npm run build:pages  -> static export at the root for GitHub Pages on the
 *                           custom domain https://wildspotmap.com (includes
 *                           out/CNAME). BASE_PATH=/wildspot npm run build:pages
 *                           builds the legacy project-site layout
 *                           (https://joe2far.github.io/wildspot/) without CNAME.
 *
 * In static builds the proxy routes are excluded (the `.server.ts` page
 * extension is only enabled for server builds) and the browser calls
 * api.inaturalist.org directly (it sends Access-Control-Allow-Origin: *).
 *
 * @type {import('next').NextConfig}
 */
const isStaticExport = process.env.STATIC_EXPORT === 'true';
const basePath = (process.env.BASE_PATH || '').replace(/\/+$/, '');

if (basePath && !basePath.startsWith('/')) {
  throw new Error(`BASE_PATH must start with "/" (got "${basePath}")`);
}

// Public origin for metadataBase, canonical and Open Graph URLs. The legacy
// GitHub Pages project site lives at joe2far.github.io/wildspot; every other
// build is canonical on the custom domain.
const LEGACY_PAGES = { basePath: '/wildspot', origin: 'https://joe2far.github.io' };
const PRIMARY_ORIGIN = 'https://wildspotmap.com';
const siteOrigin = basePath === LEGACY_PAGES.basePath ? LEGACY_PAGES.origin : PRIMARY_ORIGIN;

const dataMode = isStaticExport ? 'direct' : process.env.NEXT_PUBLIC_DATA_MODE === 'direct' ? 'direct' : 'proxy';

const nextConfig = {
  // Static exports always use .next as their intermediate build dir (distDir
  // only names the export output), so the server build gets its own distDir.
  // That lets both builds coexist (CI and e2e tests need both at once).
  ...(isStaticExport ? { output: 'export', distDir: 'out' } : { distDir: '.next-server' }),
  basePath,
  // basePath already prefixes /_next assets; assetPrefix is only needed for a separate CDN.
  trailingSlash: true,
  pageExtensions: isStaticExport ? ['tsx', 'ts'] : ['server.ts', 'tsx', 'ts'],
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_DATA_MODE: dataMode,
    NEXT_PUBLIC_SITE_ORIGIN: siteOrigin,
  },
  images: {
    // iNaturalist already serves sized images (square/small/medium); the
    // optimiser is unavailable in static exports and would add server load.
    unoptimized: true,
  },
  poweredByHeader: false,
};

module.exports = nextConfig;
