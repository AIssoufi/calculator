# Styles and fonts

How the app applies the design system of [`refonte-neon/`](design/refonte-neon/): its tokens, the check of the values written by hand, and the fonts served by the site.

## Stylesheets

[`src/index.tsx`](../src/index.tsx) loads three global stylesheets of [`src/styles/`](../src/styles/), in this order:

| File         | Holds                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `tokens.css` | The tokens: a byte-identical copy of [those of the design system](design/refonte-neon/design-system/tokens.css), which a test checks. |
| `fonts.css`  | The `@font-face` rules, with `font-display: swap`: the text shows at once in a fallback font.                                         |
| `base.css`   | The page background `bg-000`, the text `ink` in `font-sans`, tabular figures, and the `glow-cyan` focus ring.                         |

Each component keeps its own stylesheet in its folder, under [`src/features/`](../src/features/) ([0019](decisions/0019-organize-the-app-by-feature-and-self-host-the-fonts.md)).

The static error pages, [`404.html`](../404.html) and [`503.html`](../503.html), run no script: they load [`src/error-pages/error-pages.css`](../src/error-pages/error-pages.css), which imports the three global stylesheets, the header, footer and screen of the calculator, and adds the buttons and the pill of the design system.

## Values written by hand

[`check-hard-coded-values.mjs`](../scripts/design-system/check-hard-coded-values.mjs) reads:

- the stylesheets of `src/`;
- the inline styles of its components: `style` attributes, SVG color attributes, and writes to `element.style`;
- the style blocks and attributes of `index.html`, `404.html` and `503.html`.

It refuses each color, length or duration written by hand, with its file and line. It allows:

| Value                                       | Why                                                                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `0`, `1px`, `2px`                           | The hairlines and focus rings of the design system (J28 of [`ECARTS.md`](design/refonte-neon/ECARTS.md)) |
| `100vh`, `100dvh` and other whole viewports | A whole screen, like a percentage (J29)                                                                  |
| `100cqi` and other whole query containers   | A whole container, like a percentage (J35)                                                               |
| A unitless number                           | A `line-height`, a `z-index` or a factor                                                                 |
| A breakpoint token's value in a media query | A query cannot read a variable (J1)                                                                      |

`LEGACY_FILES`, in [`constants.mjs`](../scripts/design-system/constants.mjs), listed the files of the former design, each with the ticket that rewrites it. The check left them aside, and failed once one of them was clean or gone, so that it left the list. The list is empty since CALC-113 rewrote the last of them, the former `public/404.html`: every file of the app takes its values from the tokens.

## Fonts

| Family         | Weights                       | Use                                 |
| -------------- | ----------------------------- | ----------------------------------- |
| Chakra Petch   | 400, 500, 600                 | The digits of the display, the logo |
| Sora           | 400 to 600, one variable file | The interface                       |
| JetBrains Mono | 400                           | The expressions and the times       |

The five `woff2` files of [`public/fonts/`](../public/fonts/) weigh 55,260 bytes, for a budget of 100,000. Each family ships its SIL Open Font License, `OFL.txt`.

[`subset-fonts.mjs`](../scripts/fonts/subset-fonts.mjs) cuts them:

1. It downloads the sources from [`google/fonts`](https://github.com/google/fonts) at the commit of [`constants.mjs`](../scripts/fonts/constants.mjs), and checks their SHA-256.
2. It limits the weights with `fonttools varLib.instancer`.
3. It keeps the characters of [`characters.mjs`](../scripts/fonts/characters.mjs) with `fonttools subset`: Basic Latin, the French letters, the narrow no-break space, the minus sign, and `× ÷ ± … ’ « » ·`.

fontTools 4.60.2 and Brotli 1.2.1 give the same bytes again: [Development](development.md#styles-and-fonts) gives the commands.

[`fonts.spec.mjs`](../scripts/fonts/fonts.spec.mjs) reads the character map of each file. It fails on:

- a missing character;
- a file over the budget;
- an `@font-face` rule that does not match the files.

To show a new character, such as an arrow, add it to `characters.mjs` and cut the fonts again.

None of the three families has the narrow no-break space that separates thousands in French. The browser draws it in a fallback font (J26).
