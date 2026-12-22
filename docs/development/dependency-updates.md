# Dependency updates

[Dependabot](https://docs.github.com/code-security/dependabot) proposes updates every week, with the settings of [`.github/dependabot.yml`](../../.github/dependabot.yml):

- one pull request for all the minor and patch updates of npm packages;
- one pull request for each major npm update;
- one pull request for all the GitHub Actions updates; the CI pins each action by full commit SHA, with its version in a comment on the same line (Dependabot updates both);
- no release younger than 7 days, like pnpm;
- the Node.js of `.nvmrc`, which Dependabot installs before it runs pnpm, so `engineStrict` holds for it as for the CI ([0014](../decisions/0014-move-to-node-26.md#dependabot-npm-updates)).

Its titles are conventional (`chore(deps):`, `chore(deps-dev):`, `ci(deps):`), although the CI skips the title check for bots and ignores the commits that Dependabot signs off.

A failed run of « Dependabot Updates » opens no pull request and shows only in the Actions tab: the npm runs failed four weeks in a row in November 2026 before anyone noticed. The [Dependabot check workflow](../../.github/workflows/dependabot-check.yml) runs every day, since Dependabot picks the day and the time of its weekly runs, and on demand from the Actions tab. For each ecosystem, npm and GitHub Actions, it reads the last weekly run, leaving out the runs that refresh one pull request after a rebase or a `@dependabot` command, and keeps one issue labelled `dependabot-failure` in step with it:

- a failed run opens the issue `Dependabot npm updates failed` (or `… GitHub Actions …`) with the link of the run, or comments on the issue already open, never a second one;
- each run is reported once, so the daily check stays quiet until the next weekly run, and an issue closed by hand stays closed until another run fails;
- a run that succeeds says so on the open issue and closes it.

It runs [`scripts/dependabot-check/report-failed-runs.mjs`](../../scripts/dependabot-check/report-failed-runs.mjs) with the token of the workflow, allowed to read the repository and its Actions and to write its issues, and nothing else. [Its tests](../../scripts/dependabot-check/report-failed-runs.spec.mjs) run against a fake GitHub API. To try it on an older failed run, start it from the Actions tab with the id of that run as `run-id`, or run it locally:

```sh
GITHUB_TOKEN=$(gh auth token) node scripts/dependabot-check/report-failed-runs.mjs AIssoufi/calculator
GITHUB_TOKEN=$(gh auth token) RUN_ID=<run id> node scripts/dependabot-check/report-failed-runs.mjs AIssoufi/calculator
```

A run of the check fails, and GitHub notifies the last person who changed its cron line, when GitHub refuses a request or gives no readable answer. Like the Audit, GitHub turns it off after 60 days without activity: turn it back on with `gh workflow enable dependabot-check.yml`.
