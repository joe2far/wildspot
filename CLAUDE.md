# WildSpot

Wildlife & Nature Discovery Map: a web app/PWA that shows openly licensed wildlife and plant observations from iNaturalist on an interactive map.

Project state lives in the repo: **ROADMAP.md** (current state, next steps, milestones, constraints), **CLAUDE.md** (this file: architecture, commands, conventions, rules) and **OPS.md** (operations/handover stub). Update ROADMAP.md and CLAUDE.md in the same change as every feature.

## Standing rules

- Never merge to `main`, deploy, change repo visibility, add paid services, spend money, or hand over to an oo bot without **Joe's explicit approval**.
- Owner: Joe. Manager: oo-wildspot · App operating officer (Devsy handed over on 29 Dec 2026).
- Keep WildSpot free: no ads or paid features (most iNaturalist content is CC BY-NC).
- Hosting: **GitHub Pages** (static export), live since 29 Dec 2026, on the custom domain https://wildspotmap.com/ (the old https://joe2far.github.io/wildspot/ redirects there; cutover and rollback runbook in OPS.md). Pages serves branch `gh-pages`, path `/`, which holds only build output. Merging to `main` does **not** redeploy; redeploy/rollback is manual with Joe's approval (see OPS.md). Railway is a documented alternative. The repo `joe2far/wildspot` is public.
- Never deploy (push to `gh-pages`) or change GitHub/Pages settings without Joe's explicit approval.
- All commits use `Joe Farrell <1777210+joe2far@users.noreply.github.com>` as author and committer. Merge approved PRs locally (`--no-ff`, noreply identity, push with a lease) rather than via GitHub's web UI/API (see OPS.md "Commit identity").
- Code licence: MIT (`LICENSE`). iNaturalist and OpenStreetMap content keep their own licences; never imply otherwise.
- Never put personal email addresses or other personal details in repo docs.
- Never add a workflow that deploys automatically on merge. CI must stay read-only (`permissions: contents: read`).
- Only display CC0/Creative Commons iNaturalist content. Licence `null`/unknown means all rights reserved: never show it. Every photo shows its own attribution string and licence (linked to the CC deed). Every observation shows observer, observation licence and a link to iNaturalist. "Data from iNaturalist" and OSM credit stay visible and must not be hidden under the map or bottom sheet.
- Never build HTML from iNaturalist strings. Use React text or DOM `textContent`, and pass every third-party URL through `safeHttpUrl`.
- Respect obscured locations (use only public coordinates). Never log user coordinates or cache keys containing them.
- Every iNaturalist request goes through `lib/inat/client.ts` (throttle, cache, dedupe, 429 back-off). Limits follow iNaturalist's [API recommended practices](https://www.inaturalist.org/pages/api+recommended+practices) (revised 27 Feb 2025): ~1 req/s, ~10k requests/day, delays on 429. Terms: https://www.inaturalist.org/terms .

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind CSS + shadcn/ui · Leaflet + leaflet.markercluster + OpenStreetMap tiles · SWR · iNaturalist API v1 · Vitest + Testing Library · Playwright. Node 22.12+.

## Architecture

Two build modes from one codebase (configured in `next.config.js`):

- **Server build** (`npm run build`, Railway via `railway.json`; alternative route): `NEXT_PUBLIC_DATA_MODE=proxy`. The browser calls `/api/*` (`app/api/**/route.server.ts`). Routes call iNaturalist server-side with `INAT_USER_AGENT` and a process-wide cache/throttle. The `.server.ts` page extension is only enabled in this mode. Build output goes to `.next-server/` (`distDir`), because static exports always use `.next/` as their scratch dir and the two builds must coexist.
- **Static export** (`STATIC_EXPORT=true`; `npm run build:static`, or `npm run build:pages` for GitHub Pages, published manually to `gh-pages`): output goes to `out/` (`distDir: 'out'`). `build:pages` targets the custom domain https://wildspotmap.com at the root (no basePath) and keeps `out/CNAME` (from `public/CNAME`); `BASE_PATH=/wildspot npm run build:pages` is the legacy/rollback build for https://joe2far.github.io/wildspot/, and `scripts/pages-cname.mjs` deletes `out/CNAME` from it. `next.config.js` derives `NEXT_PUBLIC_SITE_ORIGIN` (`https://joe2far.github.io` for `/wildspot`, else `https://wildspotmap.com`) for `metadataBase`, canonical and Open Graph URLs. `NEXT_PUBLIC_DATA_MODE=direct`: the browser calls `api.inaturalist.org` (CORS `*`). Browsers can't set User-Agent.

Key modules:

- `lib/config.ts`: data mode, basePath helpers (`withBasePath`, `observationHref`), API base, server UA, rate-limit constants
- `lib/inat/client.ts` + `lib/inat/throttle.ts`: polite HTTP client (1 req/s, 10k/day, TTL cache, in-flight dedupe, 429 back-off with Retry-After)
- `lib/cache.ts`: bounded TTL cache with in-flight dedupe
- `lib/sources/inaturalist.ts`: query normalisation (coordinates rounded to 2 dp), API params (`license`/`photo_license`), transforms with **local licence filtering**, fetchers
- `lib/licenses.ts`: licence codes, CC deed URLs, `NEXT_PUBLIC_INAT_LICENSES` allow-list
- `lib/safe-url.ts`: `safeHttpUrl`, `inatPhotoSize`
- `lib/data.ts`: browser data access, switching direct/proxy; `describeError` for user-facing errors
- `components/attribution/Attribution.tsx`: `LicenseLink`, `PhotoCredit`, `ObservationCredit`, `SiteAttribution`
- `components/map/Map.tsx` (Leaflet, created once; `view` prop object moves the map) + `components/map/popup.ts` (safe DOM popup builder)
- `app/page.tsx`: main map (debounced query centre, 600 ms); `app/observation/page.tsx`: detail page at `/observation/?id=`
- `app/manifest.ts`: basePath-aware web manifest; 192/512 PNG icons in `public/icons/` for `any` and full-bleed `maskable` use; `public/apple-touch-icon.png` (180px); browser favicon is `public/favicon.svg`
- `app/layout.tsx`: `metadataBase` (`SITE_ORIGIN`), canonical + Open Graph URLs (the observation page overrides them to none), and `components/analytics/CloudflareWebAnalytics.tsx` (Cloudflare Web Analytics beacon; renders only when `NEXT_PUBLIC_CF_BEACON_TOKEN` is set at build time; never hardcode a token)

## Commands

- `npm run dev`: dev server (proxy mode)
- `npm run build` / `npm run start`: server build / serve it (`PORT` respected)
- `npm run build:static` / `npm run build:pages`: static export at the root (`build:pages` also checks `out/CNAME`); `BASE_PATH=/wildspot npm run build:pages`: legacy `/wildspot` export without CNAME
- `npm run serve:static -- --dir out --port 4310` (add `--base /wildspot` for the legacy build): preview an export
- `npm run lint`, `npm run typecheck`, `npm test` (Vitest), `npm run check` (all three)
- `npm run test:e2e`: Playwright against both builds (needs `npm run build && npm run build:pages` first; uses local Chrome, `PLAYWRIGHT_CHANNEL=chromium` to switch; `E2E_MODES=static|server`; `BASE_PATH=/wildspot E2E_MODES=static` tests the legacy export)

## Testing conventions

- Fixtures in `tests/fixtures/` (iNaturalist-shaped JSON, including ARR, obscured, private and hostile-string cases), shared by unit tests, the Playwright browser mock and the local mock API (`tests/e2e/inat-mock.cjs`).
- E2E tests must not reach external services: `mockNetwork()` fulfils iNaturalist/tiles/photos and aborts everything else.
- Add a regression test for every licensing, attribution or escaping change.

## Conventions

- TypeScript strict; components in PascalCase; SWR for data fetching; Leaflet for map interactions.
- Internal links: Next `<Link href="/...">` (basePath added automatically). Raw `<a>`/DOM links use `withBasePath`/`observationHref`. Metadata URLs need `withBasePath`.
- Images use `next/image` with `images.unoptimized` (required for static export; iNaturalist serves sized images).
- `trailingSlash: true` in both modes (routes look like `/observation/`).

## Environment variables

All optional; see `.env.example`: `STATIC_EXPORT`, `BASE_PATH`, `NEXT_PUBLIC_DATA_MODE`, `NEXT_PUBLIC_INAT_LICENSES`, `NEXT_PUBLIC_CF_BEACON_TOKEN`, `INAT_USER_AGENT`, `INAT_API_BASE`.
