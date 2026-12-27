# Language

The page opens in the language chosen in « Réglages », and before any choice in English for a browser in any language other than French, in French otherwise, from [`src/features/language/`](../../src/features/language/). [Decision 0031](../decisions/0031-open-the-page-in-the-language-of-the-browser.md) says why the browser decides, and [decision 0032](../decisions/0032-let-a-person-choose-the-language.md) how the choice works.

- Until the acceptance ticket of the English version (#501), the live site opens in French for everybody, at `calculator.issoufi.fr` and at its technical address, `calculator.<subdomain>.workers.dev`. It shows no choice and ignores a kept one. `localhost` and the previews of the pull requests follow the choice, then the browser: to see the page in English, choose « English » in « Réglages ».
- `src/index.tsx` chooses the language before the first render. In English, it first loads the chunk of [`english.ts`](../../src/app/english.ts), then [`speak`](../../src/app/speak.ts) sets the texts, the `lang` of the page and the title of its tab.
- « Langue », in « Réglages », changes it later: a listener keeps the choice in the local storage, under `calculator.language`, loads the English texts when they are needed and calls the same `speak`. `App` then draws every screen again, which keeps its state and its focus. The choice stays in this browser, without a cookie, and does not follow the account. A storage that refuses, or a value that is no language of the app, leaves the page in the language of the browser.
- French writes `1 250,5`, `12 %` and « Erreur », and copies `2501,5`; English writes `1,250.5`, `12%` and « Error », and copies `2501.5`. The history heads a past day « 3 déc. » or « 30 déc. 2025 » in French, `Dec 3` or `Dec 30, 2025` in English, and writes the time on 24 hours in both. The notes stay as typed. The history, the links and the sessions store and send the numbers as the engine writes them, whatever the language.

## Add or change a text

| The text is                                                              | Write it in                                                                                                         | Read it with                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| in the first script: the calculator, the header, the footer, most toasts | `texts.ts` of its feature, in French, and `texts.en.ts` next to it, in English, both listed in `src/app/english.ts` | `getTexts(HISTORY_TEXTS)`        |
| in a chunk loaded on demand: a panel, a dialog, a page                   | a `texts.ts` that only this chunk imports, with both languages                                                      | `chooseTexts(EXPLANATION_TEXTS)` |

- Read the texts where they show, in a render or as a toast is raised, never in a constant of a module, a state or a memo: the language is not chosen yet when the module loads, and may change during the visit.
- A text that must show in English on a page in French, such as "English unavailable" when the English texts do not load (#522), is a constant of the first script, and its element declares `lang="en"`: a toast takes it from `showToast({ lang: 'en' })`.
- The first script has almost no room left: `pnpm check:budget`, after a build, says how much. A module that the first script imports loads whole with it, so the texts of a chunk go in a file that only the chunk imports.
- The fonts hold no English curly quotes: [`characters.mjs`](../../scripts/fonts/characters.mjs) lists their characters.
- The Worker writes French: it never calls `setLanguage`, since its requests share the module.
