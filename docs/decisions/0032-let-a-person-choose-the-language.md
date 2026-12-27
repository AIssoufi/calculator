# 0032. Let a person choose the language, and keep the choice in the browser

- Date: 2026-12-27
- Status: Accepted; the designer kept the place and the form of the control (#520)

## Context

The page opens in the language of the browser ([decision 0031](0031-open-the-page-in-the-language-of-the-browser.md)). A person whose phone is in French may still want the calculator in English, and the other way round: they choose it by hand, and find it again at the next visit, with no account (#492).

Three constraints shape the way:

- the change happens in the middle of a visit, so the calculation, the history, the open panel and the focus of the keyboard must survive it;
- the English texts load on demand, so the choice of English may fail on a bad network;
- the live site stays in French for everybody until the whole app speaks English (#501).

## Decision

- **« Réglages » holds the choice**, between « Effets » and the shortcuts: two segments, « Français » and « English », each written and pronounced in its own language, whatever the language of the page.
- **The local storage keeps it**, under `calculator.language`, on this browser alone. No cookie holds it, no request sends it, and it does not follow the account. [`choosePageLanguage`](../../src/features/language/utils.ts) prefers it to the language of the browser at the next visit. A storage that refuses, or a value that is neither `fr` nor `en`, counts as no choice.
- **A listener makes the change** ([`listeners.ts`](../../src/features/language/listeners.ts)): it keeps the choice, loads the English texts when they are needed, then [`speak`](../../src/app/speak.ts) sets the texts, the `lang` of the page and the title of its tab, in the same turn. The start of the page calls the same function.
- **The store says which language shows**, and `App` reads it: its render draws every screen again, and React keeps their state and their focus. The segment stays on the former language until the texts of the new one are there.
- **When the English texts do not load, the page stays as it is**: the panel closes on the toast "English unavailable" with "Reload", in English alone and with its own `lang`, since the person just asked for English (#522). The first script holds these two texts, as the file that fails is the one of the English texts. The choice is kept, so the reload opens in English.
- **The switch of the live site covers the choice too.** `FRENCH_ONLY_HOSTNAME_PATTERN` hides the control there and ignores a kept choice, so the acceptance ticket (#501) has one constant to delete.

## Alternatives considered

- **A `key` on `<App>`**, which decision 0031 suggested: React would build every screen again, closing the panel and losing the focus of the person who just pressed the segment.
- **A reload of the page** after the choice: the calculation in progress lives in memory only, and would be lost.
- **A cookie**, which the Worker could read to answer in the right language: the Worker writes nothing in the language of the page yet, and a visitor who is not signed in has no cookie today.
- **A setting of the account**, synced as the effects are: it would need a column and an answer of the Worker before the first render, and a shared computer would change the language of a phone.
- **A menu, or a button in the header**: the header has no room left at 320 px, and the choice is made once.

## Consequences

- A component that keeps a text in a state, a ref or a memo keeps the former language after a change. Read the texts in the render ([Language](../features/language.md)).
- A component wrapped in `React.memo` with unchanged props would not draw again: it must read `selectLanguage` itself.
- The panel is 124 px taller, its shortcuts lower by as much. At 320 × 568 the effects and the language show without scrolling, and the list of the shortcuts starts in sight.
- The names of the CSS tokens of the particles left the first script to make room: it weighs 150 bytes less than before the choice ([figures](../evolution/language-choice.md)).
