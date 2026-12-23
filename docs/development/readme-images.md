# README images

The banner, the GIF of the particles and the images of the Features table of the [README](../../README.md) are captures of the real app, in [`docs/readme/`](../readme/). One script takes all eight in Chromium, with Playwright, in French, at 14:40 in Paris:

- the history, the Share dialog and the sign-in, on a laptop whose history already holds three calculations, each framed as on the mockups;
- a session of three browsers on the real Durable Object: Sarah's cursor on Adam's laptop, Karim's phone while Sarah types, and Adam's laptop once its connection drops. The script ends the session for everyone at the end, so it leaves nothing behind on the site it captures;
- the GIF of `1250 × 12 % =`, filmed in real time with the screencast of Chromium and encoded with [gifenc](https://github.com/mattdesl/gifenc);
- the banner and the three phones, composed with the tokens and the fonts of the app, the banner with the sign of the logo, [`calculatrice-signe.svg`](../design/refonte-neon/logo/calculatrice-signe.svg), before the name, sized from the header: `logo-mark` and `space-3` for a name of `fs-logo`.

The history waits for its calculations and the ambient dust before its capture, since a deployment serves their chunks after the calculator shows.

Take them again whenever the look of the app changes, from the live site once the change is deployed, so that the Share dialog shows its address, or from a local build:

```bash
node scripts/readme/capture-readme-images.mjs https://calculator.issoufi.fr/
pnpm build && pnpm preview  # then, in another terminal:
node scripts/readme/capture-readme-images.mjs
```

The other images of the README, the figures, the architecture, the design system, the evolution and the workflow, are drawn from the HTML sources of the designer in [`docs/design/refonte-neon/readme/sources/`](../design/refonte-neon/readme/sources/). After a change of a source, render its image again, into `docs/readme/` and into the images of the target README of the designer, by its name:

```bash
node scripts/readme/render-designer-images.mjs numbers evolution
```

A figure that only grows, the tests and the decision records, is written as a floor (`6,200+`, `25+`), in the README and in its images: the next test or record leaves it true.

The logo at the top of the README is the designer's, copied unchanged from [`docs/design/refonte-neon/logo/`](../design/refonte-neon/logo/): [`logo-dark.svg`](../readme/logo-dark.svg) is `calculatrice-logo.svg`, which GitHub shows on its dark theme, and [`logo-light.svg`](../readme/logo-light.svg) is `calculatrice-logo-fond-clair.svg`, on its light theme. Copy them again after a change of the designer. `pnpm test` checks that both copies are identical to their files, that the README and the target README of the designer open on the logo, and that every image they show from the repository exists.
