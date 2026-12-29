# WildSpot Operations (stub)

_Stub prepared 29 Dec 2026 for a possible future handover to an "oo" manager bot. **No handover has happened.** The current owner/manager is Devsy. A handover needs Joe's explicit approval._

## Ownership

| Role | Who |
| --- | --- |
| Product owner / approver | Joe |
| Current manager | Devsy |
| Future manager | oo bot (only after Joe approves the handover) |

## Approval gates (always Joe)

Merging to `main` · any deployment · changing repo visibility or GitHub settings · creating Railway services · adding paid services or spending money · handing over to an oo bot.

## Environments

None deployed yet. The candidate routes (see README "Launch checklist") are:

- GitHub Pages (static export, `npm run build:pages`): `https://joe2far.github.io/wildspot/`. Requires a public repo.
- Railway (server build, `railway.json`): private repo, usage-based cost.

## Routine checks (once live)

- CI green on `main`; `npm audit` clean (re-run monthly and after dependency updates)
- iNaturalist errors or 429s visible to users? (server mode: look for `[api/...] iNaturalist rate limited` in logs; logs never contain coordinates)
- OSM tile usage still within policy
- Attribution still visible after UI changes (Playwright smoke tests cover this)

## Incident basics

- iNaturalist rate limiting: users see an error banner and the client backs off automatically. If it persists, reduce traffic (longer cache TTLs in `lib/constants.ts`) or contact iNaturalist.
- Licensing complaint: narrow `NEXT_PUBLIC_INAT_LICENSES` and rebuild. Content is fetched live, so removed or relicensed content disappears once caches expire (≤ 1 h).
- Rollback: redeploy the previous commit (needs Joe's approval, like any deployment).

## TODO before handover

- Record the chosen hosting route, domain and any accounts and secrets (where they live, not their values)
- Define who receives alerts
- Agree the oo bot's permissions (should mirror the approval gates above)
