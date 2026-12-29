# WildSpot Operations

_Updated 29 Dec 2026. Devsy handed WildSpot over to oo-wildspot · App operating officer on 29 Dec 2026. Devsy can help on request._

## Ownership

| Role | Who |
| --- | --- |
| Product owner / approver | Joe |
| Current manager | oo-wildspot · App operating officer (since 29 Dec 2026) |
| Previous manager | Devsy (can help on request) |

## Approval gates (always Joe)

Merging to `main` · any deployment (any push to `gh-pages`, including rollbacks) · changing repo visibility or GitHub settings (including Pages settings) · creating Railway services · adding paid services or spending money · creating or changing DNS records · handing over to an oo bot.

## Environments

- **Production: GitHub Pages**, https://wildspotmap.com/ since 29 Dec 2026, 21:03 Europe/Dublin. The old address https://joe2far.github.io/wildspot/ redirects there. Joe bought `wildspotmap.com` through Cloudflare Registrar ($11.17/year); it expires 29 Dec 2027 and auto-renew is on. See [Custom domain cutover](#custom-domain-cutover-wildspotmapcom).
  - First launched 29 Dec 2026, around 01:00 Europe/Dublin (= UTC in winter), with Joe's approval.
  - Source: Settings → Pages → "Deploy from a branch", branch **`gh-pages`**, path **`/` (root)**.
  - `gh-pages` is an independent (orphan) branch that contains only the static build output of `npm run build:pages` (initial deployment: basePath `/wildspot`; since the custom-domain cutover: root), including `.nojekyll` so `_next/` is served.
  - Initial deployment commit: `e58a4ad078c63d55e74db71a6f7cb5abdfdc2807`, built from `main` `f8f9265fc62eff88ba7064dbd3ed4e0f41525814` (merge of PR #51).
  - Verified live on 29 Dec 2026: the page and all 34 published files loaded and matched the build; live iNaturalist observations and photos displayed; attribution was visible; an observation detail page worked.
  - **Merging to `main` does not redeploy.** There is no deploy workflow (CI is read-only and must stay that way). The live site changes only when someone pushes to `gh-pages` with Joe's approval.
- **Repository:** `joe2far/wildspot` is public.
- **Railway (alternative, not used):** server build, `railway.json`. Hobby plan $5/month minimum usage plus extra usage; a Free plan is also listed (checked 29 Dec 2026). Needs Joe's approval for any spend or service creation.

## Commit identity

- All new commits must use **`Joe Farrell <1777210+joe2far@users.noreply.github.com>`** as both author and committer, e.g.
  `GIT_AUTHOR_NAME="Joe Farrell" GIT_AUTHOR_EMAIL="1777210+joe2far@users.noreply.github.com" GIT_COMMITTER_NAME="Joe Farrell" GIT_COMMITTER_EMAIL="1777210+joe2far@users.noreply.github.com" git commit ...`
- Never write personal email addresses in the repo, commit messages or docs.
- Merges made through GitHub's web UI/API have previously recorded Joe's personal email. Until Joe changes his GitHub email privacy settings, merge PRs (with Joe's approval) **locally** instead: `git merge --no-ff` on an up-to-date `main` with the noreply identity above, then push with a lease (`git push --force-with-lease=main:<expected-old-main-sha> origin main`). This is how PR #51 was merged.
- History note: before the repo went public, branch history was rewritten to replace personal emails with noreply addresses. Joe explicitly accepted one known exception: the closed PR #1's GitHub-retained ref `refs/pull/1/head` (`5fddffd`) still reaches old commit `1cb1f94`, which contains a personal email address. The other original commits (`770964d`, `b9c73ee`) may also remain retrievable by their old commit IDs. GitHub-retained PR refs can't be removed by pushing; only GitHub Support can purge them.

## Redeploy procedure (GitHub Pages)

The custom-domain build must only be deployed as part of, or after, the [custom domain cutover](#custom-domain-cutover-wildspotmapcom).

Run from a local clone of `joe2far/wildspot`. Every step that pushes needs Joe's approval first.

1. **Get Joe's explicit approval** for this deployment (which `main` commit is going live).
2. **Build from a clean, up-to-date `main`:**
   ```bash
   git switch main
   git pull --ff-only origin main
   test -z "$(git status --porcelain)" || { echo "working tree not clean"; exit 1; }
   SRC=$(git rev-parse HEAD)
   npm ci
   npm run lint
   npm run typecheck
   npm test
   npm run build:pages          # writes out/ for the root of https://wildspotmap.com
   test "$(cat out/CNAME)" = wildspotmap.com || { echo "missing or wrong out/CNAME"; exit 1; }
   ```
   For analytics, pass `NEXT_PUBLIC_CF_BEACON_TOKEN` only to the build command, e.g. `NEXT_PUBLIC_CF_BEACON_TOKEN=… npm run build:pages`, and use the same token on every deployment. The unit tests expect the variable to be unset and fail if it is exported for the whole session. For a legacy rollback build only, use `BASE_PATH=/wildspot npm run build:pages` and skip the `CNAME` check.
3. **Prepare `gh-pages` in a separate temporary worktree** and replace its contents with `out/`:
   ```bash
   git fetch origin gh-pages
   PAGES_DIR="$(mktemp -d)/gh-pages"
   git worktree add -B gh-pages "$PAGES_DIR" origin/gh-pages
   find "$PAGES_DIR" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
   cp -a out/. "$PAGES_DIR"/                       # includes hidden files such as .nojekyll
   test -f "$PAGES_DIR/.nojekyll" || touch "$PAGES_DIR/.nojekyll"
   ```
4. **Scan, then commit and push** (normal push; `gh-pages` only moves forward, so no force is needed):
   ```bash
   gitleaks dir --redact -v "$PAGES_DIR"          # must report no leaks
   find "$PAGES_DIR" -name '.env*' -not -path '*/.git*'   # must print nothing
   git -C "$PAGES_DIR" add -A
   git -C "$PAGES_DIR" status --short             # review what changes
   GIT_AUTHOR_NAME="Joe Farrell" GIT_AUTHOR_EMAIL="1777210+joe2far@users.noreply.github.com" \
   GIT_COMMITTER_NAME="Joe Farrell" GIT_COMMITTER_EMAIL="1777210+joe2far@users.noreply.github.com" \
     git -C "$PAGES_DIR" commit -m "Deploy WildSpot from main $SRC"
   git -C "$PAGES_DIR" push origin gh-pages
   ```
5. **Wait for the Pages build, then verify the live site:**
   ```bash
   gh api repos/joe2far/wildspot/pages/builds/latest --jq '.status, .commit, .error.message'
   ```
   Repeat until `status` is `built` and `commit` is the new `gh-pages` commit (`errored` means investigate before retrying). Then check that every published file is live and matches the build:
   ```bash
   cd "$PAGES_DIR"
   SITE_URL=https://wildspotmap.com               # legacy rollback: https://joe2far.github.io/wildspot
   find . -type f -not -path './.git' -not -path './.git/*' | sed 's|^\./||' | while read -r f; do
     curl -fsS "$SITE_URL/$f" | cmp -s - "$f" || echo "MISMATCH $f"
   done
   ```
   (Pages may take a minute to refresh its CDN; re-run if only a few files mismatch.) Then do the browser checks: live observations and photos load, attribution and "Data from iNaturalist"/OSM credits are visible, and an observation detail page works. Finally `git worktree remove "$PAGES_DIR"` and record the deployment (source commit, `gh-pages` commit, date) in ROADMAP.md.

## Rollback

With Joe's approval, put the earlier site back **in a new commit** on `gh-pages` and push normally (no force push, no history rewrite):

```bash
# in a gh-pages worktree prepared as in step 3 (before replacing contents)
git -C "$PAGES_DIR" revert --no-edit <bad-gh-pages-commit>
# or restore a known-good deployment exactly:
git -C "$PAGES_DIR" rm -r -q .
git -C "$PAGES_DIR" checkout <good-gh-pages-commit> -- .
# commit with the noreply identity above, e.g. "Roll back to <good-gh-pages-commit>", then:
git -C "$PAGES_DIR" push origin gh-pages
```

Then verify as in step 5. The initial known-good deployment is `e58a4ad`.

## Custom domain cutover: wildspotmap.com

**Status: completed on 29 Dec 2026 at 21:03 Europe/Dublin, with Joe's explicit approval.** The steps below remain as a reference.

- PR #52 was merged locally into `main` as `35d678e41aed87472e83090cd52759bf30bee552`.
- Deployed `gh-pages` commit `3d2fca1170828bd3c48a409f2da351c2cabe5e65`, built from that merge, with Cloudflare Web Analytics enabled.
- The nine Cloudflare DNS records were created before the cutover and are DNS only.
- GitHub's certificate covers `wildspotmap.com` and `www.wildspotmap.com` (approved, expires 29 Mar 2027); Enforce HTTPS is on.
- All 36 published files matched the build; desktop and mobile browser checks showed live observations, tiles and attribution. `www` and the old GitHub Pages URLs redirect to the new domain.
- Immediately after deployment, the cached HTTP homepage still returned 200, while other HTTP paths redirected to HTTPS.
- Privacy note: setting the custom domain through the API made GitHub create its own `gh-pages` commit `2ee5819` ("Create CNAME"), whose author is Joe's personal email. All commits made during the manual merge and deployment use the noreply identity. In a future domain change, pushing a build that already contains `CNAME` may avoid GitHub creating that commit.

Joe buys `wildspotmap.com` himself through Cloudflare Registrar (quoted at $11.17/year on 29 Dec 2026). Then get Joe's explicit approval for the cutover: merging the custom-domain change, creating DNS records, changing GitHub Pages settings and deploying to `gh-pages`. Merging alone does not deploy.

1. **Confirm the domain and Cloudflare zone.** After purchase, confirm the `wildspotmap.com` zone is active in Joe's Cloudflare account and list its existing DNS records.
2. **Recommended: verify the domain with GitHub.** In Joe's personal GitHub settings → Pages → Verified domains, add `wildspotmap.com`, create the TXT record GitHub gives (`_github-pages-challenge-joe2far`) in Cloudflare, and click Verify. Keep that TXT record. See [Verifying your custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).
3. **Merge and build.** Merge the reviewed PR locally with the noreply identity ([Commit identity](#commit-identity)). Run steps 1–2 of [Redeploy procedure](#redeploy-procedure-github-pages) with `BASE_PATH` unset, so `npm run build:pages` builds for the root. Check `out/CNAME` is `wildspotmap.com`, `out/.nojekyll` exists and the exported assets start at `/_next/`. Do not push the root build to `gh-pages` before doing the rest of this cutover: the published `CNAME` itself activates the custom domain.
4. **Set the GitHub Pages custom domain**, before creating the DNS records that point to GitHub (GitHub recommends this order to prevent takeovers):
   ```bash
   gh api -X PUT repos/joe2far/wildspot/pages -f cname=wildspotmap.com
   ```
   Or use repository Settings → Pages → Custom domain → `wildspotmap.com` → Save. GitHub may create its own commit adding `CNAME` to `gh-pages`; see the privacy note above. Fetch the latest `gh-pages` afterwards before preparing the deployment.
5. **Immediately deploy the root build** using steps 3–4 of [Redeploy procedure](#redeploy-procedure-github-pages), starting the worktree from the latest `origin/gh-pages`. Confirm the staged deployment contains `CNAME` = `wildspotmap.com`. Create the DNS records in step 6 as soon as the root build is pushed, and do not delete or replace `CNAME` in later deployments.
6. **Create Cloudflare DNS records** for zone `wildspotmap.com`:

   | Type | Name | Value | Proxy status |
   | --- | --- | --- | --- |
   | `A` | `@` | `185.199.108.153` | DNS only (grey cloud) |
   | `A` | `@` | `185.199.109.153` | DNS only (grey cloud) |
   | `A` | `@` | `185.199.110.153` | DNS only (grey cloud) |
   | `A` | `@` | `185.199.111.153` | DNS only (grey cloud) |
   | `AAAA` | `@` | `2606:50c0:8000::153` | DNS only (grey cloud) |
   | `AAAA` | `@` | `2606:50c0:8001::153` | DNS only (grey cloud) |
   | `AAAA` | `@` | `2606:50c0:8002::153` | DNS only (grey cloud) |
   | `AAAA` | `@` | `2606:50c0:8003::153` | DNS only (grey cloud) |
   | `CNAME` | `www` | `joe2far.github.io` | DNS only (grey cloud) |

   Use TTL Auto. Point `www` at `joe2far.github.io`, without `/wildspot`. Remove conflicting parking records for `@` or `www` only after checking them and getting Joe's approval; keep NS, MX and verification TXT records. Do not add wildcard records.
   Keep all records **DNS only (grey cloud)** at least until GitHub has issued the certificate, because a proxy can interfere with certificate issuance. Leaving them DNS only afterwards is recommended; Cloudflare Web Analytics works through the JS beacon without the proxy. If proxying is enabled later, get Joe's approval, use Cloudflare SSL/TLS mode **Full (strict)**, and avoid enabling both automatic and manual analytics beacons.
7. **Check DNS.** Changes can take up to 24 hours.
   ```bash
   dig wildspotmap.com +short A
   dig wildspotmap.com +short AAAA
   dig www.wildspotmap.com +short CNAME
   ```
   If the zone has CAA records, at least one must allow `letsencrypt.org`.
8. **Enforce HTTPS.** Wait for GitHub to issue the Let's Encrypt certificate. This usually takes several minutes to an hour; Enforce HTTPS can take up to 24 hours to become available.
   ```bash
   gh api repos/joe2far/wildspot/pages --jq '{cname, status, html_url, https_enforced, https_certificate}'
   ```
   Once `https_certificate.state` is `approved`, enable **Enforce HTTPS** in Settings → Pages, or run (with Joe's approval):
   ```bash
   gh api -X PUT repos/joe2far/wildspot/pages -F https_enforced=true
   ```
   If provisioning stalls, GitHub's remedy is to remove and re-add the custom domain; do that only with Joe's approval, and keep the domain verified.
9. **Verify** HTTPS, HTTP redirects, `www`, old links and the site itself:
   ```bash
   for u in http://wildspotmap.com/ https://wildspotmap.com/ https://www.wildspotmap.com/ \
            https://joe2far.github.io/wildspot/ 'https://joe2far.github.io/wildspot/observation/?id=422474436'; do
     echo "== $u"; curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' "$u"
   done
   ```
   Check that `http://wildspotmap.com/` redirects to HTTPS and `www.wildspotmap.com` redirects to the apex. Then do the file comparison and browser checks in the redeploy procedure, including the location button (geolocation requires HTTPS). Record the deployment and domain renewal date in ROADMAP.md, and update the repository's About website field if desired (with Joe's approval).

Never disable GitHub Pages or remove the custom domain while DNS still points to GitHub without first removing those DNS records or having verified the domain; a dangling domain can be taken over.

### Old GitHub Pages links

The current GitHub Pages documentation describes pointing the default domain to a custom domain, and documents automatic redirects between the apex and `www`, but it does not spell out the redirect from a project's default URL ([Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), checked 29 Dec 2026).

A live check of another project site on 29 Dec 2026 showed a permanent redirect that removes the project prefix and keeps the rest of the path and the query:

- `https://twbs.github.io/bootstrap/docs/5.3/getting-started/introduction/?x=1` → `301` → `http://getbootstrap.com/docs/5.3/getting-started/introduction/?x=1`

WildSpot should therefore redirect `https://joe2far.github.io/wildspot/` → `https://wildspotmap.com/` and `https://joe2far.github.io/wildspot/observation/?id=…` → `https://wildspotmap.com/observation/?id=…`. Verify this after cutover. Until the new certificate works, old links may also fail for visitors, so finish the cutover in one session. Browsers cache permanent (301) redirects, which can affect a later rollback.
Browser permissions and installed web apps are tied to the old origin: visitors may need to grant location permission again and reinstall the web app on the new domain.

### Roll back the custom domain

Only with Joe's approval:

1. Prefer restoring the domain setup first if the problem is only DNS or the certificate.
2. To return fully to https://joe2far.github.io/wildspot/: remove the nine Cloudflare web records above (keep the verification TXT record), then remove the custom domain in Settings → Pages (`echo '{"cname": null}' | gh api -X PUT repos/joe2far/wildspot/pages --input -`).
3. Restore deployment `e58a4ad` as a new commit using [Rollback](#rollback), or build with `BASE_PATH=/wildspot npm run build:pages` (this omits `out/CNAME`) and deploy it. Check that the published branch has no `CNAME` and that `gh api repos/joe2far/wildspot/pages` shows `cname: null`.
4. Verify https://joe2far.github.io/wildspot/ and HTTPS. Revert the source change in a separate PR if `main` should also return to the old build.

### Cloudflare Web Analytics

Free and cookieless; the manual JS-snippet site for WildSpot was created on 29 Dec 2026 (site tag `132cf322ea264b33aa23dc141443b563`, auto-install off) and is live in the custom-domain deployment. Get the public site token from Cloudflare → Web Analytics.

1. After cutover, with Joe's approval, add `wildspotmap.com` as a manual JS-snippet site in Cloudflare → Analytics → Web Analytics.
2. Read its public site token and set `NEXT_PUBLIC_CF_BEACON_TOKEN` for every subsequent approved Pages build. Rebuild and deploy manually. With the variable unset, the site renders no beacon. Do not reuse another site's token.
3. Confirm the beacon loads and report usage (visits, page views) to Joe. If usage grows, flag the OSM tile caveat below.

## OpenStreetMap tile usage

The map uses the free donated server `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. It is not intended for heavy traffic: capacity is limited, there is no SLA, and OSM may block access without notice ([tile usage policy](https://operations.osmfoundation.org/policies/tiles/)). Keep OSM attribution visible, send normal browser Referer headers, and do not prefetch or bulk-download tiles. Flag it to Joe if usage grows, and propose another tile provider; any paid provider needs his approval.

## Installed app icons

Deployed on 29 Dec 2026 at 21:24 Europe/Dublin with Joe's explicit approval. PR #53 was merged into `main` as `5e01591012877cfaff2c04f891cbe6b80f7ed5aa` and deployed as `gh-pages` `81d241bb6d8fcec4c8924dc1e8ee455132ab3f85`. The icons and favicon use a white leaf on green. All 41 published files matched the build, and live iNaturalist observations and analytics remained present. The previous deployment is `3d2fca1`.

The manifest provides full-bleed maskable 192px and 512px icons in `public/icons/`, rounded `any` icons in the same sizes, and `public/apple-touch-icon.png`. After deploying a changed icon, Chrome on Android may take a while to refresh an installed app's icon; removing and reinstalling the app applies it immediately.

## Routine checks

- CI green on `main`; `npm audit` clean (re-run monthly and after dependency updates)
- Live site up and the deployed `gh-pages` commit matches the intended `main` commit
- iNaturalist errors or 429s visible to users? (server mode: look for `[api/...] iNaturalist rate limited` in logs; logs never contain coordinates)
- OSM tile usage still within policy
- Attribution still visible after UI changes (Playwright smoke tests cover this)

## Incident basics

- iNaturalist rate limiting: users see an error banner and the client backs off automatically. If it persists, reduce traffic (longer cache TTLs in `lib/constants.ts`) or contact iNaturalist.
- Licensing complaint: narrow `NEXT_PUBLIC_INAT_LICENSES`, rebuild and redeploy (with Joe's approval). Content is fetched live, so removed or relicensed content disappears once caches expire (≤ 1 h).
- Bad deployment: see [Rollback](#rollback) (needs Joe's approval, like any deployment).

## TODO after handover

- Optionally verify wildspotmap.com in Joe's GitHub account (GitHub recommends this to prevent domain takeover).
- Define who receives alerts.
- Weekly short summary to Joe via Chiefsy; otherwise stay quiet.
