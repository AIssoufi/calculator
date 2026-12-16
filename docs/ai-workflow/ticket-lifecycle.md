# Ticket lifecycle

```mermaid
flowchart LR
  A[Finding or owner request] --> B[Issue]
  B --> C[Ticket session and worktree]
  C --> D[Browser check and tests]
  D --> E[Pull request and CI]
  E --> F[Merge by the ticket session]
  E -- red check --> C
```

1. **Issue.** Every issue has the same shape: context, problem with evidence, proposed solution and acceptance criteria. [#8](https://github.com/AIssoufi/calculator/issues/8) starts from measurements of an audit; [#4](https://github.com/AIssoufi/calculator/issues/4) from a build tool that is no longer maintained, Create React App. The repository's autolink turns `CALC-<n>` into a link to issue `#<n>`.
2. **Ticket session.** The master session picks the next ticket by priority, creates the `CALC-<n>` branch from `master` in its own worktree, and starts a ticket session there with the single instruction `Traite le ticket CALC-<n>.` The session reads the issue and its comments for the rest.
3. **Commits.** The session makes small [Conventional Commits](https://www.conventionalcommits.org/), each with a `Refs: CALC-<n>` trailer, enforced since [#19](https://github.com/AIssoufi/calculator/pull/19) (see [Commit messages](../development.md#commit-messages)).
4. **Browser check and tests.** The session runs the app of its worktree, checks each acceptance criterion in a headless browser, and turns what it checked into tests. It runs locally only the checks and the tests that its change touches, and leaves the full suites to the CI (see [Targeted locally, in full in the CI](checks.md#targeted-locally-in-full-in-the-ci)). What it decides alone becomes a [deviation](#deviations), an issue of its own.
5. **Pull request.** Its title is a conventional header and its body holds a summary, a test plan with measured figures, the list of its deviations and `Closes #<n>`.
6. **Checks.** The CI and the Worker Preview of Workers Builds run on the pull request; the session waits for them with `gh pr checks <pr> --watch --fail-fast` in the background, fixes what fails, and rebases on `master` when it moves.
7. **Merge.** Once every check is green and no deviation labelled `blocks-merge` waits for an answer, the session merges its own pull request with a merge commit, which closes the issue, and tells the master. The master removes the worktree. A pull request that cannot merge stays open, and the session tells the master why.

Work outside the ticket goes the other way: the session opens it as a deviation, which becomes a ticket of its own, as [#22](https://github.com/AIssoufi/calculator/issues/22) did, found during [#23](https://github.com/AIssoufi/calculator/pull/23).

## Deviations

A ticket session never stops to ask. When the ticket, the mockups, the tokens and the docs leave a choice open or contradict each other, it builds the choice that is cheapest to undo and opens a deviation: a GitHub issue labelled `deviation`, a sub-issue of its ticket, written in French for the designer and the owner, with what it found, the provisional choice and one question. Then it goes on with its ticket. A part of the ticket left undone and a problem found outside it are deviations too.

The labels carry the state of a deviation, so nobody has to read its comments to know where it stands:

| Label            | Meaning                                                                                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deviation`      | Every deviation, open or closed: the label stays on the closed issues, which record every choice a session made alone                                                                     |
| `needs-designer` | Waits for the designer                                                                                                                                                                    |
| `needs-owner`    | Waits for the owner: a secret, an account, a permission or a product decision                                                                                                             |
| `blocks-merge`   | No choice is safe to merge without an answer, because it would lose or expose data, touch a secret or publish something hard to take back: the ticket does not merge until it is answered |

The designer, or the owner, answers on the issue with a comment holding a line that starts with `Décision :`, then:

- closes the issue when the provisional choice stays;
- removes the `needs-designer` or `needs-owner` label when a change is wanted. The session of the ticket applies it while the ticket is open; once the ticket is merged, the master starts a session on the deviation as a ticket of its own. The pull request that applies the change closes the issue.

The designer's guide, in French, is [`docs/deviations/README.md`](../deviations/README.md). The `CALC-<n>.md` files next to it are an archive of the deviations written before the issues (see [Traces](traces.md#deviations)): nothing is written or answered there any more.
