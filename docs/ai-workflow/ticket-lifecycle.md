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
4. **Browser check and tests.** The session runs the app of its worktree, checks each acceptance criterion in a browser, and turns what it checked into tests (see [Checks](checks.md)). What it decides alone goes to its deviations.
5. **Pull request.** Its title is a conventional header and its body holds a summary, a test plan with measured figures, the deviations and `Closes #<n>`.
6. **Checks.** The CI and the Worker Preview of Workers Builds run on the pull request; the session fixes what fails, and rebases on `master` when it moves.
7. **Merge.** Once every check is green, the session merges its own pull request with a merge commit, which closes the issue, and tells the master. The master removes the worktree. A pull request that cannot merge stays open, and the session tells the master why.

Work outside the ticket goes the other way: the session notes it as a deviation, and it becomes a new issue, as [#22](https://github.com/AIssoufi/calculator/issues/22) did, found during [#23](https://github.com/AIssoufi/calculator/pull/23).
