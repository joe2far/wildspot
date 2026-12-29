# WildSpot Roadmap

_Last updated: 29 Dec 2026 by Devsy (current owner/manager). No handover has happened._

## Current state

- **Branch `feat/launch-ready`: implemented, awaiting Joe's review. Not merged, not deployed, repo still private.**
- MVP map (Leaflet + OSM, clustering, category filters, species search) works in two build modes:
  - server build (`npm run build`): `/api/*` proxy with an identifying User-Agent and a shared cache (Railway-ready, `railway.json`)
  - static export (`npm run build:static`, `npm run build:pages` for `/wildspot` basePath): browser calls iNaturalist directly (GitHub Pages-ready)
- Attribution: photo credit and licence, observer, observation licence, link to iNaturalist, and "Data from iNaturalist" + OSM in page headers. Only CC0/CC content is shown.
- API politeness: 1 req/s throttle, 10k/day budget, TTL cache, in-flight dedupe, 429 back-off, debounced map movement and search, visible error states.
- Security: map popups are built with DOM `textContent` and http(s)-only URLs (XSS fix with regression tests).
- Quality gates: lint, type-check, 45 unit tests, Playwright smoke tests for both builds (mocked network), and CI on PRs/pushes to `main` (no deploy). `npm audit`: 0 vulnerabilities (29 Dec 2026).

## Next steps (need Joe's decisions)

1. Review and merge `feat/launch-ready` (Joe).
2. Choose a hosting route: **A)** public repo + GitHub Pages (free), or **B)** Railway (usage cost, repo stays private). See README "Launch checklist".
3. Choose a software licence (no `LICENSE` file yet) and a domain.
4. Confirm the non-commercial stance (NC content is shown by default).
5. Read iNaturalist's API recommended practices and Terms of Use (they could not be fetched during preparation).

## Milestones

| Milestone | Status |
| --- | --- |
| M0: MVP map | Done (merged, PR #1) |
| M1: Launch readiness (CI, tests, attribution, licensing, static export, docs) | Implemented on `feat/launch-ready`, awaiting review |
| M2: First public launch (Pages or Railway) | Blocked on Joe's approval |
| M3: Post-launch hardening | Not started |

### M3 candidates

- PNG app icons (192/512 + apple-touch-icon); currently only the SVG favicon
- Service worker for real offline support (README no longer claims offline)
- Tile provider for production traffic (OSM tile policy)
- Search-by-map-bounds instead of a fixed 10 km radius; pagination beyond 200 results
- Shared cache/rate limiter (e.g. Redis) if the server build ever runs more than one instance
- Migrate `next lint` to the ESLint CLI before Next 16; plan the Next 16 upgrade
- Accessibility pass (keyboard access to map markers, bottom sheet)

## Constraints and standing rules

- Never merge to `main`, deploy, change repo visibility, add paid services, spend money, or hand over to an oo bot **without Joe's explicit approval**.
- Only openly licensed (CC0/CC) iNaturalist content. Never republish all-rights-reserved content. Keep attribution visible.
- Respect iNaturalist's rate guidance (~1 req/s, ~10k/day, back off on 429) and obscured locations. Never log user locations.
- No workflow may deploy automatically on merge.
- Update ROADMAP.md and CLAUDE.md in the same change as every feature.
