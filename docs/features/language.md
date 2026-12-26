# Language

The page opens in English for a browser in any language other than French, and in French otherwise, from [`src/features/language/`](../../src/features/language/) ([decision 0031](../decisions/0031-open-the-page-in-the-language-of-the-browser.md) says why it works this way).

- Until the acceptance ticket of the English version (#501), the live site opens in French for everybody, at `calculator.issoufi.fr` and at its technical address, `calculator.<subdomain>.workers.dev`. `localhost` and the previews of the pull requests follow the browser: to see the page in English, open it with a browser whose first language is not French.
- `src/index.tsx` chooses the language once, before the first render. In English, it first loads the chunk of [`english.ts`](../../src/app/english.ts), which sets the texts, the `lang` of the page and the title of its tab.
- French writes `1 250,5`, `12 %` and « Erreur », and copies `2501,5`; English writes `1,250.5`, `12%` and « Error », and copies `2501.5`. The history heads a past day « 3 déc. » or « 30 déc. 2025 » in French, `Dec 3` or `Dec 30, 2025` in English, and writes the time on 24 hours in both. The notes stay as typed. The history, the links and the sessions store and send the numbers as the engine writes them, whatever the language.

## Add or change a text

| The text is                                                              | Write it in                                                                                                         | Read it with                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| in the first script: the calculator, the header, the footer, most toasts | `texts.ts` of its feature, in French, and `texts.en.ts` next to it, in English, both listed in `src/app/english.ts` | `getTexts(HISTORY_TEXTS)`        |
| in a chunk loaded on demand: a panel, a dialog, a page                   | a `texts.ts` that only this chunk imports, with both languages                                                      | `chooseTexts(EXPLANATION_TEXTS)` |

- Read the texts where they show, in a render or as a toast is raised, never in a constant of a module: the language is not chosen yet when the module loads.
- The first script has almost no room left: `pnpm check:budget`, after a build, says how much. A module that the first script imports loads whole with it, so the texts of a chunk go in a file that only the chunk imports.
- The fonts hold no English curly quotes: [`characters.mjs`](../../scripts/fonts/characters.mjs) lists their characters.
- The Worker writes French: it never calls `setLanguage`, since its requests share the module.
