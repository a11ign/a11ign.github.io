Refs A11-560

`wrangler.jsonc` (copied from danielbeck.dev) makes the built site a static-assets Worker named `a11ign` with custom domains `www.a11ign.com` and `a11ign.com`, Astro's `404.html` as the not-found page, and no workers.dev or preview URLs. `.github/workflows/deploy-cloudflare.yml` builds main and runs `npx wrangler deploy` (wrangler pinned as a dev dependency) on every push to main and on `workflow_dispatch`, using the `CLOUDFLARE_API_TOKEN` secret and the `CLOUDFLARE_ACCOUNT_ID` variable; without them it warns and skips. GitHub Pages is unchanged.

Acceptance:

```bash
# GitHub's workflow schema accepts the file
npx --yes @action-validator/cli@0.6.0 .github/workflows/deploy-cloudflare.yml
# wrangler reads the config and finds the built site (no Cloudflare account needed for a dry run)
npm run build && npx wrangler deploy --dry-run
```

What this cannot show before merge: the deploy itself, which needs the chairman's token and runs only on main. Shown live on A11-560: a `deploy-cloudflare.yml` run on main succeeds and https://www.a11ign.com and https://a11ign.com answer 200.
