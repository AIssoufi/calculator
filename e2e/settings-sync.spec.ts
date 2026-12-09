import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import {
  ACCOUNT_PATH,
  AUTH_PATHS,
  CALCULATOR_NAME,
  EFFECTS_STORAGE_KEY,
  HISTORY_API_PATH,
  MOCKUP_SESSION,
  SIGNED_IN_FLAG_KEY
} from './constants';
import { openSettingsPanel } from './utils';

// The sync of the settings of an account (T11b), « Synchroniser aussi les réglages » of « Mon
// compte », between two browsers signed in to the same account. A real account takes a sign-in
// with Google or GitHub, which a test cannot do: the tests answer the routes of the Worker
// themselves, from the settings kept here, as Better Auth keeps them in the `settings` column.

/** The settings of the account, which both browsers read and write. */
interface SettingsServer {
  /** The settings the account keeps, `null` while their sync is off. */
  settings: string | null;
}

/** Name of the switch of « Mon compte ». */
const SWITCH_NAME = 'Synchroniser aussi les réglages';

/** The browsers a test opened, closed after it. */
const contexts: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(contexts.splice(0).map(context => context.close()));
});

/** Parameters of {@link openSignedIn}. */
interface OpenSignedInParams {
  /** The browser of the test. */
  browser: Browser;
  /** The settings of the account. */
  server: SettingsServer;
  /** The page to open. @default '/' */
  route?: string;
  /** The effects this browser chose before, as the storage keeps them. @default none */
  effects?: string;
}

/**
 * Opens a page in a new browser signed in to the account, whose Worker keeps the settings that
 * `update-user` receives and gives them back with the session, and waits until the page shows.
 */
const openSignedIn = async ({ browser, server, route = '/', effects }: OpenSignedInParams) => {
  const context = await browser.newContext();

  contexts.push(context);
  await context.addInitScript(
    ({ flagKey, effectsKey, effects: chosenEffects }) => {
      if (window.localStorage.getItem(flagKey) !== null) {
        return;
      }

      window.localStorage.setItem(flagKey, '1');

      if (chosenEffects !== undefined) {
        window.localStorage.setItem(effectsKey, chosenEffects);
      }
    },
    { flagKey: SIGNED_IN_FLAG_KEY, effectsKey: EFFECTS_STORAGE_KEY, effects }
  );
  await context.route('**/api/**', async apiRoute => {
    const request = apiRoute.request();
    const { pathname } = new URL(request.url());

    if (pathname === AUTH_PATHS.session) {
      const { settings } = server;
      const user = { ...MOCKUP_SESSION.user, ...(settings !== null && { settings }) };

      await apiRoute.fulfill({ json: { ...MOCKUP_SESSION, user } });
      return;
    }

    if (pathname === AUTH_PATHS.updateUser) {
      const body = request.postDataJSON() as { settings?: string | null };

      if (body.settings !== undefined) {
        server.settings = body.settings;
      }

      await apiRoute.fulfill({ json: { status: true } });
      return;
    }

    // The history of the account stays empty: its sync has its own tests (history-sync.spec.ts).
    await (pathname === HISTORY_API_PATH
      ? apiRoute.fulfill({ json: { entries: [], cursor: 0, isFullHistory: true } })
      : apiRoute.fulfill({ status: 404, json: { message: 'Not found' } }));
  });

  const page = await context.newPage();

  await page.goto(route);

  return page;
};

/** Reads the effects that a page keeps for its browser. */
const readEffects = (page: Page) =>
  page.evaluate(key => window.localStorage.getItem(key), EFFECTS_STORAGE_KEY);

test('gives the effects chosen on a browser to the others, once the sync is on', async ({
  browser
}) => {
  const server: SettingsServer = { settings: null };
  const first = await openSignedIn({ browser, server, route: ACCOUNT_PATH, effects: 'soft' });
  const toggle = first.getByRole('switch', { name: SWITCH_NAME });

  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect.poll(() => server.settings).toBe('{"effects":"soft"}');

  const second = await openSignedIn({ browser, server, effects: 'off' });

  await expect(second.getByRole('region', { name: CALCULATOR_NAME })).toBeVisible();
  await expect.poll(() => readEffects(second)).toBe('soft');

  const { dialog } = await openSettingsPanel(second);

  await expect(dialog.getByRole('button', { name: 'Doux' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await dialog.getByRole('button', { name: 'Plein' }).click();
  await expect.poll(() => server.settings).toBe('{"effects":"full"}');

  await first.goto('/');
  await expect.poll(() => readEffects(first)).toBe('full');
});

test('keeps the effects of each browser once the sync is off', async ({ browser }) => {
  const server: SettingsServer = { settings: '{"effects":"soft"}' };
  const first = await openSignedIn({ browser, server, route: ACCOUNT_PATH });
  const toggle = first.getByRole('switch', { name: SWITCH_NAME });

  await expect.poll(() => readEffects(first)).toBe('soft');
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect.poll(() => server.settings).toBeNull();

  const second = await openSignedIn({ browser, server, effects: 'off' });

  await expect(second.getByRole('region', { name: CALCULATOR_NAME })).toBeVisible();

  const { dialog } = await openSettingsPanel(second);

  await dialog.getByRole('button', { name: 'Plein' }).click();
  await expect.poll(() => readEffects(second)).toBe('full');
  expect(server.settings).toBeNull();
  expect(await readEffects(first)).toBe('soft');
});

test('puts the switch back and says so when the Worker could not keep the change', async ({
  browser
}) => {
  const server: SettingsServer = { settings: null };
  const page = await openSignedIn({ browser, server, route: ACCOUNT_PATH });
  const toggle = page.getByRole('switch', { name: SWITCH_NAME });

  await expect(toggle).not.toBeChecked();
  await page.context().route(`**${AUTH_PATHS.updateUser}`, route => route.abort('failed'));
  await toggle.click();

  await expect(page.getByText('Réglage non enregistré')).toBeVisible();
  await expect(toggle).not.toBeChecked();
  expect(server.settings).toBeNull();
});
