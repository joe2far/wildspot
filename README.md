# 🌿 WildSpot - Wildlife & Nature Discovery Map

> Discover wildlife and nature around you, using openly licensed observations from [iNaturalist](https://www.inaturalist.org).

WildSpot is a web app (installable as a PWA) that shows publicly available, openly licensed wildlife and plant observations from iNaturalist on an interactive OpenStreetMap map.

**Status (29 Dec 2026):** live at **https://joe2far.github.io/wildspot/** (GitHub Pages, free, no custom domain), first launched on 29 Dec 2026 with Joe's approval. The launch work (PR #51) is merged into `main` and the repository is public. Pages serves the `gh-pages` branch, which is published manually; merging to `main` does not redeploy. See [ROADMAP.md](ROADMAP.md) and [OPS.md](OPS.md) (redeploy and rollback procedure).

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
| `npm run build:pages` | Static export to `out/` at the site root, with `out/CNAME` (`wildspotmap.com`), for GitHub Pages on https://wildspotmap.com |
| `BASE_PATH=/wildspot npm run build:pages` | Legacy/rollback export for https://joe2far.github.io/wildspot/ (basePath `/wildspot`, canonical URLs there, **no** `CNAME`) |
| `npm run serve:static -- --dir out --port 4310` | Preview a static export locally (add `--base /wildspot` for the legacy build) |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
| `npm test` | Unit tests (Vitest + Testing Library) |
| `npm run test:e2e` | Playwright smoke tests against **both** builds (run `build` and `build:pages` first) |
| `BASE_PATH=/wildspot E2E_MODES=static npm run test:e2e` | Smoke tests against the legacy `/wildspot` export (build it with the same `BASE_PATH` first) |

### Custom domain and legacy build

`public/CNAME` contains `wildspotmap.com`, so every static export copies it to `out/CNAME`; GitHub Pages reads that file from `gh-pages` as the site's custom domain. `npm run build:pages` then runs [scripts/pages-cname.mjs](scripts/pages-cname.mjs): for the default root build it checks `out/CNAME` exists; when `BASE_PATH` is set (the legacy `/wildspot` build) it **deletes** `out/CNAME`. A rollback build must not carry the CNAME, because the custom domain would then serve pages that expect `/wildspot/` URLs. Rolling back to `joe2far.github.io/wildspot/` also means removing the custom domain in the repository's Pages settings (with Joe's approval). `npm run build:static` is unchanged and keeps the harmless `out/CNAME` text file.

Canonical and Open Graph URLs follow the build: `https://wildspotmap.com/` by default (all builds without `BASE_PATH`, including the server build), and `https://joe2far.github.io/wildspot/` for `BASE_PATH=/wildspot` (set in `next.config.js` via `NEXT_PUBLIC_SITE_ORIGIN`). The observation page sets no canonical/`og:url`, as its content depends on `?id=`.

### Analytics (optional)

Set `NEXT_PUBLIC_CF_BEACON_TOKEN` to the public site token of a free, cookieless [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) site when building (e.g. `NEXT_PUBLIC_CF_BEACON_TOKEN=… npm run build:pages`). The root layout then includes the `https://static.cloudflareinsights.com/beacon.min.js` beacon. The token is baked into the HTML at build time; when it is unset or empty, no script is rendered. No token is committed to the repo.

Playwright uses the locally installed Google Chrome (`channel: 'chrome'`), so there is no browser download. Set `PLAYWRIGHT_CHANNEL=chromium` to use Playwright's bundled Chromium (`npx playwright install chromium`), or `E2E_MODES=static` / `E2E_MODES=server` to test a single build. The tests mock iNaturalist, photos and map tiles, and abort any other external request.

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on pull requests and pushes to `main`: `npm ci`, lint, type-check, unit tests, both builds and the smoke tests, then the legacy `/wildspot` static export and its smoke tests. It has read-only permissions and **does not deploy**.

## Architecture: two build modes

| | Server build (`npm run build`) | Static export (`npm run build:static` / `build:pages`, root by default; `BASE_PATH` for a sub-path) |
| --- | --- | --- |
| Hosting | Railway or any Node host (documented alternative) | **GitHub Pages (live)** or any static host |
| Browser talks to | this app's `/api/*` routes | `api.inaturalist.org` directly (it sends `Access-Control-Allow-Origin: *`) |
| User-Agent to iNaturalist | identifying `WildSpot/…` UA (`INAT_USER_AGENT`) | the visitor's browser UA. Browsers don't let pages override `User-Agent`; iNaturalist recommends a custom UA only "if your development environment allows it" |
| Cache | in-memory, shared by all visitors (per server process) | in-memory, per browser tab |
| Rate limit (~1 req/s, 10k/day) | applies to the whole server, so all visitors share one budget | applies per tab, spread across visitors' IPs |
| Cost | Railway: Hobby plan $5/month minimum usage, extra usage billed on top; a Free plan is also listed ([pricing](https://railway.com/pricing), checked 29 Dec 2026) | free on GitHub Pages for public repos |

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
- **API politeness:** iNaturalist's [API recommended practices](https://www.inaturalist.org/pages/api+recommended+practices) (revised 27 Feb 2025, read 29 Dec 2026) ask clients to keep to about 1 request per second and around 10,000 API requests per day, to add delays (especially after a 429), and to send a custom User-Agent if the development environment allows it. WildSpot's client enforces exactly these limits. Map movement is debounced (600 ms) and search is debounced (300 ms). See also iNaturalist's [Terms of Use](https://www.inaturalist.org/terms).

## Launch checklist

> **Launched 29 Dec 2026** at https://joe2far.github.io/wildspot/ via Route A. Merging, deploying (including redeploys and rollbacks), changing repository visibility or GitHub settings, spending money and handing over to an oo bot each still need Joe's explicit approval. Redeploys follow the procedure in [OPS.md](OPS.md#redeploy-procedure-github-pages).

**Chosen route: A (public repo + GitHub Pages), now live.** Route B (Railway) stays documented as an alternative.

### Route A (chosen): public repo + GitHub Pages (free)

GitHub Pages is free for **public** repositories. Pages from a **private** repo needs a paid GitHub plan (see [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages) and [GitHub pricing](https://github.com/pricing)).

1. [x] **`joe2far/wildspot` is public.** Joe approved this on condition of (a) a full git-history secrets scan and (b) a `LICENSE` file in the launch PR. Before going public, branch history was rewritten to replace personal emails with GitHub noreply addresses; Joe accepted the known exception that the closed PR #1's retained ref `refs/pull/1/head` still reaches an old commit containing a personal email (details in [OPS.md](OPS.md#commit-identity)). Making a repo public cannot be quietly undone: forks and caches may persist.
2. [x] **Secrets scan of the existing history:** on 29 Dec 2026, gitleaks 8.30.1 ran `gitleaks detect --log-opts=--all` on a mirror clone of `joe2far/wildspot` covering all branches and PR refs (4 commits, up to the pre-rewrite `b9c73ee`): **0 leaks**. Commit IDs from before the history rewrite no longer match current `main`.
3. [x] **Software licence:** [MIT](LICENSE), added in the launch PR. See [License](#license).
4. [ ] **Domain (prepared, not live):** currently live on the free `https://joe2far.github.io/wildspot/` (deployed from the old `build:pages`, which is now `BASE_PATH=/wildspot npm run build:pages`). Moving to the custom domain `wildspotmap.com` is prepared in code (`npm run build:pages` now builds for the root with `CNAME`; see [Custom domain and legacy build](#custom-domain-and-legacy-build)); the live site is unchanged until a redeploy. It still needs DNS records, the Pages custom-domain setting, and "Enforce HTTPS". Registering a domain would be a cost for Joe to approve.
5. [x] **Pages enabled and first deployment done** (29 Dec 2026, with Joe's approval): Pages serves branch `gh-pages`, path `/`. `gh-pages` is an independent branch containing only the `out/` build output (including `.nojekyll`, so `_next/` is served). Initial deployment commit `e58a4ad`, built from `main` `f8f9265`. There is no deploy workflow; merging to `main` does not redeploy.
6. [ ] Note the trade-off: the static site calls iNaturalist from visitors' browsers with the browser's User-Agent (see Architecture). iNaturalist recommends a custom User-Agent only where the environment allows it, which browsers don't.

### Route B (alternative): Railway (repo can stay private)

1. [ ] **Joe approves the spend.** Railway's Hobby plan is $5/month minimum usage with extra usage billed on top; Railway also lists a Free plan (see [Railway pricing](https://railway.com/pricing), checked 29 Dec 2026).
2. [ ] Create a service from the repo (Joe, or with Joe's approval). [railway.json](railway.json) sets build `npm run build`, start `npm run start` (Next.js reads `PORT`), and a health check on `/`.
3. [ ] Set `INAT_USER_AGENT` to identify the app, with a contact URL you are happy to publish.
4. [ ] Run a **single instance**: the cache and rate limiter are in-memory per process. Scaling out multiplies the request rate to iNaturalist.
5. [ ] Domain: Railway-provided domain or a custom domain (cost and DNS decision for Joe).

### Both routes

- [ ] **NC/ND licences:** by default WildSpot shows CC BY-NC, BY-NC-SA and BY-NC-ND content, which is most of iNaturalist (CC BY-NC is iNaturalist's default licence). That is fine for a **non-commercial** site. If WildSpot ever carries ads, sponsorship or paid features, set `NEXT_PUBLIC_INAT_LICENSES=cc0,cc-by,cc-by-sa` (fewer photos) or get legal advice. ND content must not be modified; thumbnails are letterboxed, not cropped.
- [x] **iNaturalist API guidance:** the [API recommended practices](https://www.inaturalist.org/pages/api+recommended+practices) (revised 27 Feb 2025) were read on 29 Dec 2026 and confirm the ~1 req/s and ~10k requests/day figures, delays/back-off on 429, and a custom User-Agent where the environment allows it. The client already matches this.
- [ ] **iNaturalist Terms of Use:** review the [Terms of Use](https://www.inaturalist.org/terms) before launch. Consider contacting iNaturalist if traffic is expected to be high.
- [ ] **OSM tile usage policy:** `tile.openstreetmap.org` is a donated service with a [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). It requires visible attribution (done), forbids heavy use, and may block apps without notice. For meaningful traffic, move to a commercial or self-hosted tile provider (a cost decision).
- [ ] **Manual smoke checks** on the deployed URL (29 Dec 2026: page and all 34 published files loaded and matched the build; live observations and photos displayed; attribution visible; an observation detail page worked. Items not ticked below have not been recorded as checked):
  - [ ] map loads with tiles; markers/clusters appear around Dublin
  - [ ] "Data from iNaturalist" and the OpenStreetMap credit are visible with the bottom sheet collapsed **and** expanded, on a phone and on desktop
  - [ ] each observation card and map popup shows photo credit + licence link, observer link, observation licence and "View on iNaturalist"
  - [ ] search "fox": thumbnails show credit + licence; selecting a result filters the map
  - [ ] the "Details" link opens `/observation/?id=…` with photo and observation credits (check basePath on Pages)
  - [ ] the location button centres the map (permission prompt appears; denying it is handled)
  - [ ] DevTools → Network: only `api.inaturalist.org` (static) or `/api/*` (server), plus OSM tiles and iNaturalist photo hosts (and `static.cloudflareinsights.com` / `cloudflareinsights.com` when analytics is enabled)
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

## License

WildSpot's source code is released under the [MIT License](LICENSE).

The MIT License covers only this repository's code. Content the app displays keeps its own licence:

- **iNaturalist observations and photos** belong to their observers and photographers and are shown under each item's own CC0 or Creative Commons licence, as credited next to it. They are not covered by the MIT License.
- **OpenStreetMap** map data is © OpenStreetMap contributors, available under the [Open Database License (ODbL)](https://www.openstreetmap.org/copyright).

## Acknowledgments

- **iNaturalist** and its observers and photographers. Each photo and observation is credited individually.
- **OpenStreetMap** contributors for map data.
- **Leaflet**, **leaflet.markercluster** and **shadcn/ui**.
