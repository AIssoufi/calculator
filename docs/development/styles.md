# Styles and fonts

The app follows the design system of [`docs/design/refonte-neon/`](../design/refonte-neon/). Every color, length, duration and breakpoint comes from one of its tokens.

- `src/styles/tokens.css` holds its tokens, the only copy that the app, the scripts and the tests read: a change comes from the design artifact `calculator/design-system`, never from an edit by hand.
- `src/styles/fonts.css` declares the three families, which the site serves itself: no request goes to Google.
- `src/styles/base.css` sets the page background, the text and the focus ring.
- `src/styles/controls.css` copies the icon buttons, the chips, the fields and the caption of a group of its `components.css`, which the header, the history, the toasts and the Settings panel share.
- `src/styles/dialogs.css` copies its modal and its sheet, which the Share dialog, the sheet of the history and the Settings panel draw on a native `<dialog>`.
- [`design/captures/`](../../design/captures/) holds the designer's captures of the screens, which [`e2e/visual.spec.ts`](../../e2e/visual.spec.ts) compares the app with.
- `pnpm test` refuses a value written by hand outside the tokens, but in the legacy files that later tickets rewrite. `node scripts/design-system/check-hard-coded-values.mjs` runs that check alone.

To cut the fonts again, with fontTools in a virtual environment outside the repository:

```bash
python3 -m venv ~/.venvs/fonttools
~/.venvs/fonttools/bin/pip install fonttools==4.60.2 brotli==1.2.1
PATH="$HOME/.venvs/fonttools/bin:$PATH" node scripts/fonts/subset-fonts.mjs
```

[`docs/styles-and-fonts.md`](../styles-and-fonts.md) details what the check allows, the fonts and their characters.
