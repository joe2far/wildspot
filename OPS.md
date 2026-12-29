# WildSpot Operations (stub)

_Updated 29 Dec 2026. Prepared for a possible future handover to an "oo" manager bot. **No handover has happened.** The current owner/manager is Devsy. A handover needs Joe's explicit approval._

## Ownership

| Role | Who |
| --- | --- |
| Product owner / approver | Joe |
| Current manager | Devsy |
| Future manager | oo bot (only after Joe approves the handover) |

## Approval gates (always Joe)

Merging to `main` · any deployment (any push to `gh-pages`, including rollbacks) · changing repo visibility or GitHub settings (including Pages settings) · creating Railway services · adding paid services or spending money · handing over to an oo bot.

## Environments

- **Production: GitHub Pages**, https://joe2far.github.io/wildspot/ (free; no custom domain; domain decision still open).
  - First launched 29 Dec 2026, around 01:00 Europe/Dublin (= UTC in winter), with Joe's approval.
  - Source: Settings → Pages → "Deploy from a branch", branch **`gh-pages`**, path **`/` (root)**.
  - `gh-pages` is an independent (orphan) branch that contains only the static build output of `npm run build:pages` (basePath `/wildspot`), including `.nojekyll` so `_next/` is served.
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
   npm run build:pages          # writes out/ with basePath /wildspot
   ```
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
   find . -type f -not -path './.git' -not -path './.git/*' | sed 's|^\./||' | while read -r f; do
     curl -fsS "https://joe2far.github.io/wildspot/$f" | cmp -s - "$f" || echo "MISMATCH $f"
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

## TODO before handover

- Record the domain decision and any accounts and secrets (where they live, not their values). Hosting: GitHub Pages from `gh-pages`.
- Define who receives alerts
- Agree the oo bot's permissions (should mirror the approval gates above)
