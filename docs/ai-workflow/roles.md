# Roles

| Role           | Runs as                                                 | Does                                                                                                                            | Never does                                                                     |
| -------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Owner          | A human                                                 | Sets priorities, starts the master session, approves anything public or hard to undo (a domain, a deployment setting, a secret) |                                                                                |
| Designer       | Claude in Claude Cowork                                 | Answers the deviations of the ticket sessions, and keeps the design package of the redesign                                     | Write the code                                                                 |
| Master session | A Claude Code session on `master`, in the main checkout | Starts one ticket session per issue, by priority, relays the answers to the deviations, removes the finished worktrees          | Write code, review or merge a pull request                                     |
| Ticket session | A Claude Code session in the worktree of one ticket     | Implements the ticket, checks it in a browser, writes the tests, opens the pull request and merges it once every check is green | Touch another branch, fix something outside its ticket, merge past a red check |

## Findings outside a ticket

A ticket session that notices a problem outside its ticket does not fix it: it notes it as a deviation, which becomes an issue of its own. Before 2026-12-07, a worker reported it to the master instead: while migrating to Vite in [#23](https://github.com/AIssoufi/calculator/pull/23), a worker found that ESLint 10 was blocked by `eslint-plugin-react`, and the master opened [#22](https://github.com/AIssoufi/calculator/issues/22) for it. In [#21](https://github.com/AIssoufi/calculator/pull/21), the worker left the `FunctionPad` part of [#10](https://github.com/AIssoufi/calculator/issues/10) alone and said why: [#15](https://github.com/AIssoufi/calculator/pull/15), the fix of [#7](https://github.com/AIssoufi/calculator/issues/7), had already fixed it.

## Questions

When a ticket is unclear or a mockup is silent, the ticket session does not stop to ask. It notes a deviation with its question and builds the choice that is cheapest to undo meanwhile. The designer answers later, and the master passes the answer on to the session, or opens a follow-up issue when the ticket is already merged. A deviation that would lose or expose data, touch a secret or publish something hard to take back holds the merge until it is answered.
