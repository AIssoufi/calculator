import { randomBytes } from 'node:crypto';

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

import { CALCULATOR_NAME, HISTORY_STORAGE_KEY, RESULT_SELECTOR } from './constants';

// This spec runs shared sessions through the Worker and its Durable Object (decision 0016), from
// two browser contexts, as two people would: each page opens the WebSocket of the session under
// the Content-Security-Policy of the site and speaks its protocol, and one of them enters through
// the page of the invitation link. `session-screens.spec.ts` checks each screen of that page.

/** A message received from the session, as the page parsed it. */
type ReceivedMessage = { type: string } & Record<string, unknown>;

/** What a page keeps of its WebSocket, on `window`. */
interface SessionWindow {
  /** The WebSocket of the session. */
  sessionSocket: WebSocket;
  /** The messages received, in order, and the close code once the session closed it. */
  sessionState: { messages: ReceivedMessage[]; closeCode: number | null };
}

/** A participant of the tests: their page and the secret their browser keeps. */
interface Participant {
  /** The page. */
  page: Page;
  /** The secret of the browser, which gives the seat back. */
  secret: string;
}

/** Parameters of {@link enterSession}. */
interface EnterSessionParams {
  /** The page, at the site. */
  page: Page;
  /** Identifier of the session. */
  sessionId: string;
  /** First name. */
  name: string;
  /** How the browser enters. @default 'join' */
  intent?: 'create' | 'join' | 'resume';
  /** Secret of the browser. @default a new one */
  secret?: string;
}

/** Parameters of {@link sendMessage}. */
interface SendMessageParams {
  /** The page. */
  page: Page;
  /** The message, sent as JSON. */
  message: Record<string, unknown>;
}

/** Parameters of {@link lastOf}. */
interface LastOfParams {
  /** The page. */
  page: Page;
  /** The type of the message. */
  type: string;
}

/** Parameters of {@link pressKey}. */
interface PressKeyParams {
  /** Who presses the key. */
  by: Page;
  /** Identifier of the key. */
  key: string;
  /** A page that receives the new state, to wait for. */
  watcher: Page;
}

/** A random identifier of 128 bits in base64url, as a session and a browser are named. */
const randomId = () => randomBytes(16).toString('base64url');

/** Opens the WebSocket of a session from a page and says hello. */
const enterSession = async ({
  page,
  sessionId,
  name,
  intent = 'join',
  secret = randomId()
}: EnterSessionParams): Promise<Participant> => {
  await page.evaluate(
    ({ path, hello }) =>
      new Promise<void>((resolve, reject) => {
        const url = new URL(path, location.href);

        url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

        const socket = new WebSocket(url);
        const sessionState: SessionWindow['sessionState'] = { messages: [], closeCode: null };

        Object.assign(window, { sessionSocket: socket, sessionState });
        socket.addEventListener('message', event => {
          sessionState.messages.push(JSON.parse(String(event.data)) as ReceivedMessage);
        });
        socket.addEventListener('close', event => {
          sessionState.closeCode = event.code;
        });
        socket.addEventListener('open', () => {
          socket.send(JSON.stringify(hello));
          resolve();
        });
        socket.addEventListener('error', () => reject(new Error('The WebSocket failed.')));
      }),
    { path: `/session/${sessionId}`, hello: { type: 'hello', intent, secret, name } }
  );

  return { page, secret };
};

/** Reads the messages a page received. */
const readMessages = (page: Page) =>
  page.evaluate(() => (window as unknown as SessionWindow).sessionState.messages);

/** Reads the close code of the WebSocket of a page, or `null` while it is open. */
const readCloseCode = (page: Page) =>
  page.evaluate(() => (window as unknown as SessionWindow).sessionState.closeCode);

/** Sends a message from a page. */
const sendMessage = ({ page, message }: SendMessageParams) =>
  page.evaluate(
    payload => (window as unknown as SessionWindow).sessionSocket.send(JSON.stringify(payload)),
    message
  );

/** Reads the last message of a type that a page received. */
const lastOf = async ({ page, type }: LastOfParams) =>
  (await readMessages(page)).filter(message => message.type === type).at(-1);

/** Presses a key from a page and waits until another page receives the new state. */
const pressKey = async ({ by, key, watcher }: PressKeyParams) => {
  const statesBefore = (await readMessages(watcher)).filter(({ type }) => type === 'state').length;

  await sendMessage({ page: by, message: { type: 'key', key } });
  await expect
    .poll(async () => (await readMessages(watcher)).filter(({ type }) => type === 'state').length)
    .toBeGreaterThan(statesBefore);
};

/** The browser contexts that a test opened, closed after it. */
const contexts: BrowserContext[] = [];

/** Opens the site in a new browser context, as another person. */
const openPage = async (browser: Browser) => {
  const context = await browser.newContext();

  contexts.push(context);
  const page = await context.newPage();

  await page.goto('/');

  return page;
};

/** Opens a session with Adam as its host and Sarah as a guest, each in their own context. */
const startSession = async (browser: Browser) => {
  const sessionId = randomId();
  const adam = await enterSession({
    page: await openPage(browser),
    sessionId,
    name: 'Adam',
    intent: 'create'
  });
  const sarah = await enterSession({ page: await openPage(browser), sessionId, name: 'Sarah' });

  await expect.poll(() => lastOf({ page: sarah.page, type: 'welcome' })).toBeTruthy();

  return { sessionId, adam, sarah };
};

test.afterEach(async () => {
  await Promise.all(contexts.splice(0).map(context => context.close()));
});

test.describe('a shared session', () => {
  test('shows the same calculator and the same result to both, and relays the cursors', async ({
    browser
  }) => {
    const { adam, sarah } = await startSession(browser);
    const keys = [
      [sarah.page, 'digit-4'],
      [sarah.page, 'digit-8'],
      [adam.page, 'operator-*'],
      [adam.page, 'digit-3'],
      [sarah.page, 'equals']
    ] as const;

    for (const [by, key] of keys) {
      await pressKey({ by, key, watcher: by === adam.page ? sarah.page : adam.page });
    }

    await expect
      .poll(() => lastOf({ page: adam.page, type: 'result' }))
      .toMatchObject({
        calculation: { result: '144' }
      });
    expect(await lastOf({ page: sarah.page, type: 'result' })).toMatchObject({
      calculation: { result: '144' }
    });
    expect((await lastOf({ page: adam.page, type: 'state' }))?.calculator).toEqual(
      (await lastOf({ page: sarah.page, type: 'state' }))?.calculator
    );

    await sendMessage({
      page: sarah.page,
      message: { type: 'cursor', position: { x: 0.4, y: 0.6 } }
    });

    await expect
      .poll(() => lastOf({ page: adam.page, type: 'cursor' }))
      .toMatchObject({
        position: { x: 0.4, y: 0.6 }
      });
  });

  test('refuses the keys of a guest who may only watch, and a fifth participant', async ({
    browser
  }) => {
    const { sessionId, adam, sarah } = await startSession(browser);

    await sendMessage({ page: adam.page, message: { type: 'guestRole', role: 'watch' } });
    await expect
      .poll(() => lastOf({ page: sarah.page, type: 'participants' }))
      .toMatchObject({ guestRole: 'watch' });
    await sendMessage({ page: sarah.page, message: { type: 'key', key: 'digit-7' } });

    await expect
      .poll(() => lastOf({ page: sarah.page, type: 'refused' }))
      .toEqual({
        type: 'refused',
        key: 'digit-7'
      });

    for (const name of ['Léo', 'Mia']) {
      await enterSession({ page: await openPage(browser), sessionId, name });
    }

    const fifth = await enterSession({ page: await openPage(browser), sessionId, name: 'Zoé' });

    await expect.poll(() => readMessages(fifth.page)).toEqual([{ type: 'closed', reason: 'full' }]);
    await expect.poll(() => readCloseCode(fifth.page)).toBe(1000);
  });

  test('gives a guest their seat back after a dropped connection', async ({ browser }) => {
    const { sessionId, adam, sarah } = await startSession(browser);
    const firstWelcome = await lastOf({ page: sarah.page, type: 'welcome' });

    await sarah.page.evaluate(() => (window as unknown as SessionWindow).sessionSocket.close());
    await expect
      .poll(() => lastOf({ page: adam.page, type: 'participants' }))
      .toMatchObject({ participants: [{}, { name: 'Sarah', isConnected: false }] });

    await enterSession({ ...sarah, sessionId, name: 'Sarah', intent: 'resume' });

    await expect
      .poll(() => lastOf({ page: sarah.page, type: 'welcome' }))
      .toMatchObject({
        you: firstWelcome?.you,
        participants: [{}, { name: 'Sarah', color: 'peer-1', isConnected: true }]
      });
  });

  test('lets the host remove a guest and end the session for everyone', async ({ browser }) => {
    const { sessionId, adam, sarah } = await startSession(browser);
    const leo = await enterSession({ page: await openPage(browser), sessionId, name: 'Léo' });

    await expect.poll(() => lastOf({ page: leo.page, type: 'welcome' })).toBeTruthy();

    const leoWelcome = await lastOf({ page: leo.page, type: 'welcome' });

    await sendMessage({
      page: adam.page,
      message: { type: 'remove', participantId: leoWelcome?.you }
    });

    await expect
      .poll(() => lastOf({ page: leo.page, type: 'closed' }))
      .toEqual({
        type: 'closed',
        reason: 'removed',
        hostName: 'Adam'
      });

    await sendMessage({ page: adam.page, message: { type: 'end' } });

    for (const page of [adam.page, sarah.page]) {
      await expect
        .poll(() => lastOf({ page, type: 'closed' }))
        .toEqual({
          type: 'closed',
          reason: 'ended',
          hostName: 'Adam'
        });
      await expect.poll(() => readCloseCode(page)).toBe(1000);
    }
  });

  test('lets a guest enter from the invitation link and calculate with the host', async ({
    browser
  }) => {
    const sessionId = randomId();
    const adam = await enterSession({
      page: await openPage(browser),
      sessionId,
      name: 'Adam',
      intent: 'create'
    });

    await expect.poll(() => lastOf({ page: adam.page, type: 'welcome' })).toBeTruthy();

    const karim = await openPage(browser);
    const display = karim.getByRole('region', { name: CALCULATOR_NAME }).locator(RESULT_SELECTOR);

    await karim.goto(`/s/${sessionId}`);
    await expect(karim.getByRole('heading', { level: 1 })).toHaveText(
      'Adam vous invite à calculer ensemble'
    );
    await karim.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
    await karim.getByRole('button', { name: 'Rejoindre la session' }).click();
    await expect(display).toBeVisible();
    await expect
      .poll(() => lastOf({ page: adam.page, type: 'participants' }))
      .toMatchObject({ participants: [{ name: 'Adam' }, { name: 'Karim', color: 'peer-1' }] });

    await karim.locator('[data-key-id="digit-6"]').click();
    await expect
      .poll(async () => (await lastOf({ page: adam.page, type: 'state' }))?.calculator)
      .toMatchObject({ engine: { entry: '6' } });

    await sendMessage({ page: adam.page, message: { type: 'key', key: 'digit-9' } });

    await expect(display).toContainText('69');
  });

  test('writes each result into the history with the initial of who pressed =', async ({
    browser
  }) => {
    const sessionId = randomId();
    const adam = await enterSession({
      page: await openPage(browser),
      sessionId,
      name: 'Adam',
      intent: 'create'
    });

    await expect.poll(() => lastOf({ page: adam.page, type: 'welcome' })).toBeTruthy();

    const karim = await openPage(browser);
    const display = karim.getByRole('region', { name: CALCULATOR_NAME }).locator(RESULT_SELECTOR);

    await karim.goto(`/s/${sessionId}`);
    await karim.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
    await karim.getByRole('button', { name: 'Rejoindre la session' }).click();
    await expect(display).toBeVisible();

    for (const key of ['digit-7', 'operator-+', 'digit-2', 'equals']) {
      await sendMessage({ page: adam.page, message: { type: 'key', key } });
    }
    await expect(display).toHaveText('9');

    for (const key of ['operator-+', 'digit-1', 'equals']) {
      await karim.locator(`[data-key-id="${key}"]`).click();
    }
    await expect(display).toHaveText('10');

    const historyButton = karim.getByRole('button', { name: 'Historique' });

    if ((await historyButton.getAttribute('aria-pressed')) === 'false') {
      await historyButton.click();
    }

    const rows = karim.locator('.history-row__summary');

    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toHaveAccessibleName(/^Vous,\s*9 \+ 1/);
    await expect(rows.nth(0).locator('.e-avatar')).toHaveText('K');
    await expect(rows.nth(0).locator('.e-avatar')).toHaveClass(/e-avatar--me/);
    await expect(rows.nth(1)).toHaveAccessibleName(/^Adam,\s*7 \+ 2/);
    await expect(rows.nth(1).locator('.e-avatar')).toHaveText('A');
    await expect(rows.nth(1).locator('.e-avatar')).toHaveClass(/is-ink/);

    // After a reload, the history keeps the initial only, never the first name of another
    // participant (écart #269).
    await karim.reload();
    await expect(display).toBeVisible();
    if ((await historyButton.getAttribute('aria-pressed')) === 'false') {
      await historyButton.click();
    }
    await expect(rows.nth(1)).toHaveAccessibleName(/^Participant A,\s*7 \+ 2/);
    await expect(rows.nth(1).locator('[title]')).toHaveAttribute('title', 'Participant A');
    await expect(rows.nth(0)).toHaveAccessibleName(/^Vous,\s*9 \+ 1/);
    expect(
      await karim.evaluate(key => window.localStorage.getItem(key), HISTORY_STORAGE_KEY)
    ).not.toContain('Adam');
  });

  test('closes the connection of a browser that sends an invalid message', async ({ browser }) => {
    const { sarah } = await startSession(browser);

    await sendMessage({ page: sarah.page, message: { type: 'key', key: 'digit-12' } });

    await expect.poll(() => readCloseCode(sarah.page)).toBe(1008);
  });
});
