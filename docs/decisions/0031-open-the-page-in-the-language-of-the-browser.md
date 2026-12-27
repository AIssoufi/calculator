# 0031. Open the page in the language of the browser, with the English texts loaded on demand

- Date: 2026-12-26
- Status: Accepted

## Context

The calculator spoke French only, in its texts and in its numbers: an English visitor read `1 250,5` and « Erreur ». It now opens in English for a browser in any language other than French (#491), and the other tickets of the same lot translate the screens that load on demand, the pages apart and what the Worker writes.

Four constraints shape the way:

- the scripts of the first page have a budget of 96,391 bytes gzipped ([decision 0027](0027-write-the-slices-without-immer.md)), and had 45 left;
- the Worker runs the modules that write the numbers, for the link preview and the exported history, and its requests share the state of a module;
- several tickets translate the app at the same time, so they must not all change one file;
- the public site stays in French for everybody until the whole app speaks English (#501), while the tests and the previews of the pull requests open in English.

## Decision

- **The browser chooses.** [`choosePageLanguage`](../../src/features/language/utils.ts) reads `navigator.language` once, before the first render: French for `fr` and its regions, English for any other language, and French for a browser that gives none.
- **The host name is the switch.** The live site always opens in French, at `calculator.issoufi.fr` and at its technical address, `calculator.<subdomain>.workers.dev`: a host name that starts with `calculator.`. Every other one, a preview at `<branch>-calculator.<subdomain>.workers.dev` or `localhost`, follows the browser (#505). The acceptance ticket (#501) deletes `FRENCH_ONLY_HOSTNAME_PATTERN`.
- **The first script holds the French texts only.** Each feature keeps its texts in its own `texts.ts`, and their English copy, of the same type, in `texts.en.ts`. [`english.ts`](../../src/app/english.ts) pairs them in a chunk of its own, 827 bytes gzipped. `getTexts(FRENCH_TEXTS)` finds the English copy of the texts it receives, and gives back the French ones when there is none.
- **A chunk loaded on demand holds both languages**, and picks one with `chooseTexts({ fr, en })`: the budget does not count it, and a second file would only add a request.
- **A page in English waits for its texts before its first render**, so that it never shows French first. When the chunk does not load, the page renders in French and the calculator works.
- **The numbers follow the same path.** `NUMBER_FORMAT` holds the separators, the text after a percentage and the word for an error. The engine, the stored history and the messages of a session keep the numbers as the engine writes them, `1250.5`, so nothing changes in what is stored or sent.
- **The Worker never sets the language**, so it writes French, as before.

## Alternatives considered

- **A translation library, such as i18next or FormatJS**: the common ones weigh several kilobytes, where 45 bytes were left, for keys, plurals and formats that these texts do not need. TypeScript already checks that no English text is missing.
- **Both languages in the first script**: 827 more bytes for everybody, over the budget.
- **One build or one address per language, such as `/en/`**: the French visitor would download nothing more, but the shared links, the sessions and the service worker would each need two addresses.
- **A React context for the language**: the toasts, the clipboard and the tab title are written by Redux listeners, outside React.
- **`Intl.NumberFormat`**: it rounds and rewrites the digits, where the screen must keep each digit of the engine.
- **A parameter in the address, or a flag of the build, as the switch**: the parameter would be lost at each link, and the flag would make the tested build differ from the deployed one.

## Consequences

- A visitor in French loads 81 bytes less than before, since the settings of the particle engine left the first script to make room. A visitor in English waits for one more small file: about 150 ms on a slow 4G network ([figures](../evolution/two-languages.md)).
- The service worker caches the English chunk as any other file of the build, so the page opens in English without a network, and a change of language of the browser works offline too.
- Texts are read when they show, in a render or as a toast is raised. A constant of a module that calls `getTexts` would keep the French texts for good.
- `setLanguage` redraws nothing. The choice of the language by hand (#492) redraws the app after it: [decision 0032](0032-let-a-person-choose-the-language.md) says how.
- The Worker must not call `setLanguage`: one request would change the language of another. The link preview (#498) and the exported history (#497) need the format as a parameter instead.
- Until their tickets are merged, the screens loaded on demand show English numbers among French texts, on the previews only.
- The end-to-end tests ask for a browser in French, and those of the English page for one in English ([End-to-end tests](../development/end-to-end-tests.md)).
