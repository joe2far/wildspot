/**
 * Cloudflare Web Analytics (free, cookieless) JS beacon.
 *
 * The public site token comes from NEXT_PUBLIC_CF_BEACON_TOKEN and is baked
 * into the HTML at build time (including the static export). When it is unset
 * or empty, nothing is rendered and no request is made to Cloudflare.
 */
export const CF_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

// Cloudflare site tokens are short alphanumeric strings; reject anything else.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export function CloudflareWebAnalytics({
  token = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN,
}: {
  token?: string;
}) {
  const value = (token ?? '').trim();
  if (!value || !TOKEN_PATTERN.test(value)) return null;
  return <script defer src={CF_BEACON_SRC} data-cf-beacon={JSON.stringify({ token: value })} />;
}
