# Traces

Every change can be traced back to its ticket, from three places.

## On GitHub

The ticket reference ties everything together:

- the branch is named `CALC-<n>`;
- every commit has a `Refs: CALC-<n>` trailer, required since [#19](https://github.com/AIssoufi/calculator/pull/19) (see [Commit messages](../development/commit-messages.md));
- the pull request closes the issue, and its body records the test plan and lists the deviations, each an issue of its own.

To read the history of a ticket:

```bash
git log --grep='Refs: CALC-4'   # the commits of a ticket
gh pr list --state merged       # the merged pull requests and their branches
```

[`docs/evolution.md`](../evolution.md) and [`docs/decisions/`](../decisions/), written in [#20](https://github.com/AIssoufi/calculator/pull/20), tell why the stack changed.

## Deviations

What a ticket session decided alone is a GitHub issue labelled `deviation`, a sub-issue of its ticket: what it found, the provisional choice it built, its question, the `Décision :` of the designer or the owner, and the pull request that applied it. Its labels, `needs-designer`, `needs-owner` and `blocks-merge`, say who it waits for and whether it holds the merge (see [Deviations](ticket-lifecycle.md#deviations)). The `deviation` label stays on the closed issues, so they record every choice made alone:

```bash
gh issue list --label deviation --state all              # every deviation
gh issue list --label deviation --label needs-designer   # those waiting for the designer
gh issue list --label deviation --label needs-owner      # those waiting for the owner
```

Since 2026-12-08, on the owner's decision, this holds for the neon redesign too: a new gap between its design package and the code, the README included, is a deviation issue, never an entry of `ECARTS.md`.

Earlier on 2026-12-08, before the issues, the deviations were entries of files in `docs/deviations/`, one file per ticket, answered on a « Réponse » line. [#404](https://github.com/AIssoufi/calculator/issues/404) removed these files, which Git keeps: the entries nobody had answered became issues, and each decision that still holds is on an issue, which quotes the identifier of its entry (`CALC-81-E2`), or in [`docs/decisions/`](../decisions/). The pull request of #404 says where each entry went. The designer's guide to the issues, in French, is [`docs/deviations/README.md`](../deviations/README.md).

The gaps found before them are in the journal of [`ECARTS.md`](../design/refonte-neon/ECARTS.md#journal-de-limplémentation), answered in [`REPONSES.md`](../design/refonte-neon/REPONSES.md). Both stay as the history of the redesign, which the code and the docs still cite by entry (J11, J28…). Their last open entries, J135 and J137 to J141 with the questions Q70 to Q75, were all decided on 2026-12-08.

## On the owner's machine

The master session keeps a few files outside the repository: the tickets it started and where each one stands, and the answers it already passed on. Claude Code keeps the transcript of each session. None of them is published.

Until 2026-12-07, the agents also kept an append-only journal there: a registry of sessions and a log of their actions. It is gone with the fleet.
