import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  AUTH_PATHS,
  CALCULATOR_NAME,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  MOCKUP_SESSION,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SERVICE_PAGE_PATH,
  SESSION_ADDRESS,
  SESSION_CHUNK_PATTERN,
  SESSION_GUEST,
  SESSION_HOST,
  SESSION_SELF,
  SESSION_WELCOME,
  SIGN_IN_NAME
} from './constants';
import {
  answerAsRunningSession,
  buildSessionCalculator,
  buildSessionResult,
  getBox,
  readTokenTime,
  recordFlagEdges,
  routeSession,
  signInAsMockupUser,
  waitForStableLayout,
  type Box,
  type FakeSession
} from './utils';

// This spec opens the screens of a shared session (T10b) at an invitation link, with a fake
// session that the test drives: Connecting, slow or cancelled, « Rejoindre », with « Me connecter
// d'abord » and the first name of an account, the shared calculator with the keys of the others
// and the refused keys, a dropped connection and its reconnection, and the pages of the errors.
// `session.spec.ts` runs the real Durable Object.

/** The participants of the session that the page enters. */
const PARTICIPANTS = [SESSION_HOST, SESSION_GUEST];

/** The key of the keypad with an identifier. */
const getKey = ({ page, keyId }: { page: Page; keyId: string }) =>
  page.locator(`[data-key-id="${keyId}"]`);

/** The calculator of the page. */
const getCalculator = (page: Page) => page.getByRole('region', { name: CALCULATOR_NAME });

/**
 * The result of the screen, which a shared session keeps out of the live regions: its own region
 * announces only the results and the errors (R16).
 */
const getResult = (page: Page) => getCalculator(page).locator(RESULT_SELECTOR);

/** Opens the invitation link, enters as Karim and waits for the shared calculator. */
const enterAsKarim = async (page: Page) => {
  await page.goto(SESSION_ADDRESS);
  await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
  await page.getByRole('button', { name: 'Rejoindre la session' }).click();
  await expect(getCalculator(page)).toBeVisible();
};

/**
 * Token of the time without a move after which the cursor of another shows as away, « Sarah ·
 * inactif » (design system README, « Collaboration en direct »).
 */
const CURSOR_AWAY_TOKEN = '--dur-away';

/** `dur-away` of the design system: 5 s. */
const CURSOR_AWAY_DELAY_MS = 5_000;

/** Time the clock stops ahead, so that a key lit by another participant stays lit. */
const KEY_LIGHT_PAUSE_MS = 2_000;

/** The color of Sarah, `peer-1`, as `getComputedStyle` writes it. */
const SARAH_COLOR = 'rgb(181, 140, 255)';

/** A first name of 30 characters, the most that a session accepts (`MAX_NAME_LENGTH` of the app). */
const LONGEST_NAME = 'Maximilienne-Alexandrine Dupon';

/** A guest whose first name is as long as a session accepts, in the third color of the guests. */
const LONG_NAMED_GUEST = {
  id: 'guest-maximilienne',
  name: LONGEST_NAME,
  color: 'peer-3',
  isHost: false,
  isConnected: true
};

/**
 * Widest label of a cursor, `2 × space-16`, padding included: past it, the first name alone is cut
 * with « … » (Presence guideline, decisions of #231, #304, #352 and #353).
 */
const CURSOR_FLAG_MAX_WIDTH_PX = 128;

/**
 * Room that the label needs on the right of its cursor, `space-4` and its widest size: with less
 * before the right edge of the window, it goes on the left of the arrow (decision of #440).
 */
const CURSOR_FLAG_ROOM_PX = 144;

/** Where the decision of #440 puts a cursor on the key « = » of a window of 320px. */
const EQUALS_CURSOR_LEFT_PX = 274;

/** The label of the cursor of a participant. */
const getCursorFlag = ({ page, participantColor }: { page: Page; participantColor: string }) =>
  page.locator(`.e-cursor.is-${participantColor} .e-cursor__flag`);

/** Whether the text of an element is wider than its box, so that part of it is hidden. */
const isTextCut = (flag: Locator) =>
  flag.evaluate(element => element.scrollWidth > element.clientWidth);

/**
 * Width that the first character of an element takes on the page, 0 when the browser drops it,
 * as it drops a space that opens a line.
 */
const getFirstCharacterWidth = (locator: Locator) =>
  locator.evaluate(element => {
    const text = element.firstChild;

    if (!text) {
      return 0;
    }

    const range = document.createRange();

    range.setStart(text, 0);
    range.setEnd(text, 1);

    return range.getBoundingClientRect().width;
  });

/** The last message of a type that the page sent. */
const lastRequestOf = ({ session, type }: { session: FakeSession; type: string }) =>
  session.requests.filter(request => request.type === type).at(-1);

/** The name of the panel of the session, beside the calculator on a large screen. */
const SESSION_PANEL_NAME = 'Historique de la session';

/** The body of the calculator, as wide as `calc-width`. */
const BODY_SELECTOR = '.e-calc';

/** The banner of a lost connection, inside the box that places it under the header. */
const BANNER_SELECTOR = '.session-banner > .e-banner';

/** Distance in pixels by which an edge of the banner may miss the edge it follows. */
const LAYOUT_TOLERANCE = 0.5;

/**
 * Windows where the panel of the session shows beside the calculator: the laptop of the visual
 * tests, which deviation CALC-293 names, and the narrowest window wider than `bp-wide` (960px).
 */
const PANEL_VIEWPORTS = [LAPTOP_VIEWPORT, { width: 961, height: 800 }];

/** A phone, where the panel of the session never shows. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** The right edge of a box. */
const getRight = (box: Box) => box.x + box.width;

/** The horizontal center of a box. */
const getCenter = (box: Box) => box.x + box.width / 2;

/** Enters the session as Karim, drops its connection and waits for the banner to stay put. */
const enterAndDropConnection = async (page: Page) => {
  const session = await routeSession({ page, answer: answerAsRunningSession });

  await enterAsKarim(page);
  await session.drop();
  await expect(page.getByRole('alert')).toBeVisible();
  await waitForStableLayout(page);
};

/**
 * Measures the banner of a lost connection: its box, the box of its text, the box of « Réessayer »
 * and the height of a line of its text.
 */
const measureBanner = async (page: Page) => {
  const banner = page.locator(BANNER_SELECTOR);
  const text = banner.locator('.session-banner__text');

  return {
    banner: await getBox(banner),
    text: await getBox(text),
    retry: await getBox(banner.getByRole('button', { name: 'Réessayer' })),
    lineHeight: await text.evaluate(element => parseFloat(getComputedStyle(element).lineHeight))
  };
};

test.describe('the page of a shared session', () => {
  test('loads the code of the sessions at an invitation link only', async ({ page }) => {
    const chunks: string[] = [];

    page.on('request', request => {
      if (SESSION_CHUNK_PATTERN.test(new URL(request.url()).pathname)) {
        chunks.push(request.url());
      }
    });
    await routeSession({ page, answer: answerAsRunningSession });
    await page.goto('/');
    await expect(getCalculator(page)).toBeVisible();

    expect(chunks, 'the chunk of the sessions on the calculator').toEqual([]);

    await page.goto(SESSION_ADDRESS);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    expect(chunks).toHaveLength(1);
  });

  test('looks at the session, then enters it with the first name given on « Rejoindre »', async ({
    page
  }) => {
    const session = await routeSession({
      page,
      answer: request =>
        request.type === 'peek' ? [{ type: 'preview', participants: PARTICIPANTS }] : []
    });

    await page.goto(SESSION_ADDRESS);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Adam vous invite à calculer ensemble'
    );
    await expect(
      page.getByText(
        'Adam et Sarah sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.'
      )
    ).toBeVisible();
    expect(session.requests).toEqual([{ type: 'peek' }]);

    await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
    await page.getByRole('button', { name: 'Rejoindre la session' }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      "Connexion à la session d'Adam…"
    );
    expect(lastRequestOf({ session, type: 'hello' })).toMatchObject({
      intent: 'join',
      name: 'Karim'
    });

    session.send({ ...SESSION_WELCOME, calculator: buildSessionCalculator('42') });

    await expect(getResult(page)).toContainText('42');
    expect(new URL(page.url()).pathname).toBe(SESSION_ADDRESS);
  });

  test('sends the keys pressed here, and lights the keys of the others in their color', async ({
    page
  }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    await getKey({ page, keyId: 'digit-7' }).click();

    await expect
      .poll(() => lastRequestOf({ session, type: 'key' }))
      .toEqual({
        type: 'key',
        key: 'digit-7'
      });
    await expect(getResult(page)).toContainText('7');

    const sarahsKey = getKey({ page, keyId: 'digit-4' });

    session.send({
      type: 'state',
      calculator: buildSessionCalculator('74'),
      key: 'digit-4',
      by: SESSION_GUEST.id
    });
    session.send({
      type: 'state',
      calculator: buildSessionCalculator('74'),
      key: 'digit-7',
      by: SESSION_SELF.id
    });

    await expect(sarahsKey).toHaveClass(/is-peer/);
    expect(await sarahsKey.evaluate(key => key.style.getPropertyValue('--peer'))).toBe(
      'var(--peer-1)'
    );
    await expect(getResult(page)).toContainText('74');
  });

  test('announces the results only, not the numbers typed', async ({ page }) => {
    await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);

    for (const keyId of ['digit-6', 'operator-*', 'digit-7']) {
      await getKey({ page, keyId }).click();
    }

    await expect(getResult(page)).toContainText('7');
    await expect(page.getByRole('status').filter({ hasText: '7' })).toHaveCount(0);

    await getKey({ page, keyId: 'equals' }).click();

    await expect(page.getByRole('status').filter({ hasText: '42' })).toHaveCount(1);
  });

  test('says when the session refuses a key', async ({ page }) => {
    await routeSession({
      page,
      answer: request =>
        request.type === 'key'
          ? [{ type: 'refused', key: request.key }]
          : answerAsRunningSession(request)
    });

    await enterAsKarim(page);
    await getKey({ page, keyId: 'digit-5' }).click();

    await expect(page.getByText('Touche non prise en compte')).toBeVisible();
  });

  test('draws the cursor of another, grey once still, gone once it leaves', async ({ page }) => {
    await page.clock.install();
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    session.send({
      type: 'cursor',
      participantId: SESSION_GUEST.id,
      position: { x: 0.5, y: 0.25 }
    });

    const cursor = page.locator('.e-cursor');

    await expect(cursor).toHaveText('Sarah');
    await expect(page.locator('.remote-cursors')).toHaveAttribute('aria-hidden', 'true');

    const body = await getCalculator(page).boundingBox();
    const tip = await cursor.boundingBox();

    expect(body).not.toBeNull();
    expect(tip).not.toBeNull();
    // The cursor smooths its move over dur-cursor: it starts where the first point puts it.
    expect(Math.abs((tip?.x ?? 0) - ((body?.x ?? 0) + (body?.width ?? 0) * 0.5))).toBeLessThan(1);
    expect(Math.abs((tip?.y ?? 0) - ((body?.y ?? 0) + (body?.height ?? 0) * 0.25))).toBeLessThan(1);

    // The cursor greys after dur-away without a move, as the tokens of the page give it.
    const awayDelayMs = await readTokenTime({ page, token: CURSOR_AWAY_TOKEN });

    expect(awayDelayMs).toBe(CURSOR_AWAY_DELAY_MS);

    await page.clock.runFor(awayDelayMs);

    await expect(cursor).toHaveText('Sarah · inactif');
    await expect(cursor).toHaveClass(/is-away/);

    session.send({ type: 'cursor', participantId: SESSION_GUEST.id, position: null });

    await expect(cursor).toHaveCount(0);
  });

  test('cuts a first name of 30 characters with « … » at 128px in the label of its cursor, before « · inactif »', async ({
    page
  }) => {
    await page.clock.install();
    const session = await routeSession({
      page,
      answer: request =>
        request.type === 'hello'
          ? [
              {
                ...SESSION_WELCOME,
                participants: [SESSION_HOST, SESSION_GUEST, LONG_NAMED_GUEST, SESSION_SELF]
              }
            ]
          : answerAsRunningSession(request)
    });

    await enterAsKarim(page);
    session.send({
      type: 'cursor',
      participantId: SESSION_GUEST.id,
      position: { x: 0.25, y: 0.25 }
    });
    session.send({
      type: 'cursor',
      participantId: LONG_NAMED_GUEST.id,
      position: { x: 0.25, y: 0.75 }
    });

    const shortFlag = getCursorFlag({ page, participantColor: SESSION_GUEST.color });
    const longFlag = getCursorFlag({ page, participantColor: LONG_NAMED_GUEST.color });
    const longName = longFlag.locator('.e-cursor__name');

    // The whole first name stays in the label, which only hides what does not fit.
    await expect(longFlag).toHaveText(LONGEST_NAME);
    await expect(longName).toHaveCSS('text-overflow', 'ellipsis');
    expect((await getBox(longFlag)).width).toBe(CURSOR_FLAG_MAX_WIDTH_PX);
    expect(await isTextCut(longName)).toBe(true);

    // A short first name keeps its own width, whole.
    await expect(shortFlag).toHaveText(SESSION_GUEST.name);
    expect((await getBox(shortFlag)).width).toBeLessThan(CURSOR_FLAG_MAX_WIDTH_PX);
    expect(await isTextCut(shortFlag.locator('.e-cursor__name'))).toBe(false);

    // Once still, the label of the long name keeps the same width: its first name is cut shorter,
    // and « · inactif » shows whole after it, space included (decision of #353).
    await page.clock.runFor(await readTokenTime({ page, token: CURSOR_AWAY_TOKEN }));

    const longAway = longFlag.locator('.e-cursor__away');

    await expect(longFlag).toHaveText(`${LONGEST_NAME} · inactif`);
    expect((await getBox(longFlag)).width).toBe(CURSOR_FLAG_MAX_WIDTH_PX);
    expect(await isTextCut(longName)).toBe(true);
    expect(await isTextCut(longAway)).toBe(false);
    expect(await getFirstCharacterWidth(longAway)).toBeGreaterThan(0);

    // The mention ends inside the label, which hides nothing of it.
    const flagBox = await getBox(longFlag);
    const awayBox = await getBox(longAway);

    expect(awayBox.x + awayBox.width).toBeLessThanOrEqual(flagBox.x + flagBox.width);

    // The short first name, still too, shows whole with its mention.
    await expect(shortFlag).toHaveText(`${SESSION_GUEST.name} · inactif`);
    expect(await isTextCut(shortFlag.locator('.e-cursor__name'))).toBe(false);
  });

  test.describe('in a window of 320px with a mouse', () => {
    test.use({ viewport: NARROW_VIEWPORTS[0] });

    test('keeps the label of a cursor in the window, on the left of the arrow near its right edge', async ({
      page
    }) => {
      await page.clock.install();
      const session = await routeSession({
        page,
        answer: request =>
          request.type === 'hello'
            ? [
                {
                  ...SESSION_WELCOME,
                  participants: [SESSION_HOST, SESSION_GUEST, LONG_NAMED_GUEST, SESSION_SELF]
                }
              ]
            : answerAsRunningSession(request)
      });

      await enterAsKarim(page);

      const windowWidth = NARROW_VIEWPORTS[0].width;
      const body = await getBox(page.locator(BODY_SELECTOR));
      const longFlag = getCursorFlag({ page, participantColor: LONG_NAMED_GUEST.color });
      const longCursor = page.locator(`.e-cursor.is-${LONG_NAMED_GUEST.color}`);

      /** Sends the cursor to a place of the window, in pixels from its left. */
      const moveTo = async (left: number) => {
        session.send({
          type: 'cursor',
          participantId: LONG_NAMED_GUEST.id,
          position: { x: (left - body.x) / body.width, y: 0.5 }
        });
        await expect.poll(async () => Math.round((await getBox(longCursor)).x)).toBe(left);
      };

      // One pixel less than the place and the widest size of the label is left: it changes side.
      await moveTo(windowWidth - CURSOR_FLAG_ROOM_PX);
      await expect(longCursor).not.toHaveClass(/is-flag-left/);
      expect((await getBox(longFlag)).x).toBeCloseTo(windowWidth - CURSOR_FLAG_MAX_WIDTH_PX, 0);

      await moveTo(windowWidth - CURSOR_FLAG_ROOM_PX + 1);
      await expect(longCursor).toHaveClass(/is-flag-left/);

      // On the key « = », as the decision of #440 measures it, « · inactif » included.
      await moveTo(EQUALS_CURSOR_LEFT_PX);
      await page.clock.runFor(await readTokenTime({ page, token: CURSOR_AWAY_TOKEN }));
      await expect(longFlag).toHaveText(`${LONGEST_NAME} · inactif`);

      const flagBox = await getBox(longFlag);

      expect(flagBox.x).toBeCloseTo(EQUALS_CURSOR_LEFT_PX - CURSOR_FLAG_MAX_WIDTH_PX, 0);
      expect(flagBox.width).toBe(CURSOR_FLAG_MAX_WIDTH_PX);
      expect(await isTextCut(longFlag.locator('.e-cursor__away'))).toBe(false);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        'the width of the page'
      ).toBe(windowWidth);

      // Back to the left, the label takes its usual place again.
      await moveTo(100);
      await expect(longCursor).not.toHaveClass(/is-flag-left/);
    });

    test('keeps the label of a cursor in the window at each frame of its glide', async ({
      page
    }) => {
      const session = await routeSession({
        page,
        answer: request =>
          request.type === 'hello'
            ? [
                {
                  ...SESSION_WELCOME,
                  participants: [SESSION_HOST, SESSION_GUEST, LONG_NAMED_GUEST, SESSION_SELF]
                }
              ]
            : answerAsRunningSession(request)
      });

      await enterAsKarim(page);

      const windowWidth = NARROW_VIEWPORTS[0].width;
      const longCursor = page.locator(`.e-cursor.is-${LONG_NAMED_GUEST.color}`);
      const readFlagEdges = await recordFlagEdges(page);

      // From one edge of the calculator to the other, there and back.
      for (const x of [0.05, 0.95, 0.05, 0.95, 0.05]) {
        session.send({
          type: 'cursor',
          participantId: LONG_NAMED_GUEST.id,
          position: { x, y: 0.5 }
        });
        await expect(longCursor).toHaveAttribute('style', new RegExp(`left: ${x * 100}%`));
        await waitForStableLayout(page);
      }

      const { sideCount, left, right, pageWidth } = await readFlagEdges();

      expect(sideCount, 'the sides that the label took').toBe(2);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(windowWidth);
      expect(pageWidth, 'the widest that the page got').toBe(windowWidth);
    });
  });

  test('sends the cursor of the mouse over the calculator, and its departure', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);

    const body = await getCalculator(page).boundingBox();

    expect(body).not.toBeNull();

    const { x = 0, y = 0, width = 0, height = 0 } = body ?? {};

    await page.mouse.move(x + width / 2, y + height / 2);

    await expect
      .poll(() => lastRequestOf({ session, type: 'cursor' }))
      .toEqual({
        type: 'cursor',
        position: { x: expect.closeTo(0.5, 2), y: expect.closeTo(0.5, 2) }
      });

    await page.mouse.move(x + width + 40, y + height / 2);

    await expect
      .poll(() => lastRequestOf({ session, type: 'cursor' }))
      .toEqual({ type: 'cursor', position: null });
  });

  test('names who pressed the last key in the corner of the screen', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    session.send({
      type: 'state',
      calculator: buildSessionCalculator('4'),
      key: 'digit-4',
      by: SESSION_GUEST.id
    });

    const author = page.locator('.e-screen .key-author');

    await expect(author).toHaveText('SSarah');
    await expect(author).toHaveAttribute('aria-hidden', 'true');

    await getKey({ page, keyId: 'digit-2' }).click();
    session.send({
      type: 'state',
      calculator: buildSessionCalculator('42'),
      key: 'digit-2',
      by: SESSION_SELF.id
    });

    await expect(author).toHaveText('KVous');
  });

  test.describe('on a phone, whose finger draws no cursor', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('puts the initial of another on the key they press, and draws no cursor', async ({
      page
    }) => {
      const session = await routeSession({ page, answer: answerAsRunningSession });

      await enterAsKarim(page);
      session.send({
        type: 'cursor',
        participantId: SESSION_GUEST.id,
        position: { x: 0.5, y: 0.5 }
      });
      session.send({
        type: 'state',
        calculator: buildSessionCalculator('8'),
        key: 'digit-8',
        by: SESSION_GUEST.id
      });

      const key = getKey({ page, keyId: 'digit-8' });
      const initial = key.locator('.e-key__peer-initial');

      await expect(initial).toHaveText('S');
      await expect(initial).toHaveClass(/is-peer-1/);
      await expect(key).toHaveAccessibleName('8');
      await expect(page.locator('.remote-cursors')).toBeHidden();
      await expect(initial).toHaveCount(0);
    });
  });

  test('lists the results of the session since the arrival in its own panel', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    // A calculation made alone before, which the panel of the session leaves out.
    await page.goto('/');

    for (const keyId of ['digit-2', 'operator-+', 'digit-2', 'equals']) {
      await getKey({ page, keyId }).click();
    }

    await enterAsKarim(page);

    const panel = page.getByRole('complementary', { name: 'Historique de la session' });

    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Historique de la session');
    await expect(panel.locator('.e-pill')).toHaveCount(0);
    await expect(panel).toContainText("Aucun calcul pour l'instant");
    await expect(panel).toContainText('Adam choisit qui peut calculer.');

    session.send(
      buildSessionResult({
        operands: ['12', '3'],
        operator: '+',
        result: '15',
        by: SESSION_GUEST.id
      })
    );

    const rows = panel.getByRole('listitem');

    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('= 15');
    await expect(rows.locator('.e-avatar')).toHaveText('S');
  });

  test.describe('on a large screen, where the panel of the session shows', () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test('outlines the cursor, the author, the initial and the panel in forced colors', async ({
      page
    }) => {
      const session = await routeSession({ page, answer: answerAsRunningSession });

      await page.clock.install();
      await page.emulateMedia({ forcedColors: 'active' });
      await enterAsKarim(page);
      session.send(
        buildSessionResult({
          operands: ['35', '4'],
          operator: '*',
          result: '140',
          by: SESSION_GUEST.id
        })
      );
      // The clock stops while the key of Sarah is lit.
      await page.clock.pauseAt(Date.now() + KEY_LIGHT_PAUSE_MS);
      session.send({
        type: 'state',
        calculator: buildSessionCalculator('8'),
        key: 'digit-8',
        by: SESSION_GUEST.id
      });

      const key = getKey({ page, keyId: 'digit-8' });
      const author = page.locator('.key-author');
      const textColor = await page.locator('body').evaluate(body => getComputedStyle(body).color);

      await expect(key.locator('.e-avatar')).toHaveCSS('outline-style', 'solid');
      await expect(key).toHaveCSS('outline-style', 'dashed');
      await expect(author).toHaveText('SSarah');
      await expect(author).toHaveCSS('color', textColor);
      await expect(author.locator('.e-avatar')).toHaveCSS('outline-style', 'solid');
      const panel = page.getByRole('complementary', { name: 'Historique de la session' });

      await expect(panel).toHaveCSS('outline-style', 'solid');

      session.send({
        type: 'cursor',
        participantId: SESSION_GUEST.id,
        position: { x: 0.5, y: 0.5 }
      });

      await expect(page.locator('.e-cursor__flag')).toHaveCSS('outline-style', 'solid');
      await expect(page.locator('.e-cursor path')).not.toHaveCSS('fill', SARAH_COLOR);
    });
  });

  for (const viewport of NARROW_VIEWPORTS) {
    test.describe(`at 200 % zoom, ${viewport.width}x${viewport.height} in CSS pixels`, () => {
      test.use({ viewport });

      test('keeps the author of the last key apart from the numbers of the screen', async ({
        page
      }) => {
        const session = await routeSession({ page, answer: answerAsRunningSession });

        await enterAsKarim(page);
        session.send({
          type: 'state',
          calculator: buildSessionCalculator('123456789'),
          key: 'digit-9',
          by: SESSION_GUEST.id
        });

        const author = page.locator('.key-author');

        await expect(author).toHaveText('SSarah');

        const authorBox = await author.boundingBox();
        const screenBox = await page.locator('.e-screen').boundingBox();
        const resultBox = await page.locator('.e-screen__result-line').boundingBox();
        const authorBottom = (authorBox?.y ?? 0) + (authorBox?.height ?? 0);

        expect(authorBottom, 'the bottom of the author').toBeLessThanOrEqual(resultBox?.y ?? 0);
        expect(
          (authorBox?.x ?? 0) + (authorBox?.width ?? 0),
          'the right of the author'
        ).toBeLessThanOrEqual((screenBox?.x ?? 0) + (screenBox?.width ?? 0));
      });
    });
  }

  test('goes on alone when the connection drops, then takes the session back', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    await session.drop();

    await expect(page.getByRole('banner').getByText('Hors ligne')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveText(
      'Connexion perdue. Vos calculs continuent sur cet appareil.'
    );

    await page.getByRole('button', { name: 'Réessayer' }).click();

    await expect(page.getByText('Reconnecté · écran de la session repris')).toBeVisible();
    await expect(page.getByRole('banner').getByText('Hors ligne')).toBeHidden();
    await expect(page.getByRole('alert')).toBeHidden();
    expect(session.connectionCount()).toBe(2);
    expect(lastRequestOf({ session, type: 'hello' })).toMatchObject({ intent: 'resume' });
  });

  for (const viewport of PANEL_VIEWPORTS) {
    test.describe(`at ${viewport.width}x${viewport.height}, where the panel of the session shows`, () => {
      test.use({ viewport });

      test('spreads the banner of a lost connection over the calculator and the panel', async ({
        page
      }) => {
        await enterAndDropConnection(page);

        const { banner, text, retry, lineHeight } = await measureBanner(page);
        const body = await getBox(page.locator(BODY_SELECTOR));
        const panel = await getBox(page.getByRole('complementary', { name: SESSION_PANEL_NAME }));

        expect(Math.abs(banner.x - body.x), 'the left of the banner').toBeLessThanOrEqual(
          LAYOUT_TOLERANCE
        );
        expect(
          Math.abs(getRight(banner) - getRight(panel)),
          'the right of the banner'
        ).toBeLessThanOrEqual(LAYOUT_TOLERANCE);
        expect(text.height, 'the height of the text, one line').toBeLessThanOrEqual(lineHeight);
        expect(getRight(text), 'the right of the text').toBeLessThanOrEqual(retry.x);
      });

      test('centers the banner on the calculator once the panel closes', async ({ page }) => {
        await enterAndDropConnection(page);
        await page.getByRole('button', { name: 'Historique', exact: true }).click();
        await expect(page.getByRole('complementary', { name: SESSION_PANEL_NAME })).toBeHidden();
        await waitForStableLayout(page);

        const { banner, text, retry } = await measureBanner(page);
        const body = await getBox(page.locator(BODY_SELECTOR));

        expect(
          Math.abs(getCenter(banner) - getCenter(body)),
          'the center of the banner'
        ).toBeLessThanOrEqual(LAYOUT_TOLERANCE);
        expect(getRight(text), 'the right of the text').toBeLessThanOrEqual(retry.x);
      });
    });
  }

  test.describe('on a phone, where the panel of the session never shows', () => {
    test.use({ viewport: PHONE_VIEWPORT });

    test('keeps the banner of a lost connection inside the window', async ({ page }) => {
      await enterAndDropConnection(page);

      const { banner, text, retry } = await measureBanner(page);

      expect(banner.x, 'the left of the banner').toBeGreaterThanOrEqual(0);
      expect(getRight(banner), 'the right of the banner').toBeLessThanOrEqual(PHONE_VIEWPORT.width);
      expect(getRight(text), 'the right of the text').toBeLessThanOrEqual(retry.x);
    });
  });

  test.describe('on a phone in landscape, the header in the left column', () => {
    test.use({ viewport: LANDSCAPE_VIEWPORT });

    test('keeps the banner of a lost connection in the column of the header, off the keys', async ({
      page
    }) => {
      await enterAndDropConnection(page);

      const { banner } = await measureBanner(page);
      const header = await getBox(page.getByRole('banner'));

      expect(Math.abs(banner.x - header.x), 'the left of the banner').toBeLessThanOrEqual(
        LAYOUT_TOLERANCE
      );
      expect(
        Math.abs(getRight(banner) - getRight(header)),
        'the right of the banner'
      ).toBeLessThanOrEqual(LAYOUT_TOLERANCE);
    });
  });

  test('says when the connection is slow, and lets the calculator work alone meanwhile', async ({
    page
  }) => {
    await routeSession({ page });
    await page.goto(SESSION_ADDRESS);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Connexion à la session…');
    await expect(
      page.getByText("Ça prend plus de temps que d'habitude. Votre connexion semble lente.")
    ).toBeVisible();

    await page.getByRole('link', { name: 'Calculer seul en attendant' }).click();

    await expect(getCalculator(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('cancels the connection for the calculator alone', async ({ page }) => {
    await routeSession({ page });
    await page.goto(SESSION_ADDRESS);
    await page.getByRole('button', { name: 'Annuler' }).click();

    await expect(getCalculator(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('shows a session that has ended, and opens the history from it', async ({ page }) => {
    await routeSession({
      page,
      answer: () => [{ type: 'closed', reason: 'ended', hostName: 'Adam' }]
    });
    await page.goto(SESSION_ADDRESS);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cette session est terminée');

    await page.getByRole('link', { name: 'Voir mon historique' }).click();

    await expect(getCalculator(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('says when the sessions are unavailable, and tries again', async ({ page }) => {
    const session = await routeSession({
      page,
      answer: () => [{ type: 'closed', reason: 'unavailable', retryAt: Date.UTC(2026, 11, 9) }]
    });

    await page.goto(SESSION_ADDRESS);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Les sessions sont indisponibles pour le moment'
    );
    await expect(page.getByText(/Elles reviennent à \d\d:\d\d\./)).toBeVisible();

    await page.getByRole('button', { name: 'Réessayer' }).click();

    await expect.poll(() => session.connectionCount()).toBe(2);
  });

  test('says that a link with an invalid identifier leads to no session, without a connection', async ({
    page
  }) => {
    const session = await routeSession({ page });

    await page.goto('/s/abc');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cette session n’existe plus');
    expect(session.connectionCount()).toBe(0);
  });
});

test.describe('« Rejoindre » and the accounts', () => {
  test("opens the sign-in from « Me connecter d'abord », to come back to the invitation", async ({
    page,
    baseURL
  }) => {
    const servicePage = new URL(SERVICE_PAGE_PATH, baseURL).href;
    let signInBody: unknown = null;

    await routeSession({ page, answer: answerAsRunningSession });
    await page.route(`**${AUTH_PATHS.signIn}`, async route => {
      signInBody = route.request().postDataJSON();
      await route.fulfill({ json: { url: servicePage, redirect: false } });
    });
    await page.route(`**${SERVICE_PAGE_PATH}`, route =>
      route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>GitHub</title>' })
    );
    await page.goto(SESSION_ADDRESS);
    await page.getByRole('button', { name: "Me connecter d'abord" }).click();

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Continuer avec GitHub' }).click();

    await expect(page).toHaveURL(servicePage);
    expect(signInBody).toMatchObject({
      provider: 'github',
      callbackURL: SESSION_ADDRESS,
      errorCallbackURL: `${SESSION_ADDRESS}?connexion=github`
    });
  });

  test('proposes the first name of the account once signed in, which the person may change', async ({
    page
  }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await signInAsMockupUser(page);
    await page.goto(SESSION_ADDRESS);

    const field = page.getByRole('textbox', { name: 'Votre prénom' });

    await expect(field).toHaveValue(MOCKUP_SESSION.user.displayName);
    await expect(page.getByRole('button', { name: "Me connecter d'abord" })).toHaveCount(0);

    await field.fill('Adam I.');
    await page.getByRole('button', { name: 'Rejoindre la session' }).click();

    await expect
      .poll(() => lastRequestOf({ session, type: 'hello' }))
      .toMatchObject({
        intent: 'join',
        name: 'Adam I.'
      });
  });

  test('shows the banner of a sign-in refused back on the invitation, over « Rejoindre »', async ({
    page
  }) => {
    await routeSession({ page, answer: answerAsRunningSession });
    await page.goto(`${SESSION_ADDRESS}?connexion=github&error=access_denied`);

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog.getByRole('alert')).toHaveText(
      "La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
    await expect(page).toHaveURL(new RegExp(`${SESSION_ADDRESS}$`));

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: "Me connecter d'abord" })).toBeVisible();
  });
});
