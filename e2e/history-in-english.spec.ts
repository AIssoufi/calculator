import { expect, test, type Locator, type Page } from '@playwright/test';

import { BP_WIDE, ENGLISH_LOCALE, RESULT_SELECTOR, VAT_ENTRY } from './constants';
import { readWords, seedHistoryEntries, waitForStableLayout } from './utils';

// The history and the explanation in English (decision 0031): a browser that is not in French
// groups the days, answers the search and acts on a row in English; the page in English shares
// with the page in French no word but those it must; and a long result never breaks inside a
// group of digits, in either language. The clock of every page is fixed, so that the days of the
// groups of the history stay put.

/** The time at which the clock of every page of this spec is fixed: March 12, 2026 at 14:08. */
const NOW = new Date(2026, 2, 12, 14, 8);

/** A desktop, wider than `bp-wide`, where the history is a panel beside the calculator. */
const DESKTOP_VIEWPORT = { width: 1440, height: 900 };

/** A phone, where the history stays behind its button. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** A browser in French, which opens the page in French. */
const FRENCH_LOCALE = 'fr-FR';

/** Name of the history in English: the panel, the sheet, and the button that opens them. */
const ENGLISH_HISTORY_NAME = 'History';

/** The same name in French. */
const FRENCH_HISTORY_NAME = 'Historique';

/** The note of the calculation of today, the only note the seeded entries carry. */
const TODAY_NOTE = 'TVA facture Dupont';

/** Headings of the groups of the history, in English, in the order of the list. */
const GROUP_HEADINGS = ['Pinned', 'Today', 'Yesterday', 'Jan 5', 'Dec 30, 2025'];

/** Name of the search field of the history, in English. */
const SEARCH_NAME = 'Search the history';

/** What the history says in English once its search finds nothing. */
const NO_MATCH_TEXT = 'No calculation matches "xyz"';

/** Name of the action of a row that opens the field of its note, in English. */
const NOTE_ACTION_NAME = 'Add or edit the note';

/** Name of that field, in English. */
const NOTE_FIELD_NAME = 'Calculation note';

/** Name of the action of a row that deletes its calculation, in English. */
const DELETE_ACTION_NAME = 'Delete the calculation';

/** Action of the toast of a deletion, which puts the calculation back, in English. */
const UNDO_NAME = 'Undo';

/** Name of the button that empties the history, in English. */
const CLEAR_ALL_NAME = 'Clear all';

/** What the history says in English once it holds no calculation any more. */
const EMPTY_HISTORY_TEXT = 'No calculations yet';

/** Title of the explanation of the calculation of the ticket, which names its panel and sheet. */
const EXPLANATION_TITLE = 'Why 20?';

/** Name of the button of the screen that opens the explanation of a surprising result. */
const EXPLANATION_BUTTON_NAME = 'Why this result?';

/** The caption of the steps of the visitor, in English. */
const VISITOR_CAPTION = 'Your calculation: 2 + 3 × 4';

/** The rule of the calculator, which the explanation restates, in English. */
const RULE_TEXT =
  'This calculator works in the order you type, from left to right, like a pocket calculator.';

/** What a scientific calculator would answer, in English. */
const SCIENTIFIC_TEXT = 'A scientific calculator does × and ÷ first: it would show 14.';

/** Name of the button that closes the explanation, in English. */
const CLOSE_NAME = 'Close';

/**
 * The words that the page in French and the page in English share, the history shown and a row
 * selected: the key that clears, the operator +, the shortcut of the history, the name of the
 * author, « Source code » and the action « Note » of a row.
 */
const COMMON_WORDS = ['ac', 'adam', 'code', 'h', 'issoufi', 'note', 'plus', 'source'];

/** Parameters of {@link buildEntry}. */
interface BuildEntryParams {
  /** Identifier of the entry, a version 4 UUID. */
  id: string;
  /** When the calculation was made, in milliseconds since the epoch. */
  createdAt: number;
  /** Whether the entry is pinned, which shows in the group of the pinned ones alone. @default false */
  pinned?: boolean;
  /** The note of the calculation. @default '' */
  note?: string;
  /** The result of the calculation, as the engine writes it. @default the one of the mockup */
  result?: string;
}

/**
 * Builds an entry of the history from the calculation of the Share mockup, on its own day and
 * with its own result.
 */
const buildEntry = ({
  id,
  createdAt,
  pinned = false,
  note = '',
  result = VAT_ENTRY.result
}: BuildEntryParams) => ({
  ...VAT_ENTRY,
  id,
  pinned,
  note,
  result,
  createdAt,
  updatedAt: createdAt
});

/**
 * Builds the five entries of the history, newest first: one pinned, one of today at 14:08, one of
 * yesterday, one of January 5, 2026 and one of December 30, 2025, every note empty but the one of
 * today.
 *
 * @param noteOfToday - The note of the entry of today, the only one that has one.
 * @returns The entries, as the storage keeps them.
 */
const buildEntries = (noteOfToday: string) => [
  buildEntry({
    id: '7a2d3bc5-9e4f-4a6b-8c1d-2e3f4a5b6c7d',
    createdAt: NOW.getTime(),
    note: noteOfToday
  }),
  buildEntry({
    id: '8b3e4cd6-0f5a-4b7c-9d2e-3f4a5b6c7d8e',
    createdAt: new Date(2026, 2, 11, 9, 30).getTime()
  }),
  buildEntry({
    id: '6f1c2ab4-8d3e-4f5a-9b0c-1d2e3f4a5b6c',
    pinned: true,
    createdAt: new Date(2026, 2, 10, 10, 5).getTime()
  }),
  buildEntry({
    id: '9c4f5de7-1a6b-4c8d-8e3f-4a5b6c7d8e9f',
    createdAt: new Date(2026, 0, 5, 16, 45).getTime()
  }),
  buildEntry({
    id: '0d5a6ef8-2b7c-4d9e-9f4a-5b6c7d8e9f0a',
    createdAt: new Date(2025, 11, 30, 11, 20).getTime()
  })
];

/**
 * The entries of the long results, all of today and newest first: the first row holds the result
 * that breaks at 320 alone.
 */
const LONG_RESULT_ENTRIES = [
  buildEntry({
    id: '1e6b7fa9-3c8d-4e0f-af5b-6c7d8e9f0a1b',
    result: '-8888888888888888',
    createdAt: NOW.getTime()
  }),
  buildEntry({
    id: '2f7c8ab0-4d9e-4f1a-bf6c-7d8e9f0a1b2c',
    result: '999998999000001',
    createdAt: new Date(2026, 2, 12, 14, 7).getTime()
  }),
  buildEntry({
    id: '3a8d9bc1-5e0f-4a2b-8f7d-8e9f0a1b2c3d',
    result: '-1.35477992596e+26',
    createdAt: new Date(2026, 2, 12, 14, 6).getTime()
  })
];

/** The lines that the long results read in French, the narrow no-break space U+202F apart. */
const FRENCH_LINES = {
  /** The lines of the first result at 320, the only width where one breaks. */
  brokenFirst: ['= −8\u202f888\u202f888\u202f888\u202f888', '888'],
  /** The lines of every result, one line each, in the order of the rows. */
  whole: [
    ['= −8\u202f888\u202f888\u202f888\u202f888\u202f888'],
    ['= 999\u202f998\u202f999\u202f000\u202f001'],
    ['= −1,35477992596e+26']
  ]
};

/** The lines that the long results read in English, a comma between the groups of digits. */
const ENGLISH_LINES = {
  /** The lines of the first result at 320, the only width where one breaks. */
  brokenFirst: ['= −8,888,888,888,888,', '888'],
  /** The lines of every result, one line each, in the order of the rows. */
  whole: [['= −8,888,888,888,888,888'], ['= 999,998,999,000,001'], ['= −1.35477992596e+26']]
};

/** Each language of the long results: its locale, the name of its history and its lines. */
const LONG_RESULT_LANGUAGES = [
  { locale: FRENCH_LOCALE, historyName: FRENCH_HISTORY_NAME, lines: FRENCH_LINES },
  { locale: ENGLISH_LOCALE, historyName: ENGLISH_HISTORY_NAME, lines: ENGLISH_LINES }
];

/** The widths where the history holds the long results, height 900: phones, a tablet, a desktop. */
const LONG_RESULT_WIDTHS = [320, 360, 375, 1024, 1440];

/** The narrowest phone, the only width where a result breaks. */
const BREAKING_WIDTH = 320;

/** Parameters of {@link openWithHistory}. */
interface OpenWithHistoryParams {
  /** The page of the test, before it loads. */
  page: Page;
  /** The entries of the history, as the storage keeps them, newest first. */
  entries: readonly Record<string, unknown>[];
}

/** Opens the calculator with entries in its history, its clock fixed at {@link NOW}. */
const openWithHistory = async ({ page, entries }: OpenWithHistoryParams) => {
  await page.clock.setFixedTime(NOW);
  await seedHistoryEntries({ page, entries });
  await page.goto('/');

  await expect(page.locator(RESULT_SELECTOR)).toHaveText('0');
};

/** Parameters of {@link openHistory}. */
interface OpenHistoryParams {
  /** The page of the test, its calculator shown. */
  page: Page;
  /** Name of the history in the language of the page: its panel, its sheet and their button. */
  name: string;
}

/**
 * Opens the history of a page in its language, and gives it: the panel of a desktop, open from the
 * start, or the sheet that the button of a phone opens.
 */
const openHistory = async ({ page, name }: OpenHistoryParams): Promise<Locator> => {
  const historyButton = page.getByRole('button', { name });

  await expect(historyButton).toBeVisible();

  // The panel of a desktop is open from the start, and its button pressed; elsewhere, the button
  // opens the sheet.
  if ((await historyButton.getAttribute('aria-pressed')) !== 'true') {
    await historyButton.click();

    return page.getByRole('dialog', { name });
  }

  return page.getByRole('complementary', { name });
};

/**
 * Reads the lines of the results of the rows of the history: the text of the text nodes of each
 * result, those that share a top within 2 px joined, every line trimmed. A text node that takes
 * more than one line, a group of digits broken inside, fails the page that reads it.
 *
 * @param history - The history whose results are read.
 * @returns The lines of each of its results, in the order of the rows.
 */
const readResultLines = (history: Locator): Promise<string[][]> =>
  history.locator('.e-hist-item__result').evaluateAll(results =>
    results.map(result => {
      const textNodes = document.createTreeWalker(result, NodeFilter.SHOW_TEXT);
      const lines: { top: number; text: string }[] = [];

      while (textNodes.nextNode()) {
        const node = textNodes.currentNode as Text;
        const text = document.createRange();

        text.selectNodeContents(node);

        const rects = text.getClientRects();

        if (rects.length > 1) {
          throw new Error(`a group of digits breaks inside: ${node.textContent ?? ''}`);
        }

        const top = rects.item(0)?.top;

        if (top === undefined) {
          continue;
        }

        const line = lines.find(({ top: lineTop }) => Math.abs(top - lineTop) <= 2);

        if (line === undefined) {
          lines.push({ top, text: node.textContent ?? '' });
        } else {
          line.text += node.textContent ?? '';
        }
      }

      return lines.map(({ text }) => text.trim());
    })
  );

for (const viewport of [DESKTOP_VIEWPORT, PHONE_VIEWPORT]) {
  test.describe(`in English at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport, locale: ENGLISH_LOCALE });

    test('groups the calculations by day and answers the search', async ({ page }) => {
      await openWithHistory({ page, entries: buildEntries(TODAY_NOTE) });
      const history = await openHistory({ page, name: ENGLISH_HISTORY_NAME });

      // The pinned ones first, then one group per day, newest first.
      await expect(history.locator('.history__group h3')).toHaveText(GROUP_HEADINGS);

      const today = history.getByRole('listitem').filter({ hasText: TODAY_NOTE });

      await expect(today.locator('.e-hist-item__expr')).toHaveText('1,250 × 12%');
      await expect(today.locator('.e-hist-item__time')).toHaveText('14:08');
      await expect(today.locator('.e-hist-item__note')).toHaveText(TODAY_NOTE);

      const search = history.getByRole('searchbox', { name: SEARCH_NAME });

      await search.fill('1,250');
      await expect(history.getByRole('listitem')).toHaveCount(5);

      await search.fill('xyz');
      await expect(history.getByText(NO_MATCH_TEXT)).toBeVisible();
    });

    test('shares no word with the page in French', async ({ browser }) => {
      const readPageWords = async (locale: string, historyName: string) => {
        const context = await browser.newContext({ locale, viewport });

        try {
          const page = await context.newPage();

          await openWithHistory({ page, entries: buildEntries('') });
          const history = await openHistory({ page, name: historyName });
          const today = history.getByRole('listitem').filter({ hasText: '14:08' });

          await today.locator('.history-row__summary').click();
          await expect(today).toHaveClass(/is-selected/);

          return await readWords(page);
        } finally {
          await context.close();
        }
      };

      const [frenchWords, englishWords] = [
        await readPageWords(FRENCH_LOCALE, FRENCH_HISTORY_NAME),
        await readPageWords(ENGLISH_LOCALE, ENGLISH_HISTORY_NAME)
      ];

      expect(frenchWords).toEqual(
        expect.arrayContaining(['calculatrice', 'historique', 'ajouter', 'supprimer'])
      );
      expect(englishWords).toEqual(
        expect.arrayContaining(['calculator', 'history', 'add', 'delete'])
      );
      expect(englishWords.filter(word => frenchWords.includes(word)).sort()).toEqual(COMMON_WORDS);
    });

    test('explains a surprising result', async ({ page }) => {
      await page.goto('/');

      await expect(page.locator(RESULT_SELECTOR)).toHaveText('0');
      await page.keyboard.type('2+3*4=');
      await expect(page.locator(RESULT_SELECTOR)).toHaveText('20');
      await page.getByRole('button', { name: EXPLANATION_BUTTON_NAME }).click();

      // Wider than `bp-wide`, the explanation takes the place of the history; on a phone, it is a
      // sheet over the page.
      const explanation =
        viewport.width > BP_WIDE
          ? page.getByRole('complementary', { name: EXPLANATION_TITLE })
          : page.getByRole('dialog', { name: EXPLANATION_TITLE });

      await expect(explanation.getByRole('heading', { level: 2 })).toHaveText(EXPLANATION_TITLE);
      await expect(explanation).toContainText(VISITOR_CAPTION);
      await expect(explanation).toContainText(RULE_TEXT);
      await expect(explanation).toContainText(SCIENTIFIC_TEXT);

      await explanation.getByRole('button', { name: CLOSE_NAME }).click();

      await expect(explanation).toBeHidden();
    });
  });
}

test.describe('in English on a desktop', () => {
  test.use({ viewport: DESKTOP_VIEWPORT, locale: ENGLISH_LOCALE });

  test('acts on a calculation and empties the history', async ({ page }) => {
    await openWithHistory({ page, entries: buildEntries(TODAY_NOTE) });
    const history = await openHistory({ page, name: ENGLISH_HISTORY_NAME });
    const today = history.getByRole('listitem').filter({ hasText: TODAY_NOTE });

    await today.locator('.history-row__summary').click();

    const actions = today.locator('.e-hist-item__actions');

    for (const name of ['Reuse the result', NOTE_ACTION_NAME, 'Pin', DELETE_ACTION_NAME]) {
      await expect(actions.getByRole('button', { name })).toBeVisible();
    }

    await actions.getByRole('button', { name: NOTE_ACTION_NAME }).click();

    // The note leaves the text of its row for the field, so the row is not found by it meanwhile.
    const noteField = history.getByRole('textbox', { name: NOTE_FIELD_NAME });

    await expect(noteField).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(noteField).toHaveCount(0);

    await actions.getByRole('button', { name: DELETE_ACTION_NAME }).click();

    await expect(history.getByRole('listitem')).toHaveCount(4);
    await expect(page.getByRole('button', { name: UNDO_NAME })).toBeVisible();
    await page.getByRole('button', { name: UNDO_NAME }).click();

    await expect(history.getByRole('listitem')).toHaveCount(5);
    await expect(today).toBeVisible();

    await history.getByRole('button', { name: CLEAR_ALL_NAME }).click();

    await expect(history.getByRole('listitem')).toHaveCount(0);
    await expect(history.getByText(EMPTY_HISTORY_TEXT)).toBeVisible();
  });
});

for (const { locale, historyName, lines } of LONG_RESULT_LANGUAGES) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    for (const width of LONG_RESULT_WIDTHS) {
      test.describe(`at ${width} × 900`, () => {
        test.use({ viewport: { width, height: 900 } });

        test('keeps the groups of digits of a long result whole', async ({ page }) => {
          await openWithHistory({ page, entries: LONG_RESULT_ENTRIES });
          const history = await openHistory({ page, name: historyName });

          await expect(history.getByRole('listitem')).toHaveCount(3);
          await waitForStableLayout(page);

          const expected = lines.whole.map((resultLines, index) =>
            width === BREAKING_WIDTH && index === 0 ? lines.brokenFirst : resultLines
          );

          expect(await readResultLines(history)).toEqual(expected);
        });
      });
    }
  });
}
