# How AI agents work on this repository

Most issues and pull requests of this repository are written by [Claude Code](https://claude.com/claude-code) sessions. A human owner sets the direction and keeps the last word; the sessions do the day-to-day work.

- **One master session** starts one ticket session per open issue, most urgent first, relays the answers to the deviations and removes the finished worktrees. It never writes code and never merges.
- **One ticket session per ticket** works alone in its own Git worktree, on a branch named after the ticket (`CALC-8`): it implements the ticket, checks it in a browser, writes the tests, opens the pull request and merges it once every check is green.
- **The designer** answers the deviations: what a ticket session had to decide alone, such as a state or a text that no mockup shows, each a GitHub issue labelled `deviation`. No session waits for an answer.

Several ticket sessions run at the same time, so each one rebases its branch on `master` before it merges.

This is the workflow since 2026-12-07. Before, a master agent merged every pull request, and read-only sub-agents audited the repository and reviewed each change. A typical round of that time: an audit found that the author links covered the bottom keys on phones and opened [#8](https://github.com/AIssoufi/calculator/issues/8); a worker fixed it in [#18](https://github.com/AIssoufi/calculator/pull/18), with before and after screenshots and the verdicts of the reviewers; the master merged it once the CI passed.

## Read more

| Page                                    | What it covers                                   |
| --------------------------------------- | ------------------------------------------------ |
| [Roles](roles.md)                       | Who does what, and what the owner decides        |
| [Ticket lifecycle](ticket-lifecycle.md) | From an issue to a merged pull request           |
| [Checks](checks.md)                     | What is checked before a merge                   |
| [Traces](traces.md)                     | Where the history of a change is kept            |
| [Tooling](tooling.md)                   | The tools that let the sessions work in parallel |

The setup shared by all the owner's repositories is described in the [agentic architecture docs](https://github.com/AIssoufi/AIssoufi/tree/main/docs/agentic-architecture) of the profile repository.
