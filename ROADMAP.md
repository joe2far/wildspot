# WildSpot Roadmap

_Last updated: 29 Dec 2026 by oo-wildspot · App operating officer (current manager; Devsy handed WildSpot over on 29 Dec 2026)._

## Current state

- **Live at https://wildspotmap.com/ since 29 Dec 2026, 21:03 Europe/Dublin.** First launched 29 Dec 2026, around 01:00 Europe/Dublin (= UTC) at https://joe2far.github.io/wildspot/, which now redirects to the custom domain. Hosted on free GitHub Pages; Joe bought the domain through Cloudflare Registrar ($11.17/year, renews 29 Dec 2027). Deployed with Joe's approval.
- **Custom domain cutover (PR #52):** merged as `35d678e41aed87472e83090cd52759bf30bee552`; deployed as `gh-pages` `3d2fca1170828bd3c48a409f2da351c2cabe5e65`. HTTPS enforced; Cloudflare Web Analytics enabled. All 36 published files matched the build.
- **Merged:** with Joe's approval, PR #51 (`feat/launch-ready`) was merged into `main` on 29 Dec 2026 as `f8f9265fc62eff88ba7064dbd3ed4e0f41525814`.
- **Repo `joe2far/wildspot` is public.**
- **Hosting:** GitHub Pages serves branch `gh-pages`, path `/` (root). `gh-pages` is an independent branch holding only static build output (`npm run build:pages`). Initial deployment commit: `e58a4ad078c63d55e74db71a6f7cb5abdfdc2807`, built from `main` `f8f9265`. **Merging to `main` does not redeploy**: every deployment is a manual push to `gh-pages` with Joe's approval (procedure in [OPS.md](OPS.md#redeploy-procedure-github-pages)). Railway stays documented as an alternative.
- **Verified live (29 Dec 2026):** the page and all 34 published files loaded and matched the build; live iNaturalist observations and photos displayed; attribution was visible; an observation detail page worked.
- **Email history:** before going public, branch history was rewritten to replace personal email addresses with GitHub noreply addresses. Joe explicitly accepted one exception: the closed PR #1's GitHub-retained ref `refs/pull/1/head` (`5fddffd`) still reaches old commit `1cb1f94`, which contains a personal email address. The other original commits (`770964d`, `b9c73ee`) may also still be retrievable by their old IDs. All new commits use `Joe Farrell <1777210+joe2far@users.noreply.github.com>` as author and committer (see OPS.md "Commit identity").
- **Secrets scan (29 Dec 2026, before the history rewrite):** gitleaks 8.30.1, `gitleaks detect --log-opts=--all` on a mirror clone covering all branches and PR refs (4 commits, up to the pre-rewrite `b9c73ee`): 0 leaks.
- **Licence:** code is MIT ([LICENSE](LICENSE)); iNaturalist and OpenStreetMap content keep their own licences.
- **iNaturalist API guidance verified** (recommended practices, revised 27 Feb 2025, read 29 Dec 2026): ~1 req/s, ~10k requests/day, delays/back-off on 429, custom User-Agent where the environment allows it.
- MVP map (Leaflet + OSM, clustering, category filters, species search) works in two build modes:
  - server build (`npm run build`): `/api/*` proxy with an identifying User-Agent and a shared cache (Railway-ready, `railway.json`)
  - static export (`npm run build:static`, `npm run build:pages` for the root of wildspotmap.com, or with `BASE_PATH=/wildspot` for the old project address): browser calls iNaturalist directly (the live GitHub Pages site)
- Attribution: photo credit and licence, observer, observation licence, link to iNaturalist, and "Data from iNaturalist" + OSM in page headers. Only CC0/CC content is shown.
- API politeness: 1 req/s throttle, 10k/day budget, TTL cache, in-flight dedupe, 429 back-off, debounced map movement and search, visible error states.
- Security: map popups are built with DOM `textContent` and http(s)-only URLs (XSS fix with regression tests).
- Quality gates: lint, type-check, 45 unit tests, Playwright smoke tests for both builds (mocked network), and CI on PRs/pushes to `main` (read-only, no deploy). `npm audit`: 0 vulnerabilities (29 Dec 2026).

## Next steps (need Joe's decisions)

1. Finish the remaining manual smoke checks on the live site (README "Launch checklist": mobile/desktop bottom-sheet attribution, search, location button, network hosts, manifest).
2. Report the first Cloudflare Web Analytics usage to Joe and keep watching OSM tile usage. Optionally, Joe can verify wildspotmap.com in his GitHub account.
3. Confirm the non-commercial stance (NC content is shown by default).
4. Review iNaturalist's [Terms of Use](https://www.inaturalist.org/terms).
5. Optional (Joe): change GitHub email privacy settings so web UI/API merges stop using a personal email; until then, merge locally with the noreply identity (OPS.md "Commit identity").
6. Pick M3 work and schedule redeploys as features land (each deployment needs Joe's approval).

## Milestones

| Milestone | Status |
| --- | --- |
| M0: MVP map | Done (merged, PR #1) |
| M1: Launch readiness (CI, tests, attribution, licensing, static export, docs) | Done (merged 29 Dec 2026, PR #51, `f8f9265`) |
| M2: First public launch (GitHub Pages) | Done: repo public, live at https://joe2far.github.io/wildspot/ since 29 Dec 2026 (`gh-pages` `e58a4ad`, built from `f8f9265`). Some manual smoke checks still open. |
| M2.1: Custom domain wildspotmap.com + Cloudflare Web Analytics | Done 29 Dec 2026: PR #52 merged as `35d678e`, deployed as `gh-pages` `3d2fca1`; HTTPS enforced, analytics live. |
| M3: Post-launch hardening | Not started |

### M3 candidates

- Done and deployed 29 Dec 2026 (PR #53, `gh-pages` `81d241b` from `main` `5e01591`): PNG app icons (192/512, including full-bleed maskable icons) and a 180px apple-touch-icon; white leaf on brand green, matching favicon; previously only an emoji SVG favicon
- Service worker for real offline support (README no longer claims offline)
- Tile provider for production traffic (OSM tile policy)
- Search-by-map-bounds instead of a fixed 10 km radius; pagination beyond 200 results
- Shared cache/rate limiter (e.g. Redis) if the server build ever runs more than one instance
- Migrate `next lint` to the ESLint CLI before Next 16; plan the Next 16 upgrade
- Accessibility pass (keyboard access to map markers, bottom sheet)

## Constraints and standing rules

- Never merge to `main`, deploy (including any push to `gh-pages`), change repo visibility or GitHub settings, add paid services, spend money, or hand over to an oo bot **without Joe's explicit approval**.
- WildSpot stays free and non-commercial: no ads or paid features, because most iNaturalist content is CC BY-NC.
- Only openly licensed (CC0/CC) iNaturalist content. Never republish all-rights-reserved content. Keep attribution visible.
- Respect iNaturalist's rate guidance (~1 req/s, ~10k/day, back off on 429) and obscured locations. Never log user locations.
- No workflow may deploy automatically on merge. CI stays read-only.
- Commits use `Joe Farrell <1777210+joe2far@users.noreply.github.com>`; never write personal email addresses in the repo.
- Update ROADMAP.md and CLAUDE.md in the same change as every feature.
