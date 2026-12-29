# WildSpot Roadmap

_Last updated: 29 Dec 2026 by Devsy (current owner/manager). No handover has happened._

## Current state

- **Branch `feat/launch-ready`: implemented, awaiting Joe's review. Not merged, not deployed, repo still private.**
- **Launch route: GitHub Pages (chosen).** Railway stays documented as an alternative. Domain still undecided.
- **Public repo: conditionally approved by Joe**, pending Joe's review of the secrets scan and the addition of `LICENSE` (now in this PR). Joe makes the visibility change separately.
- **Secrets scan (29 Dec 2026):** gitleaks 8.30.1, `gitleaks detect --log-opts=--all` on a mirror clone covering all branches and PR refs (4 commits, up to `b9c73ee`): 0 leaks. The `feat/launch-ready` commits were not on the remote then and still need scanning.
- **Licence:** code is MIT ([LICENSE](LICENSE)); iNaturalist and OpenStreetMap content keep their own licences.
- **iNaturalist API guidance verified** (recommended practices, revised 27 Feb 2025, read 29 Dec 2026): ~1 req/s, ~10k requests/day, delays/back-off on 429, custom User-Agent where the environment allows it.
- MVP map (Leaflet + OSM, clustering, category filters, species search) works in two build modes:
  - server build (`npm run build`): `/api/*` proxy with an identifying User-Agent and a shared cache (Railway-ready, `railway.json`)
  - static export (`npm run build:static`, `npm run build:pages` for `/wildspot` basePath): browser calls iNaturalist directly (GitHub Pages-ready)
- Attribution: photo credit and licence, observer, observation licence, link to iNaturalist, and "Data from iNaturalist" + OSM in page headers. Only CC0/CC content is shown.
- API politeness: 1 req/s throttle, 10k/day budget, TTL cache, in-flight dedupe, 429 back-off, debounced map movement and search, visible error states.
- Security: map popups are built with DOM `textContent` and http(s)-only URLs (XSS fix with regression tests).
- Quality gates: lint, type-check, 45 unit tests, Playwright smoke tests for both builds (mocked network), and CI on PRs/pushes to `main` (no deploy). `npm audit`: 0 vulnerabilities (29 Dec 2026).

## Next steps (need Joe's decisions)

1. Review the secrets scan (Joe) and re-scan once the `feat/launch-ready` commits are pushed, before the visibility change.
2. Review and merge `feat/launch-ready` (Joe).
3. Make the repo public (Joe, separately), then enable GitHub Pages and approve the first deployment (manual only). See README "Launch checklist".
4. Choose a domain: `joe2far.github.io/wildspot/` or a custom domain (cost for Joe to approve).
5. Confirm the non-commercial stance (NC content is shown by default).
6. Review iNaturalist's [Terms of Use](https://www.inaturalist.org/terms).

## Milestones

| Milestone | Status |
| --- | --- |
| M0: MVP map | Done (merged, PR #1) |
| M1: Launch readiness (CI, tests, attribution, licensing, static export, docs) | Implemented on `feat/launch-ready`, awaiting review |
| M2: First public launch (GitHub Pages chosen) | Blocked on Joe's review, visibility change and deployment approval |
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
