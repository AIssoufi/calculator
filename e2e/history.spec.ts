import { expect, test, type Page } from '@playwright/test';
import { CALCULATOR_NAME } from './constants';

/** Key of the local storage under which the app keeps the history (`HISTORY_STORAGE_KEY`). */
const HISTORY_STORAGE_KEY = 'calculator.history';

/** A version 4 UUID, which `crypto.randomUUID()` makes in the secure context of `localhost`. */
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Opens the app and waits until its keys listen to the keyboard (see `smoke.spec.ts`). */
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');
  await expect(result).toBeVisible();

  return result;
};

/** Reads the history the app wrote to the local storage. */
const readStoredHistory = (page: Page) =>
  page.evaluate(key => JSON.parse(window.localStorage.getItem(key) ?? 'null'), HISTORY_STORAGE_KEY);

test('keeps each calculation in the local storage, across visits', async ({ page }) => {
  const result = await openCalculator(page);

  await page.keyboard.type('12+3=');
  await expect(result).toHaveText('15');
  await page.keyboard.type('5=');

  const stored = await readStoredHistory(page);

  expect(stored.version).toBe(1);
  expect(stored.entries).toHaveLength(1);
  expect(stored.entries[0]).toMatchObject({
    expression: [
      { type: 'number', value: '12' },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '3' }
    ],
    result: '15',
    note: '',
    pinned: false,
    deletedAt: null
  });
  expect(stored.entries[0].id).toMatch(UUID_V4_PATTERN);

  await page.reload();
  await openCalculator(page);
  await page.keyboard.type('2*4=');

  const reloaded = await readStoredHistory(page);

  expect(reloaded.entries.map(({ result: value }: { result: string }) => value)).toEqual([
    '8',
    '15'
  ]);
});

test('erases none of the calculations of another tab, even from a tab that missed them', async ({
  context
}) => {
  const staleTab = await context.newPage();
  const otherTab = await context.newPage();

  // The stale tab never hears the writes of the other, as a tab brought back from the cache of the
  // browser by its back button: the listener of the capture phase stops every storage event.
  await staleTab.addInitScript(() => {
    window.addEventListener('storage', event => event.stopImmediatePropagation(), true);
  });

  const staleResult = await openCalculator(staleTab);
  await openCalculator(otherTab);

  await staleTab.keyboard.type('1+1=');
  await expect(staleResult).toHaveText('2');
  await otherTab.keyboard.type('2+2=');
  await staleTab.keyboard.type('3+3=');
  await expect(staleResult).toHaveText('6');

  const stored = await readStoredHistory(staleTab);

  expect(stored.entries.map(({ result: value }: { result: string }) => value)).toEqual([
    '6',
    '4',
    '2'
  ]);
});

test('computes as usual when the storage holds unreadable data', async ({ page }) => {
  await page.addInitScript(key => {
    window.localStorage.setItem(key, '{"version":1,"entries":[{"id":');
  }, HISTORY_STORAGE_KEY);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  const result = await openCalculator(page);
  await page.keyboard.type('7*6=');

  await expect(result).toHaveText('42');
  expect(errors).toEqual([]);
});

test('computes as usual when the browser refuses the storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      }
    });
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  const result = await openCalculator(page);
  await page.keyboard.type('7*6=');

  await expect(result).toHaveText('42');
  expect(errors).toEqual([]);
});
