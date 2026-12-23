# 0030. Publish the code under the PolyForm Strict License 1.0.0

- Date: 2026-12-23
- Status: Accepted

## Context

The repository is public, so that anyone can see how the calculator is made, but it had no license. A visitor could not know whether they may download the code or run it, and nothing told them that they may not publish it again or sell it.

On 2026-12-22, the owner chose one license for all their public repositories. A visitor may read the code, download it and run it for a noncommercial purpose, and nothing else.

## Decision

The code is under the [PolyForm Strict License 1.0.0](https://polyformproject.org/licenses/strict/1.0.0). It allows any noncommercial use, and neither changes nor distribution.

- [`LICENSE.md`](../../LICENSE.md) holds the official text word for word, under the line `Copyright (c) Issoufi Adam`. `.prettierignore` names it, so that no formatting changes it.
- `package.json` says `SEE LICENSE IN LICENSE.md`, the form that npm asks for a license without an SPDX identifier. The package stays `private`.
- The [README](../../README.md#license) says in plain words what is allowed and what is not, and names what belongs to others: the fonts, the icons, the logos of Google and GitHub, and the dependencies.
- The outlines of the Lucide icons are copied into the code, and their licenses ask that their text goes with each copy: it is in [`LICENSE-lucide.txt`](../../src/components/Icon/LICENSE-lucide.txt), as each font has its `OFL.txt`.

## Alternatives considered

- **No license**: the law then reserves every right, but the repository would still not tell a visitor whether they may run the code.
- **An open source license, such as MIT**: it lets anyone change the code, publish it and sell it, which the owner does not want.
- **PolyForm Noncommercial 1.0.0**: it forbids the commercial use too, but it allows changes and new copies.

## Consequences

- The project is not open source, and no text of the repository or of the site may call it so.
- The [terms of GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#5-license-grant-to-other-users) still let its users view and fork the repository on GitHub while it is public. The license does not take that right back; only a private repository would.
- A file that comes from somebody else needs its license beside it, and its line in the README.
- Visitors of the site see no change.
