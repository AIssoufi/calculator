import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import {
  ACCOUNT_PATH,
  AUTH_PATHS,
  AVATAR_NAME,
  CALCULATOR_NAME,
  ENGLISH_CALCULATOR_NAME,
  ENGLISH_LOCALE,
  HISTORY_API_PATH,
  IMPORT_DEVICE_ENTRIES,
  IMPORT_DIALOG_NAME,
  MOCKUP_SESSION,
  SIGNED_IN_FLAG_KEY
} from './constants';
import { seedHistoryEntries } from './utils';

// The sync of the history of an account, between two browsers signed in to the same account. A real
// account takes a sign-in with Google or GitHub, which a test cannot do: the tests answer the
// routes of the Worker themselves, from one history kept here, which stamps each change it
// receives, as the Worker does.

/** The chunk of the import dialog, apart from the code of the sync, in the build of the site. */
const IMPORT_DIALOG_CHUNK = '**/assets/ImportDialog-*.js';

/** An entry of the history of the account, as the Worker keeps it. */
interface AccountEntry {
  /** Identifier of the entry, made by the browser. */
  id: string;
  /** The stamp of the server, at its last change. */
  updatedAt: number;
}

/** Parameters of `connect` of {@link AccountServer}. */
interface ConnectParams {
  /** The browser. */
  context: BrowserContext;
  /** Whether the browser is signed in before its first page. @default true */
  isSignedIn?: boolean;
}

/** The history of the account, which both browsers read and write. */
interface AccountServer {
  /** The entries, by identifier. */
  entries: Map<string, AccountEntry>;
  /**
   * Answers the requests of a browser to the Worker, and signs it in before its first page unless
   * `isSignedIn` is false: a visitor, until one of its tabs signs in.
   */
  connect: (params: ConnectParams) => Promise<void>;
  /** Cuts or restores the network of a browser, its requests to the Worker included. */
  setOffline: (params: { context: BrowserContext; isOffline: boolean }) => Promise<void>;
}

/** Creates the history of an account, empty, on a fake Worker. */
const createAccountServer = (): AccountServer => {
  const entries = new Map<string, AccountEntry>();
  const offlineContexts = new Set<BrowserContext>();
  let lastStamp = 0;

  const stamp = () => {
    lastStamp = Math.max(Date.now(), lastStamp + 1);

    return lastStamp;
  };

  // `GET /api/history?since=`: the changes stamped after `since`, the whole history from 0.
  const readChanges = (since: number) => {
    const changes = [...entries.values()]
      .filter(entry => entry.updatedAt > since)
      .sort((first, second) => first.updatedAt - second.updatedAt);

    return {
      entries: changes,
      cursor: changes.at(-1)?.updatedAt ?? since,
      isFullHistory: since === 0
    };
  };

  // `POST /api/history`: the late change wins, stamped when it arrives.
  const writeChanges = (changes: AccountEntry[]) => {
    changes.forEach(change => entries.set(change.id, { ...change, updatedAt: stamp() }));

    return { written: changes.length };
  };

  return {
    entries,
    connect: async ({ context, isSignedIn = true }) => {
      if (isSignedIn) {
        await context.addInitScript(key => {
          if (window.localStorage.getItem(key) === null) {
            window.localStorage.setItem(key, '1');
          }
        }, SIGNED_IN_FLAG_KEY);
      }

      await context.route('**/api/**', async route => {
        if (offlineContexts.has(context)) {
          await route.abort('internetdisconnected');
          return;
        }

        const request = route.request();
        const url = new URL(request.url());

        if (url.pathname === AUTH_PATHS.session) {
          await route.fulfill({ json: MOCKUP_SESSION });
          return;
        }

        if (url.pathname === AUTH_PATHS.signOut) {
          await route.fulfill({ json: { success: true } });
          return;
        }

        if (url.pathname !== HISTORY_API_PATH) {
          await route.fulfill({ status: 404, json: { message: 'Not found' } });
          return;
        }

        const isWrite = request.method() === 'POST';

        await route.fulfill({
          json: isWrite
            ? writeChanges((request.postDataJSON() as { changes: AccountEntry[] }).changes)
            : readChanges(Number(url.searchParams.get('since')) || 0)
        });
      });
    },
    setOffline: async ({ context, isOffline }) => {
      if (isOffline) {
        offlineContexts.add(context);
      } else {
        offlineContexts.delete(context);
      }

      await context.setOffline(isOffline);
    }
  };
};

/** The browsers a test opened, closed after it. */
const contexts: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(contexts.splice(0).map(context => context.close()));
});

/** Parameters of {@link openSignedIn}. */
interface OpenSignedInParams {
  /** The browser of the test. */
  browser: Browser;
  /** The history of the account. */
  server: AccountServer;
  /** The history of the device, before the sign-in, as the storage keeps it. @default none */
  deviceEntries?: readonly Record<string, unknown>[];
  /**
   * Locale of the browser, which says in which language its page opens.
   *
   * @default the one of the browser of the tests
   */
  locale?: string;
  /** Name of the calculator, in the language of the page. @default 'Calculatrice' */
  calculatorName?: string;
}

/**
 * Opens the calculator in a new browser signed in to the account, and waits until its keys listen
 * to the keyboard (see `smoke.spec.ts`).
 */
const openSignedIn = async ({
  browser,
  server,
  deviceEntries,
  locale,
  calculatorName = CALCULATOR_NAME
}: OpenSignedInParams) => {
  // An option given as `undefined` would replace the locale of the configuration by the machine's.
  const context = await browser.newContext(locale ? { locale } : {});

  contexts.push(context);
  await server.connect({ context });

  const page = await context.newPage();

  if (deviceEntries) {
    await seedHistoryEntries({ page, entries: deviceEntries });
  }

  await page.goto('/');
  await expect(
    page.getByRole('region', { name: calculatorName }).getByRole('status')
  ).toBeVisible();

  return { context, page };
};

/** Name of the history in French: the heading of the panel and the name of its button. */
const FRENCH_HISTORY_NAME = 'Historique';

/** The same name on the page in English. */
const ENGLISH_HISTORY_NAME = 'History';

/** The history panel of a page, beside the calculator on a desktop, in the language of the page. */
const getHistory = (page: Page, name = FRENCH_HISTORY_NAME) =>
  page.getByRole('complementary', { name });

/** Makes a page sync at once, as it does when its window comes back in focus. */
const focusWindow = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('focus')));

test('shows on a browser the calculations made on another, both ways', async ({ browser }) => {
  const server = createAccountServer();
  const first = await openSignedIn({ browser, server });

  await expect(getHistory(first.page).getByText('Synchronisé')).toBeVisible();
  await first.page.keyboard.type('7+5=');
  await expect.poll(() => server.entries.size).toBe(1);

  const second = await openSignedIn({ browser, server });
  const secondRows = getHistory(second.page).getByRole('listitem');

  await expect(secondRows).toHaveCount(1);
  await expect(secondRows).toContainText('= 12');

  await second.page.keyboard.type('2*4=');
  await expect.poll(() => server.entries.size).toBe(2);
  await focusWindow(first.page);

  const firstRows = getHistory(first.page).getByRole('listitem');

  await expect(firstRows).toHaveCount(2);
  await expect(firstRows.first()).toContainText('= 8');
});

test('keeps the calculations made offline, then sends them', async ({ browser }) => {
  const server = createAccountServer();
  const { context, page } = await openSignedIn({ browser, server });
  const history = getHistory(page);

  await expect(history.getByText('Synchronisé')).toBeVisible();
  await server.setOffline({ context, isOffline: true });
  await page.keyboard.type('9+1=');

  await expect(history.getByText('Hors ligne · 1 en attente')).toBeVisible();
  await expect(history.locator('.is-pending')).toHaveCount(1);
  expect(server.entries.size).toBe(0);

  await server.setOffline({ context, isOffline: false });

  await expect(history.getByText('Synchronisé')).toBeVisible();
  await expect(history.locator('.is-pending')).toHaveCount(0);
  expect(server.entries.size).toBe(1);
});

test('says the states of the sync in English', async ({ browser }) => {
  const server = createAccountServer();
  const { context, page } = await openSignedIn({
    browser,
    server,
    locale: ENGLISH_LOCALE,
    calculatorName: ENGLISH_CALCULATOR_NAME
  });
  const history = getHistory(page, ENGLISH_HISTORY_NAME);
  const result = page.getByRole('region', { name: ENGLISH_CALCULATOR_NAME }).getByRole('status');

  await expect(history.getByText('Synced')).toBeVisible();
  await server.setOffline({ context, isOffline: true });
  await page.keyboard.type('9+1=');

  await expect(result).toHaveText('10');
  await expect(history.getByText('Offline · 1 pending')).toBeVisible();
  await expect(history.locator('.is-pending')).toHaveCount(1);
  expect(server.entries.size).toBe(0);

  await server.setOffline({ context, isOffline: false });

  await expect(history.getByText('Synced')).toBeVisible();
  await expect(history.locator('.is-pending')).toHaveCount(0);
  expect(server.entries.size).toBe(1);
});

test('sends the calculations made before the Worker confirmed the session', async ({ browser }) => {
  const server = createAccountServer();
  const { context, page } = await openSignedIn({ browser, server });

  await expect(getHistory(page).getByText('Synchronisé')).toBeVisible();

  // The check of the session after the reload waits for the calculation.
  let answerSession: () => void = () => undefined;
  const isCalculated = new Promise<void>(resolve => {
    answerSession = resolve;
  });

  await context.route(`**${AUTH_PATHS.session}`, async route => {
    await isCalculated;
    await route.fallback();
  });
  await page.reload();
  await expect(
    page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
  ).toBeVisible();
  await page.keyboard.type('7+5=');
  await expect(getHistory(page).getByRole('listitem')).toHaveCount(1);
  answerSession();

  await expect(getHistory(page).getByText('Synchronisé')).toBeVisible();
  await expect.poll(() => server.entries.size).toBe(1);
  await expect(getHistory(page).getByRole('listitem')).toHaveCount(1);
});

test('adds the history of a device to the account at its first sign-in', async ({ browser }) => {
  const server = createAccountServer();
  const first = await openSignedIn({ browser, server });

  // A calculation made before the first check of the session belongs to the device: the import
  // offers it.
  await expect(getHistory(first.page).getByText('Synchronisé')).toBeVisible();
  await first.page.keyboard.type('7+5=');
  await expect.poll(() => server.entries.size).toBe(1);

  const second = await openSignedIn({ browser, server, deviceEntries: IMPORT_DEVICE_ENTRIES });
  const dialog = second.page.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

  await expect(dialog).toContainText('12 calculs et 3 notes sont enregistrés sur cet appareil.');
  await dialog.getByRole('button', { name: 'Ajouter à mon compte' }).click();
  await expect(dialog.getByRole('status')).toContainText('12 calculs et 3 notes importés.');
  await dialog.getByRole('button', { name: 'Ouvrir la calculatrice' }).click();

  await expect(dialog).toBeHidden();
  await expect(getHistory(second.page).getByRole('listitem')).toHaveCount(13);
  expect(server.entries.size).toBe(13);

  await focusWindow(first.page);
  await expect(getHistory(first.page).getByRole('listitem')).toHaveCount(13);

  // The offer comes once per device: a new visit asks nothing.
  await second.page.reload();
  await expect(getHistory(second.page).getByRole('listitem')).toHaveCount(13);
  await expect(dialog).toBeHidden();
});

test('offers the import on the calculator after a first sign-in that led to « Mon compte » (#260)', async ({
  browser
}) => {
  const server = createAccountServer();
  const context = await browser.newContext();

  contexts.push(context);
  await server.connect({ context });

  const page = await context.newPage();

  await seedHistoryEntries({ page, entries: IMPORT_DEVICE_ENTRIES });

  const historyRead = page.waitForRequest(
    request => new URL(request.url()).pathname === HISTORY_API_PATH
  );

  // Where the service leads a visitor who opened « Mon compte », once signed in.
  await page.goto(ACCOUNT_PATH);

  const dialog = page.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

  await expect(page).toHaveTitle('Mon compte | Calculatrice');
  // The sync started, and with it the offer, which « Mon compte » does not show.
  await historyRead;
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  expect(server.entries.size).toBe(0);

  await page.getByRole('link', { name: 'Retour à la calculatrice' }).click();

  await expect(dialog).toContainText('12 calculs et 3 notes sont enregistrés sur cet appareil.');
});

test('says that an import made offline reaches the other devices later, then sends it', async ({
  browser
}) => {
  const server = createAccountServer();
  const { context, page } = await openSignedIn({
    browser,
    server,
    deviceEntries: IMPORT_DEVICE_ENTRIES
  });
  const dialog = page.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

  await expect(dialog).toContainText('12 calculs et 3 notes sont enregistrés sur cet appareil.');
  await server.setOffline({ context, isOffline: true });
  await dialog.getByRole('button', { name: 'Ajouter à mon compte' }).click();
  await expect(dialog.getByRole('status')).toHaveText(
    '12 calculs et 3 notes ajoutés à votre compte. Ils rejoindront vos autres appareils dès que possible.'
  );
  await dialog.getByRole('button', { name: 'Ouvrir la calculatrice' }).click();
  await expect(getHistory(page).getByText('Hors ligne · 12 en attente')).toBeVisible();

  await server.setOffline({ context, isOffline: false });
  await expect.poll(() => server.entries.size).toBe(12);
  await expect(getHistory(page).getByText('Synchronisé')).toBeVisible();
});

test('says a sync that failed over the calculations it shows, and syncs again', async ({
  browser
}) => {
  const server = createAccountServer();
  const { context, page } = await openSignedIn({ browser, server });
  const history = getHistory(page);

  await expect(history.getByText('Synchronisé')).toBeVisible();
  await page.keyboard.type('7+5=');
  await expect.poll(() => server.entries.size).toBe(1);

  await context.route(`**${HISTORY_API_PATH}**`, route =>
    route.fulfill({ status: 500, json: { message: 'failed' } })
  );
  await focusWindow(page);

  const banner = history.getByRole('alert');

  await expect(banner).toContainText('Synchronisation impossible.');
  await expect(history.getByRole('listitem')).toHaveCount(1);

  await context.unroute(`**${HISTORY_API_PATH}**`);
  await banner.getByRole('button', { name: 'Réessayer' }).click();
  await expect(history.getByText('Synchronisé')).toBeVisible();
  await expect(banner).toBeHidden();
});

test('starts the sync in a tab open before another tab signed in, and stops it at the sign-out', async ({
  browser
}) => {
  const server = createAccountServer();
  const context = await browser.newContext();

  contexts.push(context);
  await server.connect({ context, isSignedIn: false });

  // A visitor computes in a first tab, then signs in from a second one. The dialog of the first
  // loads once the second answered the import, as on a slow network: that answer comes before
  // the dialog listens to the other tabs.
  const first = await context.newPage();
  let answerImport = () => undefined as void;
  const importAnswered = new Promise<void>(resolve => {
    answerImport = resolve;
  });

  await first.route(IMPORT_DIALOG_CHUNK, async route => {
    await importAnswered;
    await route.continue();
  });
  await first.goto('/');
  await expect(
    first.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
  ).toBeVisible();
  await first.keyboard.type('7+5=');

  const second = await context.newPage();

  await second.goto('/');
  await second.evaluate(key => window.localStorage.setItem(key, '1'), SIGNED_IN_FLAG_KEY);
  await second.reload();

  const dialog = second.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

  await dialog.getByRole('button', { name: 'Ajouter à mon compte' }).click();
  await dialog.getByRole('button', { name: 'Ouvrir la calculatrice' }).click();
  answerImport();
  await expect.poll(() => server.entries.size).toBe(1);

  // The first tab follows: it shows the avatar and syncs, its import answered in the second.
  await expect(first.getByRole('button', { name: AVATAR_NAME })).toBeVisible();
  await expect(getHistory(first).getByText('Synchronisé')).toBeVisible();
  await expect(first.getByRole('dialog', { name: IMPORT_DIALOG_NAME })).toBeHidden();
  await first.keyboard.type('2*4=');
  await expect.poll(() => server.entries.size).toBe(2);

  // The sign-out of the second tab stops the sync of the first.
  await second.getByRole('button', { name: AVATAR_NAME }).click();
  await second.getByRole('menuitem', { name: 'Se déconnecter' }).click();
  await expect(second.getByRole('button', { name: AVATAR_NAME })).toBeHidden();
  await expect(getHistory(first).getByText('Synchronisé')).toBeHidden();
  await first.keyboard.type('9-1=');
  await expect(getHistory(first).getByRole('listitem').first()).toContainText('= 8');
  expect(server.entries.size).toBe(2);
});
