/**
 * Runtime/build configuration shared by the browser and the server.
 *
 * NEXT_PUBLIC_* values are inlined at build time by next.config.js:
 * - NEXT_PUBLIC_DATA_MODE: 'proxy' (server build, browser calls /api/*) or
 *   'direct' (static export, browser calls api.inaturalist.org directly).
 * - NEXT_PUBLIC_BASE_PATH: '' (default; https://wildspotmap.com) or a sub-path
 *   such as '/wildspot' (legacy GitHub Pages project site).
 * - NEXT_PUBLIC_SITE_ORIGIN: public origin for canonical/Open Graph URLs
 *   (https://wildspotmap.com, or https://joe2far.github.io for '/wildspot').
 */

export type DataMode = 'proxy' | 'direct';

export const DATA_MODE: DataMode =
  process.env.NEXT_PUBLIC_DATA_MODE === 'direct' ? 'direct' : 'proxy';

export const BASE_PATH: string = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const SITE_ORIGIN: string = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'https://wildspotmap.com';

/** Prefix a root-relative public asset path with the configured basePath. */
export function withBasePath(path: string): string {
  return `${BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Href for the observation detail page, for plain <a> tags (e.g. map popups).
 * The detail page uses a query parameter so it works in the static export.
 */
export function observationHref(id: string | number): string {
  return withBasePath(`/observation/?id=${encodeURIComponent(String(id))}`);
}

const DEFAULT_INAT_API_BASE = 'https://api.inaturalist.org/v1';

/**
 * iNaturalist API base URL. Server mode may override it with INAT_API_BASE
 * (used by the end-to-end tests to point at a local mock). The browser always
 * uses the public API.
 */
export function getInatApiBase(): string {
  if (typeof window === 'undefined' && process.env.INAT_API_BASE) {
    return process.env.INAT_API_BASE.replace(/\/+$/, '');
  }
  return DEFAULT_INAT_API_BASE;
}

/**
 * Identifying User-Agent for server-side requests. Browsers do not let page
 * scripts override User-Agent, so this only applies in proxy (server) mode.
 * Set INAT_USER_AGENT to add contact details, e.g. "WildSpot/0.1 (+https://example.org)".
 */
export function getServerUserAgent(): string {
  return process.env.INAT_USER_AGENT || 'WildSpot/0.1 (wildlife map; https://github.com/joe2far/wildspot)';
}

/**
 * iNaturalist API politeness settings. iNaturalist asks API clients to stay
 * around 1 request/second and ~10k requests/day, and to back off on HTTP 429.
 * These apply per JavaScript runtime: per browser tab in direct mode, and per
 * server process (shared by all visitors) in proxy mode.
 */
export const INAT_RATE_LIMIT = {
  minIntervalMs: 1000,
  dailyLimit: 10_000,
  maxRetries: 3,
  maxBackoffMs: 60_000,
} as const;
