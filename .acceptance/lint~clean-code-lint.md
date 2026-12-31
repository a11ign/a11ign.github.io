The checks now run `@hey-proxie/clean-code-lint` and TypeScript over this website, with no rule off and no comment that can turn one off, and nothing is reported. The built pages, the 504 browser tests and the build checks stay as they were, and one test is new: a link's `aria-label` keeps `$&` and `$$` as written.

Acceptance:

```bash
set -euo pipefail
npm ci
npm run lint
npm run typecheck
npx dependabot-config --check
npx playwright install chromium
npm run check
```
