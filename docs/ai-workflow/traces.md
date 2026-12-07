# Traces

Every change can be traced back to its ticket, from three places.

## On GitHub

The ticket reference ties everything together:

- the branch is named `CALC-<n>`;
- every commit has a `Refs: CALC-<n>` trailer, required since [#19](https://github.com/AIssoufi/calculator/pull/19) (see [Commit messages](../development.md#commit-messages));
- the pull request closes the issue, and its body records the test plan and the deviations.

To read the history of a ticket:

```bash
git log --grep='Refs: CALC-4'   # the commits of a ticket
gh pr list --state merged       # the merged pull requests and their branches
```

[`docs/evolution.md`](../evolution.md) and [`docs/decisions/`](../decisions/), written in [#20](https://github.com/AIssoufi/calculator/pull/20), tell why the stack changed.

## Deviations

What a ticket session decided alone is in `docs/deviations/CALC-<n>.md`: what it found, the provisional choice it built, its question, and the designer's answer. The gaps between the design package of the neon redesign and the code, the README included, are in the journal of [`ECARTS.md`](../design/refonte-neon/ECARTS.md#journal-de-limplémentation), answered in [`REPONSES.md`](../design/refonte-neon/REPONSES.md).

## On the owner's machine

The master session keeps a few files outside the repository: the tickets it started and where each one stands, and the answers it already passed on. Claude Code keeps the transcript of each session. None of them is published.

Until 2026-12-07, the agents also kept an append-only journal there: a registry of sessions and a log of their actions. It is gone with the fleet.
