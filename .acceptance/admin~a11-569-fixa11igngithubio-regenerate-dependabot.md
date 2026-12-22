Names the CI workflow (`.github/workflows/checks.yml`) `ci`, so the generated `dependabot-auto.yml`, which starts only after a workflow of that name, can run. The job `gate`, the required check, keeps its name. The toolchain bump, the regenerated workflow, both Octo STS policies and the end of the `pull_request_target` exemption are already on `main` (A11-788); the block below checks them too.

Acceptance: bash -c 'set -euo pipefail; npm ci; npx dependabot-config --check; bash .github/tests/merge-flow.test.sh; grep -qx "name: ci" .github/workflows/checks.yml; for p in approve guard; do f=.github/chainguard/dependabot-$p.sts.yaml; grep -qx "  event_name: workflow_run" $f; grep -qE "^subject(_pattern)?: .*:ref:refs/heads/main$" $f; done; bak=$(mktemp); cp .github/workflows/dependabot-auto.yml $bak; trap "cp $bak .github/workflows/dependabot-auto.yml" EXIT; sed -i "s/^on:$/on:\n  pull_request_target:/" .github/workflows/dependabot-auto.yml; if bash .github/tests/merge-flow.test.sh >/dev/null; then echo "a pull_request_target was not refused"; exit 1; fi; echo PASS'

## Checking the After-merge lines

**Who:** the verifier run the board starts for this ticket's After-merge lines. It needs no person, only `gh` and `jq` on the host.

**When:** after this pull request is on `main` and at least one pull request has since been opened or pushed to (`edited` counts too).

**How:** run the block below as a bash script from any directory. It exits 0 and prints `PASS` when, since the merge, at least one pull-request `ci` run exists, no `dependabot-auto` run ended `startup_failure`, and each of those `ci` runs has a `dependabot-auto` run on `workflow_run` created within 600 seconds of it. A `workflow_run` run sits on `main` and does not name the run that started it, so the two are paired by time.

```bash
set -euo pipefail
repo=${REPO:-a11ign/a11ign.github.io}
since=${SINCE:-$(gh pr view 22 -R "$repo" --json mergedAt --jq .mergedAt)}
[ -n "$since" ] || { echo "FAIL: pull request 22 has not merged"; exit 1; }
runs() { gh api --paginate "repos/$repo/actions/workflows/$1/runs?per_page=100&created=%3E%3D$since" --jq '.workflow_runs[] | {event, conclusion, created_at}' | jq -s .; }
jq -en --argjson window_seconds 600 --argjson ci "$(runs "${CI_FILE:-checks.yml}")" --argjson auto "$(runs dependabot-auto.yml)" '
  [$ci[] | select(.event == "pull_request") | .created_at | fromdate] as $pulls
  | [$auto[] | select(.event == "workflow_run") | .created_at | fromdate] as $followers
  | ([$auto[] | select(.conclusion == "startup_failure")] | length) as $broken
  | ([$pulls[] | select(. as $t | any($followers[]; . >= $t and . <= $t + $window_seconds) | not)] | length) as $alone
  | ({pull_request_ci_runs: ($pulls | length), startup_failures: $broken, ci_runs_with_no_workflow_run_after: $alone} | debug)
  | ($pulls | length) > 0 and $broken == 0 and $alone == 0' && echo PASS || { echo FAIL; exit 1; }
```

Run before the merge, with `SINCE=<ISO time>` in place of the merge time: it says `FAIL` on the base since 2026-12-21 (7 `ci` runs, none followed, 3 `startup_failure`) and `FAIL` on this branch's own `ci` run (1 run, not followed). With `REPO=a11ign/control CI_FILE=ci.yml SINCE=2026-12-22T12:00:00Z` it says `PASS` (3 runs, all followed).

This branch's `ci` run (51070724476) started no `dependabot-auto` run although it is named `ci`. My inference, not verified, is that GitHub matches `workflow_run` against the name the workflow has on `main`, still `Checks`. If so it clears on merge; the check above is what shows whether it did.
