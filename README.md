# 🌿 WildSpot - Wildlife & Nature Discovery Map

> Discover wildlife and nature around you, using openly licensed observations from [iNaturalist](https://www.inaturalist.org).

WildSpot is a web app (installable as a PWA) that shows publicly available, openly licensed wildlife and plant observations from iNaturalist on an interactive OpenStreetMap map.

**Status (29 Dec 2026):** launch preparation is implemented on branch `feat/launch-ready` and is awaiting Joe's review. Nothing has been merged, deployed or made public. See [ROADMAP.md](ROADMAP.md).

## Features

- 🗺️ **Interactive map**: Leaflet + OpenStreetMap, marker clustering for 500+ observations
- 🦊 **Category filters**: mammals, birds, reptiles, amphibians, insects, fish, plants, fungi
- 🔍 **Species search**: autocomplete on common and scientific names
- 📸 **Credited photos**: every photo shows its photographer's attribution string and its own licence; every observation shows its observer, licence and a link back to iNaturalist
- ✅ **Research-grade only**: the map shows research-grade observations
- 🔓 **Openly licensed only**: CC0 and Creative Commons content only. All-rights-reserved content is never shown.
- 📱 **Mobile-first**, installable as a PWA (manifest + icon). There is **no service worker yet**, so there is **no offline mode**.

## Getting started

Requirements: Node.js 22.12+ and npm.

```bash
npm ci
npm run dev          # http://localhost:3000 (server/proxy mode)
```

No environment file is needed. Optional settings are documented in [.env.example](.env.example).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server (proxy mode) |
| `npm run build` | Production **server** build (Railway / `next start`) |
| `npm run start` | Serve the server build (respects `PORT`) |
| `npm run build:static` | **Static export** to `out/` at the site root |
| `npm run build:pages` | Static export to `out/` with basePath `/wildspot` (GitHub Pages project site) |
| `npm run serve:static -- --dir out --port 4310 --base /wildspot` | Preview a static export locally |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
| `npm test` | Unit tests (Vitest + Testing Library) |
| `npm run test:e2e` | Playwright smoke tests against **both** builds (run `build` and `build:pages` first) |

Playwright uses the locally installed Google Chrome (`channel: 'chrome'`), so there is no browser download. Set `PLAYWRIGHT_CHANNEL=chromium` to use Playwright's bundled Chromium (`npx playwright install chromium`), or `E2E_MODES=static` / `E2E_MODES=server` to test a single build. The tests mock iNaturalist, photos and map tiles, and abort any other external request.

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on pull requests and pushes to `main`: `npm ci`, lint, type-check, unit tests, both builds and the smoke tests. It has read-only permissions and **does not deploy**.

## Architecture: two build modes

| | Server build (`npm run build`) | Static export (`npm run build:static` / `build:pages`) |
| --- | --- | --- |
| Hosting | Railway or any Node host | GitHub Pages or any static host |
| Browser talks to | this app's `/api/*` routes | `api.inaturalist.org` directly (it sends `Access-Control-Allow-Origin: *`) |
| User-Agent to iNaturalist | identifying `WildSpot/…` UA (`INAT_USER_AGENT`) | the visitor's browser UA. Browsers don't let pages override `User-Agent`, so this can't be fixed client-side |
| Cache | in-memory, shared by all visitors (per server process) | in-memory, per browser tab |
| Rate limit (~1 req/s, 10k/day) | applies to the whole server, so all visitors share one budget | applies per tab, spread across visitors' IPs |
| Cost | Railway usage-based pricing | free on GitHub Pages (public repo) |

Both modes use the same client code ([lib/inat/client.ts](lib/inat/client.ts)): throttled to one request per second, a daily budget of 10k requests, a TTL cache, de-duplication of identical in-flight requests, and exponential back-off on HTTP 429 (honouring `Retry-After`) with a visible error once retries run out. The proxy routes live in `app/api/**/route.server.ts`. The `.server.ts` page extension is only enabled for server builds, so static exports leave them out.

The server build writes to `.next-server/`. Static exports use `.next/` as scratch space and write the site to `out/`, so both builds can sit side by side.

The observation detail page is `/observation/?id=<id>`. It uses a query parameter so it works without server routes.

## Data, licensing and attribution

- **Source:** the [iNaturalist API](https://api.inaturalist.org/v1/docs/). Requests ask for `license` and `photo_license` = CC0/CC licences, and the app **also filters locally**. Observations or photos whose licence is `null` (all rights reserved) or unknown are dropped, including search thumbnails (`default_photo`).
- **Attribution shown everywhere a photo appears** (observation cards, map popups, search results, detail page): iNaturalist's original attribution string (the photographer may differ from the observer), plus the photo's licence linked to its Creative Commons deed. Observations also show the observer (linked to their iNaturalist profile), the observation licence and a link to the original observation.
- **"Data from iNaturalist"** is linked in the header of every page. OpenStreetMap is credited in the header and in Leaflet's attribution control.
- **No-derivatives (ND) photos** use uncropped thumbnails and are letterboxed instead of cropped.
- **Restricting licences:** set `NEXT_PUBLIC_INAT_LICENSES` (see `.env.example`), e.g. `cc0,cc-by,cc-by-sa` to exclude NC and ND content.
- **Location privacy:** only iNaturalist's public coordinates are used. Obscured observations are labelled "location obscured" and the map doesn't zoom in on them as if they were exact. Private-location observations (no public coordinates) are not shown. The visitor's own location stays in the browser: it is requested at low accuracy, rounded to about 1 km before any query, and never logged.
- **API politeness:** iNaturalist asks for roughly 1 request/second and about 10,000 requests/day, plus back-off on 429. Map movement is debounced (600 ms) and search is debounced (300 ms). Before launch, read the [API recommended practices](https://www.inaturalist.org/pages/api+recommended+practices) and [terms](https://www.inaturalist.org/pages/terms) yourself; see the checklist below.

## Launch checklist

> **Nothing here has been done yet.** Merging, deploying, making the repo public, spending money and handing over to an oo bot each need Joe's explicit approval.

### Route A: public repo + GitHub Pages (free)

GitHub Pages is free for **public** repositories. Pages from a **private** repo needs a paid GitHub plan (see [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages) and [GitHub pricing](https://github.com/pricing)).

1. [ ] **Joe approves making `joe2far/wildspot` public.** This cannot be quietly undone: forks and caches may persist.
2. [ ] **Scan the full git history for secrets** before going public, e.g. `gitleaks git --redact -v .` or `trufflehog git file://$PWD`. A quick local grep on 29 Dec 2026 found only the placeholder `UPSTASH_REDIS_TOKEN=your_redis_token` in `.env.example`. That grep is **not** a substitute for a proper scan.
3. [ ] **Choose a software licence** and add a `LICENSE` file. The previous README claimed MIT, but there is no `LICENSE` file, so the code is currently unlicensed (all rights reserved). This doesn't change the licences of iNaturalist content.
4. [ ] **Domain:** use `https://joe2far.github.io/wildspot/` (`npm run build:pages`) or a custom domain. A custom domain at the root needs `npm run build:static` (no basePath), a `CNAME` file in `public/`, DNS records, and "Enforce HTTPS". The domain registration would be a cost for Joe to approve.
5. [ ] **Enable Pages:** Settings → Pages. Either add a deploy workflow (`actions/upload-pages-artifact` + `actions/deploy-pages`, manual `workflow_dispatch` only, added after approval), or publish `out/` to a `gh-pages` branch. `public/.nojekyll` is included so `_next/` is served.
6. [ ] Note the trade-off: the static site calls iNaturalist from visitors' browsers with the browser's User-Agent (see Architecture).

### Route B: Railway (repo can stay private)

1. [ ] **Joe approves the spend.** Railway bills by usage; check [Railway pricing](https://railway.com/pricing) for current plans. No figures are assumed here.
2. [ ] Create a service from the private repo (Joe, or with Joe's approval). [railway.json](railway.json) sets build `npm run build`, start `npm run start` (Next.js reads `PORT`), and a health check on `/`.
3. [ ] Set `INAT_USER_AGENT` to identify the app, with a contact URL you are happy to publish.
4. [ ] Run a **single instance**: the cache and rate limiter are in-memory per process. Scaling out multiplies the request rate to iNaturalist.
5. [ ] Domain: Railway-provided domain or a custom domain (cost and DNS decision for Joe).

### Both routes

- [ ] **NC/ND licences:** by default WildSpot shows CC BY-NC, BY-NC-SA and BY-NC-ND content, which is most of iNaturalist (CC BY-NC is iNaturalist's default licence). That is fine for a **non-commercial** site. If WildSpot ever carries ads, sponsorship or paid features, set `NEXT_PUBLIC_INAT_LICENSES=cc0,cc-by,cc-by-sa` (fewer photos) or get legal advice. ND content must not be modified; thumbnails are letterboxed, not cropped.
- [ ] **iNaturalist terms:** read the [API recommended practices](https://www.inaturalist.org/pages/api+recommended+practices) and [Terms of Use](https://www.inaturalist.org/pages/terms). These pages could not be fetched during preparation, so the 1 req/s and 10k/day figures come from the project brief. Consider contacting iNaturalist if traffic is expected to be high.
- [ ] **OSM tile usage policy:** `tile.openstreetmap.org` is a donated service with a [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). It requires visible attribution (done), forbids heavy use, and may block apps without notice. For meaningful traffic, move to a commercial or self-hosted tile provider (a cost decision).
- [ ] **Manual smoke checks** on the deployed URL:
  - [ ] map loads with tiles; markers/clusters appear around Dublin
  - [ ] "Data from iNaturalist" and the OpenStreetMap credit are visible with the bottom sheet collapsed **and** expanded, on a phone and on desktop
  - [ ] each observation card and map popup shows photo credit + licence link, observer link, observation licence and "View on iNaturalist"
  - [ ] search "fox": thumbnails show credit + licence; selecting a result filters the map
  - [ ] the "Details" link opens `/observation/?id=…` with photo and observation credits (check basePath on Pages)
  - [ ] the location button centres the map (permission prompt appears; denying it is handled)
  - [ ] DevTools → Network: only `api.inaturalist.org` (static) or `/api/*` (server), plus OSM tiles and iNaturalist photo hosts
  - [ ] the manifest loads (DevTools → Application) and the icon resolves

## Project structure

```
app/                 Next.js App Router pages; app/api/**/route.server.ts = proxy routes (server build only)
components/          UI: map/ (Leaflet + safe popup builder), attribution/, observations/, search/, filters/, layout/
hooks/               useObservations (SWR), useSearch, useDebouncedValue, useGeolocation
lib/                 config, licences, safe URLs, cache, inat/ (client + throttle), sources/inaturalist.ts, data.ts
tests/               unit/ (Vitest), e2e/ (Playwright + iNaturalist mock), fixtures/
scripts/             serve-static.mjs (local static preview)
```

## Acknowledgments

- **iNaturalist** and its observers and photographers. Each photo and observation is credited individually.
- **OpenStreetMap** contributors for map data.
- **Leaflet**, **leaflet.markercluster** and **shadcn/ui**.
