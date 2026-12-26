import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  AUTH_PATHS,
  BP_SESSION_HEADER,
  BP_SHORT,
  CALCULATOR_NAME,
  HIT_MIN,
  KEY_SELECTOR,
  LANDSCAPE_VIEWPORT,
  DESKTOP_VIEWPORT,
  EMPTY_SESSION_CALCULATOR,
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
  SIGN_IN_NAME,
  SMALLEST_LANDSCAPE_VIEWPORT
} from './constants';
import {
  answerAsRunningSession,
  answerAsWatchedSession,
  buildSessionCalculator,
  buildSessionResult,
  getBox,
  overlap,
  readTokenTime,
  recordFlagEdges,
  routeSession,
  signInAsMockupUser,
  waitForStableLayout,
  type Box,
  type FakeSession
} from './utils';

// This spec opens the screens of a shared session at an invitation link, with a fake session that
// the test drives: Connecting, slow or cancelled, « Rejoindre », with « Me connecter d'abord » and
// the first name of an account, the shared calculator with the keys of the others and the refused
// keys, a dropped connection and its reconnection, and the pages of the errors. `session.spec.ts`
// runs the real Durable Object.

/** The participants of the session that the page enters. */
const PARTICIPANTS = [SESSION_HOST, SESSION_GUEST];

/** The key of the keypad with an identifier. */
const getKey = ({ page, keyId }: { page: Page; keyId: string }) =>
  page.locator(`[data-key-id="${keyId}"]`);

/** The calculator of the page. */
const getCalculator = (page: Page) => page.getByRole('region', { name: CALCULATOR_NAME });

/**
 * The result of the screen, which a shared session keeps out of the live regions: its own region
 * announces only the results and the errors.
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

/** The color of Adam, `ink`, that of a host, as `getComputedStyle` writes it. */
const ADAM_COLOR = 'rgb(238, 241, 255)';

/** The channels of `neon-magenta`, which the background and the glow of an armed operator hold. */
const MAGENTA_CHANNELS = '255, 90, 212';

/** Token of the time that a key pressed by another participant stays lit (#444). */
const KEY_LIGHT_TOKEN = '--dur-release';

/** Time between two presses of the same key, shorter than its light. */
const QUICK_PRESS_GAP_MS = 150;

/**
 * The screens where the keys of the others are checked (#444): a desktop, where a cursor names each
 * participant, and a phone, where their initial does, on the key.
 */
const KEY_LIGHT_SCREENS = [
  { name: 'a desktop', options: { viewport: { width: 1440, height: 900 } }, hasInitials: false },
  {
    name: 'a phone',
    options: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    hasInitials: true
  }
];

/** The calculator of the session after `48 +`, whose operator is armed. */
const ARMED_CALCULATOR = {
  ...EMPTY_SESSION_CALCULATOR,
  engine: { ...EMPTY_SESSION_CALCULATOR.engine, accumulator: 48, pendingOperator: '+' }
};

/** The keys of `48 + 3 =`, with the calculator of the session after each. */
const ADDITION_PRESSES = [
  { keyId: 'digit-4', calculator: buildSessionCalculator('4') },
  { keyId: 'digit-8', calculator: buildSessionCalculator('48') },
  { keyId: 'operator-+', calculator: ARMED_CALCULATOR },
  {
    keyId: 'digit-3',
    calculator: { ...ARMED_CALCULATOR, engine: { ...ARMED_CALCULATOR.engine, entry: '3' } }
  },
  {
    keyId: 'equals',
    calculator: {
      ...EMPTY_SESSION_CALCULATOR,
      engine: {
        ...EMPTY_SESSION_CALCULATOR.engine,
        entry: '51',
        result: 51,
        justEvaluated: true,
        lastOperation: { operator: '+', operand: 3, isOperandRounded: false }
      }
    }
  }
];

/**
 * The background and the glow of a key once its transitions are over, which run on the time of the
 * browser rather than on the clock of the test.
 */
const readKeyLook = (key: Locator) =>
  key.evaluate(element => {
    for (const animation of element.getAnimations()) {
      animation.finish();
    }

    const { backgroundColor, boxShadow } = getComputedStyle(element);

    return { backgroundColor, boxShadow };
  });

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

/**
 * Windows whose banner of a lost connection is narrower than the calculator (CALC-450): the sizes
 * of the decision, small phones in landscape and upright, then the low windows that take the layout
 * of the phone upright (#454).
 */
const ONE_ROW_BANNER_VIEWPORTS = [
  SMALLEST_LANDSCAPE_VIEWPORT,
  { width: 640, height: 360 },
  { width: 667, height: 375 },
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 320, height: 256 },
  { width: 320, height: 480 },
  { width: 360, height: 480 }
];

/** Height of the banner in one row, in pixels: `hit-min` of the tokens. */
const ONE_ROW_BANNER_HEIGHT = 44;

/**
 * Landscape windows on each side of the widths where the banner changes: `calc-width` (424px) for
 * its one row, and 272px for the icon on its left (CALC-450).
 */
const BANNER_EDGES = [
  { width: 639, isOneRow: true, hasIcon: false },
  { width: 640, isOneRow: true, hasIcon: true },
  { width: 871, isOneRow: true, hasIcon: true },
  { width: 872, isOneRow: false, hasIcon: true }
];

/** The right edge of a box. */
const getRight = (box: Box) => box.x + box.width;

/** The bottom edge of a box. */
const getBottom = (box: Box) => box.y + box.height;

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

/** Everyone in a full session of four, this browser last, as the header shows them. */
const FOUR_PARTICIPANTS = [SESSION_HOST, SESSION_GUEST, LONG_NAMED_GUEST, SESSION_SELF];

/** How many people a session holds when its header shows participants. */
const PARTICIPANT_COUNTS = [2, 3, 4];

/** What the pill of the header says of the connection in the tests of its layout. */
const PILL_LABELS = ['En direct', 'Reconnexion…'];

/** `avatar-sm` of the tokens: the side of a participant in the header of two lines (#437). */
const SMALL_AVATAR_SIZE = 20;

/** `space-2` of the tokens: the gap between the parts of the header of two lines (#437). */
const HEADER_GAP = 8;

/**
 * Bottom of the last row of keys in a window of 568 × 320, in pixels: `space-2` above its edge
 * (decisions of #437 and #447).
 */
const LAST_ROW_BOTTOM = 312;

/**
 * Windows on each side of the sizes where the header of a session takes two lines (#437): wider
 * than `bp-short` (500px, #454), at most `bp-session-header` (664px, #509) wide and `bp-short` high.
 */
const TWO_LINE_HEADER_EDGES = [
  { viewport: { width: BP_SHORT, height: BP_SHORT }, hasSmallAvatars: false },
  { viewport: { width: BP_SHORT + 1, height: BP_SHORT }, hasSmallAvatars: true },
  { viewport: { width: BP_SESSION_HEADER, height: BP_SHORT }, hasSmallAvatars: true },
  { viewport: { width: BP_SESSION_HEADER + 1, height: BP_SHORT }, hasSmallAvatars: false },
  { viewport: { width: BP_SESSION_HEADER, height: BP_SHORT + 1 }, hasSmallAvatars: false }
];

/**
 * Widths of the windows in landscape where the header must keep its height from « Hors ligne » to
 * « Reconnexion… », on each side of `bp-compact` and of `bp-session-header` (#509).
 */
const STILL_HEADER_WIDTHS = [601, 640, 653, BP_SESSION_HEADER, BP_SESSION_HEADER + 1];

/** Height of those windows, the one of a common phone in landscape. */
const STILL_HEADER_WINDOW_HEIGHT = 360;

/** A landscape window whose header has no room for every tool beside four participants (#454). */
const THREE_LINE_HEADER_VIEWPORT = { width: 512, height: 384 };

/**
 * Landscape windows narrower than the smallest phone, and how far down their page scrolls, in
 * pixels, with four participants, whose header takes a third line. The links of the footer keep two
 * lines from the first width of the layout (#482), and two participants never make it scroll.
 */
const NARROW_LANDSCAPE_SESSIONS = [
  { viewport: { width: BP_SHORT + 1, height: 320 }, scrollOfFour: 42 },
  { viewport: { width: BP_SHORT + 1, height: 384 }, scrollOfFour: 0 },
  { viewport: THREE_LINE_HEADER_VIEWPORT, scrollOfFour: 0 },
  { viewport: { width: 517, height: 384 }, scrollOfFour: 0 },
  { viewport: { width: 540, height: 384 }, scrollOfFour: 0 }
];

/**
 * Low windows where the header of a session must stay clear of the keys (#454): a small phone
 * zoomed, whose page has one column, a landscape window narrower than the smallest phone, and that
 * phone.
 */
const LOW_SESSION_VIEWPORTS = [
  { width: 320, height: 256 },
  THREE_LINE_HEADER_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT
];

/** Parameters of {@link enterSessionOf}. */
interface EnterSessionOfParams {
  /** The page, before it opens the invitation link. */
  page: Page;
  /** How many people the session holds, this browser included. */
  participantCount: number;
  /** What the pill of the header ends on: any label but « En direct » drops the connection. */
  pillLabel?: string;
}

/**
 * Enters a session of a number of people as Karim. For « Reconnexion… », drops the connection and
 * presses « Réessayer » while the session no longer answers, so that the attempt lasts.
 */
const enterSessionOf = async ({
  page,
  participantCount,
  pillLabel = PILL_LABELS[0]
}: EnterSessionOfParams) => {
  const participants = [...FOUR_PARTICIPANTS.slice(0, participantCount - 1), SESSION_SELF];
  let isAnswering = true;
  const session = await routeSession({
    page,
    answer: request => {
      if (!isAnswering) {
        return [];
      }

      return request.type === 'hello'
        ? [{ ...SESSION_WELCOME, participants }]
        : answerAsRunningSession(request);
    }
  });

  await enterAsKarim(page);

  if (pillLabel !== PILL_LABELS[0]) {
    isAnswering = false;
    await session.drop();
    await page.getByRole('button', { name: 'Réessayer' }).click();
  }

  await expect(page.getByRole('banner').locator('.e-pill')).toHaveText(pillLabel);
  await waitForStableLayout(page);
};

/** The pill of a guest who may only watch, in the corner of the screen (#419). */
const getReadOnlyPill = (page: Page) => getCalculator(page).getByText('Lecture seule');

/** What a screen reader hears as the guest may only watch. */
const READ_ONLY_SENTENCE = 'Lecture seule. Les touches sont désactivées.';

/** What it hears once they may calculate. */
const CAN_CALCULATE_SENTENCE = 'Vous pouvez calculer. Les touches sont actives.';

/** The live region that says a sentence. */
const getStatus = ({ page, text }: { page: Page; text: string }) =>
  page.getByRole('status').filter({ hasText: text });

/** Tells the page what the host lets the guests do. */
const sendGuestRole = ({ session, guestRole }: { session: FakeSession; guestRole: string }) =>
  session.send({
    type: 'participants',
    participants: SESSION_WELCOME.participants,
    guestRole
  });

/** The keys of an expression wider than any screen of the calculator. */
const LONG_EXPRESSION_KEYS = '123456789*123456789*123456789+';

/** The windows where the pill, the author of the last key and the expression must stay apart. */
const READ_ONLY_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 320, height: 700 },
  PHONE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  DESKTOP_VIEWPORT
];

/** Gives the boxes of every element of a locator, in the order of the page. */
const getBoxes = async (locator: Locator) => Promise.all((await locator.all()).map(getBox));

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

  test('shows a guest who may only watch that the keys are inactive (#419)', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsWatchedSession });

    await enterAsKarim(page);

    const seven = getKey({ page, keyId: 'digit-7' });

    await expect(getReadOnlyPill(page)).toBeVisible();
    await expect(getStatus({ page, text: READ_ONLY_SENTENCE })).toHaveCount(1);
    await expect(page.locator(`${KEY_SELECTOR}[aria-disabled="true"]`)).toHaveCount(19);
    await expect(seven).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(seven).toHaveCSS('cursor', 'not-allowed');

    // Playwright waits for a key that is not disabled, `aria-disabled` included.
    await seven.click({ force: true });
    await page.keyboard.press('7');
    await seven.focus();
    await page.keyboard.press('Enter');

    await expect(seven).toBeFocused();
    await expect(getResult(page)).toHaveText('0');
    await expect(page.getByText('Touche non prise en compte')).toHaveCount(0);
    expect(lastRequestOf({ session, type: 'key' })).toBeUndefined();

    // What stays possible: the cursor, « Inviter » and the history, with its shortcut.
    await getCalculator(page).hover();
    await expect.poll(() => lastRequestOf({ session, type: 'cursor' })).toBeTruthy();
    await page.getByRole('button', { name: 'Inviter', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Calculer à plusieurs' })).toBeVisible();
    await page.keyboard.press('Escape');

    const panel = page.getByRole('complementary', { name: SESSION_PANEL_NAME });

    await expect(panel).toBeVisible();
    await page.keyboard.press('h');
    await expect(panel).toBeHidden();
    await page.getByRole('button', { name: 'Quitter la session' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(getKey({ page, keyId: 'digit-7' })).not.toHaveAttribute('aria-disabled');
  });

  test('follows the role that the host changes, and lights the keys of the others (#419)', async ({
    page
  }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    await expect(getReadOnlyPill(page)).toHaveCount(0);
    await expect(getStatus({ page, text: CAN_CALCULATE_SENTENCE })).toHaveCount(0);

    const plus = getKey({ page, keyId: 'operator-+' });

    await plus.focus();
    sendGuestRole({ session, guestRole: 'watch' });

    await expect(getReadOnlyPill(page)).toBeVisible();
    await expect(getStatus({ page, text: READ_ONLY_SENTENCE })).toHaveCount(1);
    await expect(plus).toHaveAttribute('aria-disabled', 'true');
    await expect(plus).toBeFocused();

    await page.clock.install();
    await page.clock.pauseAt(Date.now() + KEY_LIGHT_PAUSE_MS);
    session.send({
      type: 'state',
      calculator: buildSessionCalculator('8'),
      key: 'digit-8',
      by: SESSION_GUEST.id
    });

    const eight = getKey({ page, keyId: 'digit-8' });

    await expect(eight).toHaveClass(/is-peer/);
    await expect
      .poll(() => eight.evaluate(element => getComputedStyle(element).boxShadow))
      .toContain(SARAH_COLOR);
    await page.clock.resume();

    sendGuestRole({ session, guestRole: 'calculate' });

    await expect(getReadOnlyPill(page)).toHaveCount(0);
    await expect(getStatus({ page, text: CAN_CALCULATE_SENTENCE })).toHaveCount(1);
    await expect(plus).toBeFocused();
    await getKey({ page, keyId: 'digit-5' }).click();
    await expect
      .poll(() => lastRequestOf({ session, type: 'key' }))
      .toMatchObject({
        key: 'digit-5'
      });
  });

  test('shakes a key that left before the guest could only watch (#419)', async ({ page }) => {
    await routeSession({
      page,
      answer: request =>
        request.type === 'key'
          ? [
              {
                type: 'participants',
                participants: SESSION_WELCOME.participants,
                guestRole: 'watch'
              },
              { type: 'refused', key: request.key }
            ]
          : answerAsRunningSession(request)
    });

    await enterAsKarim(page);
    await getKey({ page, keyId: 'digit-5' }).click();

    await expect(page.getByText('Touche non prise en compte')).toBeVisible();
    await expect(getReadOnlyPill(page)).toBeVisible();
    await expect(getResult(page)).toHaveText('0');
  });

  for (const { guestRole, sentence } of [
    { guestRole: 'watch', sentence: READ_ONLY_SENTENCE },
    { guestRole: 'calculate', sentence: CAN_CALCULATE_SENTENCE }
  ]) {
    test(`gives the keys back while the connection is lost, then takes the role « ${guestRole} » (#419)`, async ({
      page
    }) => {
      let hasEntered = false;
      const session = await routeSession({
        page,
        answer: request => {
          if (request.type !== 'hello') {
            return answerAsWatchedSession(request);
          }

          const role = hasEntered ? guestRole : 'watch';

          hasEntered = true;

          return [{ ...SESSION_WELCOME, guestRole: role }];
        }
      });

      await enterAsKarim(page);
      await expect(getReadOnlyPill(page)).toBeVisible();
      await session.drop();

      await expect(getReadOnlyPill(page)).toHaveCount(0);
      await expect(getStatus({ page, text: READ_ONLY_SENTENCE })).toHaveCount(0);
      await getKey({ page, keyId: 'digit-7' }).click();
      await expect(getResult(page)).toHaveText('7');

      await page.getByRole('button', { name: 'Réessayer' }).click();

      await expect(getStatus({ page, text: sentence })).toHaveCount(1);
      await expect(getReadOnlyPill(page)).toHaveCount(guestRole === 'watch' ? 1 : 0);
      await expect(getResult(page)).toHaveText('0');
    });
  }

  for (const viewport of READ_ONLY_VIEWPORTS) {
    test.describe(`at ${viewport.width} × ${viewport.height}, for a guest who may only watch`, () => {
      test.use({ viewport });

      test('keeps the pill, the author and a long expression apart (#419)', async ({ page }) => {
        const session = await routeSession({ page, answer: answerAsRunningSession });

        await enterAsKarim(page);
        await page.keyboard.type(LONG_EXPRESSION_KEYS);
        session.send({
          type: 'state',
          calculator: buildSessionCalculator('0'),
          key: 'clear',
          by: SESSION_GUEST.id
        });
        sendGuestRole({ session, guestRole: 'watch' });
        await expect(getReadOnlyPill(page)).toBeVisible();
        await waitForStableLayout(page);

        const pill = await getBox(getReadOnlyPill(page));
        const avatar = await getBox(page.locator('.read-only-corner .e-avatar'));
        const expression = await getBox(page.locator('.e-screen__expr'));
        const connection = await getBox(page.getByRole('banner').locator('.e-pill'));
        const windowScroll = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );

        expect(overlap({ first: pill, second: avatar }), 'the pill and the avatar').toBe(false);
        expect(overlap({ first: pill, second: expression }), 'the pill and the expression').toBe(
          false
        );
        expect(
          overlap({ first: avatar, second: expression }),
          'the avatar and the expression'
        ).toBe(false);
        expect(overlap({ first: pill, second: connection }), 'the two pills').toBe(false);
        expect(windowScroll, 'the scroll on the side').toBeLessThanOrEqual(0);
      });
    });
  }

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

  for (const { name, options, hasInitials } of KEY_LIGHT_SCREENS) {
    test.describe(`with the keys of two others on ${name} (#444)`, () => {
      test.use(options);

      /** Enters the session, draws the cursors of the others, and stops the clock. */
      const startWithTheOthers = async (page: Page) => {
        const session = await routeSession({ page, answer: answerAsRunningSession });

        await enterAsKarim(page);

        for (const { id } of PARTICIPANTS) {
          session.send({ type: 'cursor', participantId: id, position: { x: 0.5, y: 0.1 } });
        }

        await expect(page.locator('.e-cursor')).toHaveCount(PARTICIPANTS.length);

        const lightMs = await readTokenTime({ page, token: KEY_LIGHT_TOKEN });

        expect(lightMs).toBeGreaterThan(QUICK_PRESS_GAP_MS);
        await page.clock.install();
        await page.clock.pauseAt(Date.now() + KEY_LIGHT_PAUSE_MS);

        return { session, lightMs };
      };

      /** Checks that a key has the color of a participant, and their initial on a phone only. */
      const expectLit = async ({
        key,
        participant,
        color
      }: {
        key: Locator;
        participant: typeof SESSION_GUEST;
        color: string;
      }) => {
        const initial = key.locator('.e-key__peer-initial');

        await expect(key).toHaveClass(/is-peer/);
        await expect.poll(async () => (await readKeyLook(key)).boxShadow).toContain(color);

        const look = await readKeyLook(key);

        expect(look.boxShadow).not.toContain(MAGENTA_CHANNELS);
        expect(look.backgroundColor).not.toContain(MAGENTA_CHANNELS);

        if (hasInitials) {
          await expect(initial).toHaveText(participant.name.charAt(0));
          await expect(initial).toBeVisible();
        } else {
          await expect(initial).toHaveCount(0);
        }
      };

      /** Checks that a key is out, whatever it looks like then. */
      const expectOut = async (key: Locator) => {
        await expect(key).not.toHaveClass(/is-peer/);
        await expect(key.locator('.e-key__peer-initial')).toHaveCount(0);
      };

      test('lights each key of 48 + 3 = for the whole time, the operator included', async ({
        page
      }) => {
        const { session, lightMs } = await startWithTheOthers(page);
        const plus = getKey({ page, keyId: 'operator-+' });

        for (const { keyId, calculator } of ADDITION_PRESSES) {
          await test.step(keyId, async () => {
            const key = getKey({ page, keyId });
            const lit = { key, participant: SESSION_GUEST, color: SARAH_COLOR };

            session.send({ type: 'state', calculator, key: keyId, by: SESSION_GUEST.id });
            await expectLit(lit);
            // The state of the calculator shows at once, without waiting for the light.
            await expect(plus).toHaveAttribute('aria-pressed', String(keyId === 'operator-+'));
            await page.clock.runFor(lightMs - 1);
            await expectLit(lit);
            await page.clock.runFor(1);
            await expectOut(key);
          });
        }

        await expect(getResult(page)).toContainText('51');
      });

      test('lights an armed operator again, without magenta, then shows it armed', async ({
        page
      }) => {
        const { session, lightMs } = await startWithTheOthers(page);
        const plus = getKey({ page, keyId: 'operator-+' });

        for (const press of ['the first +', 'the second +']) {
          await test.step(press, async () => {
            session.send({
              type: 'state',
              calculator: ARMED_CALCULATOR,
              key: 'operator-+',
              by: SESSION_GUEST.id
            });
            await expectLit({ key: plus, participant: SESSION_GUEST, color: SARAH_COLOR });
            await expect(plus).toHaveAttribute('aria-pressed', 'true');
            await page.clock.runFor(lightMs);
            await expectOut(plus);

            const look = await readKeyLook(plus);

            expect(look.boxShadow).toContain(MAGENTA_CHANNELS);
            expect(look.backgroundColor).toContain(MAGENTA_CHANNELS);
          });
        }
      });

      test('keeps the light of the clear key while C becomes AC', async ({ page }) => {
        const { session, lightMs } = await startWithTheOthers(page);
        const clearKey = getKey({ page, keyId: 'clear' });
        const four = getKey({ page, keyId: 'digit-4' });

        await expect(clearKey).toHaveAccessibleName('AC, tout effacer');
        session.send({
          type: 'state',
          calculator: buildSessionCalculator('4'),
          key: 'digit-4',
          by: SESSION_GUEST.id
        });
        await expectLit({ key: four, participant: SESSION_GUEST, color: SARAH_COLOR });
        await expect(clearKey).toHaveAccessibleName('C, effacer la saisie');

        session.send({
          type: 'state',
          calculator: EMPTY_SESSION_CALCULATOR,
          key: 'clear',
          by: SESSION_GUEST.id
        });

        const lit = { key: clearKey, participant: SESSION_GUEST, color: SARAH_COLOR };

        await expectLit(lit);
        await expect(clearKey).toHaveAccessibleName('AC, tout effacer');
        await page.clock.runFor(lightMs - 1);
        await expectLit(lit);
        await expectLit({ key: four, participant: SESSION_GUEST, color: SARAH_COLOR });
        await page.clock.runFor(1);
        await expectOut(clearKey);
        await expectOut(four);
      });

      test('gives a key to the last who pressed it, for the whole time', async ({ page }) => {
        const { session, lightMs } = await startWithTheOthers(page);
        const eight = getKey({ page, keyId: 'digit-8' });

        session.send({
          type: 'state',
          calculator: buildSessionCalculator('8'),
          key: 'digit-8',
          by: SESSION_GUEST.id
        });
        await expectLit({ key: eight, participant: SESSION_GUEST, color: SARAH_COLOR });
        await page.clock.runFor(QUICK_PRESS_GAP_MS);
        session.send({
          type: 'state',
          calculator: buildSessionCalculator('88'),
          key: 'digit-8',
          by: SESSION_HOST.id
        });

        const lit = { key: eight, participant: SESSION_HOST, color: ADAM_COLOR };

        await expectLit(lit);
        await page.clock.runFor(lightMs - 1);
        await expectLit(lit);
        await page.clock.runFor(1);
        await expectOut(eight);
      });
    });
  }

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

  for (const viewport of ONE_ROW_BANNER_VIEWPORTS) {
    test.describe(`at ${viewport.width}x${viewport.height}, the banner narrower than the calculator`, () => {
      test.use({ viewport });

      test('says that the connection is lost on one row, clear of the keys (CALC-450)', async ({
        page
      }) => {
        let isAnswering = true;
        const session = await routeSession({
          page,
          answer: request => (isAnswering ? answerAsRunningSession(request) : [])
        });
        const keys = page.locator(KEY_SELECTOR);

        await enterAsKarim(page);
        await waitForStableLayout(page);

        const keysBefore = await getBoxes(keys);

        await session.drop();
        await expect(page.getByRole('alert')).toBeVisible();
        await waitForStableLayout(page);

        const { banner, text, retry, lineHeight } = await measureBanner(page);
        const keysAfter = await getBoxes(keys);

        expect(banner.height, 'the height of the banner').toBeCloseTo(ONE_ROW_BANNER_HEIGHT);
        expect(keysAfter, 'the keys with and without the banner').toEqual(keysBefore);
        expect(
          keysAfter.filter(key => overlap({ first: banner, second: key })),
          'the keys under the banner'
        ).toEqual([]);
        expect(text.height, 'the height of the text, one line').toBeLessThanOrEqual(lineHeight);
        expect(getRight(text), 'the right of the text').toBeLessThanOrEqual(retry.x);
        expect(retry.height, 'the height of « Réessayer »').toBeCloseTo(ONE_ROW_BANNER_HEIGHT);
        expect(getRight(retry), 'the right of « Réessayer »').toBeLessThanOrEqual(
          getRight(banner) + LAYOUT_TOLERANCE
        );
        await expect(page.getByText(/Nouvelle tentative/)).toBeHidden();
        await expect(page.getByRole('alert')).toHaveText(
          'Connexion perdue. Vos calculs continuent sur cet appareil.'
        );

        // The attempt that follows takes the same row under the header. The page itself may scroll
        // on the press, in the lowest window.
        const header = page.getByRole('banner');
        const gapBefore = banner.y - getBottom(await getBox(header));

        isAnswering = false;
        await page.getByRole('button', { name: 'Réessayer' }).click();

        const reconnecting = page.locator(BANNER_SELECTOR);

        await expect(reconnecting).toContainText('Reconnexion…');
        await waitForStableLayout(page);

        const attempt = await getBox(reconnecting);
        const gapAfter = attempt.y - getBottom(await getBox(header));

        expect(attempt.height, 'the height during the attempt').toBeCloseTo(ONE_ROW_BANNER_HEIGHT);
        expect(attempt.width, 'the width during the attempt').toBeCloseTo(banner.width);
        expect(gapAfter, 'the gap under the header during the attempt').toBeCloseTo(gapBefore);
      });
    });
  }

  for (const { width, isOneRow, hasIcon } of BANNER_EDGES) {
    test.describe(`in a landscape window ${width}px wide`, () => {
      test.use({ viewport: { width, height: LANDSCAPE_VIEWPORT.height } });

      test(`shows the banner of a lost connection ${isOneRow ? 'on one row' : 'whole'}, ${
        hasIcon ? 'with' : 'without'
      } its icon (CALC-450)`, async ({ page }) => {
        await enterAndDropConnection(page);

        const countdown = page.getByText(/Nouvelle tentative/);
        const icon = page.locator(`${BANNER_SELECTOR} > svg`);

        await expect(countdown).toBeVisible({ visible: !isOneRow });
        await expect(icon).toBeVisible({ visible: hasIcon });
      });
    });
  }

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

  test.describe('on the smallest phone in landscape', () => {
    test.use({ viewport: SMALLEST_LANDSCAPE_VIEWPORT });

    for (const participantCount of PARTICIPANT_COUNTS) {
      for (const pillLabel of PILL_LABELS) {
        test(`holds the header of ${participantCount} participants, « ${pillLabel} », on two lines beside the keys (#437, #447)`, async ({
          page
        }) => {
          await enterSessionOf({ page, participantCount, pillLabel });

          const banner = page.getByRole('banner');
          const header = await getBox(banner);
          const sign = await getBox(banner.locator('.e-brand'));
          const pill = await getBox(banner.locator('.e-pill'));
          const avatars = await getBoxes(banner.locator('.e-avatar'));
          const buttons = await getBoxes(banner.getByRole('button'));
          const keys = await getBoxes(page.locator(KEY_SELECTOR));
          const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);

          // The page never scrolls, and its last row of keys stays whole.
          expect(pageHeight, 'the height of the page').toBe(SMALLEST_LANDSCAPE_VIEWPORT.height);
          expect(
            Math.max(...keys.map(key => key.y + key.height)),
            'the bottom of the last row of keys'
          ).toBeLessThanOrEqual(LAST_ROW_BOTTOM);

          // The first line, from the left: the sign of the logo, then the whole pill.
          expect(sign.x, 'the left of the sign').toBeCloseTo(header.x);
          expect(pill.x, 'the left of the pill').toBeCloseTo(getRight(sign) + HEADER_GAP);

          // The second line, up to the right: everyone side by side, then the three buttons.
          const line = [...avatars, ...buttons];

          expect(avatars.map(({ width, height }) => ({ width, height }))).toEqual(
            Array(participantCount).fill({ width: SMALL_AVATAR_SIZE, height: SMALL_AVATAR_SIZE })
          );
          expect(buttons.map(({ width, height }) => ({ width, height }))).toEqual(
            Array(3).fill({ width: HIT_MIN, height: HIT_MIN })
          );
          expect(getRight(line[line.length - 1]), 'the right of the line').toBeCloseTo(
            getRight(header)
          );
          for (const [index, part] of line.slice(1).entries()) {
            expect(part.x, `the part ${index + 2} of the line`).toBeGreaterThanOrEqual(
              getRight(line[index])
            );
          }
          for (const part of [sign, pill, ...line]) {
            const isOverKey = keys.some(key => overlap({ first: part, second: key }));

            expect(part.x, 'the left of a part of the header').toBeGreaterThanOrEqual(header.x);
            expect(isOverKey, 'a part of the header over a key').toBe(false);
          }

          // The name leaves the sight, not the tree that a screen reader reads.
          await expect(
            banner.getByRole('heading', { level: 1, name: CALCULATOR_NAME })
          ).toHaveCount(1);
        });
      }
    }
  });

  for (const viewport of LOW_SESSION_VIEWPORTS) {
    test.describe(`in a low window of ${viewport.width} × ${viewport.height}`, () => {
      test.use({ viewport });

      for (const participantCount of [2, 4]) {
        test(`keeps the header of ${participantCount} participants inside the page, clear of the keys (#454)`, async ({
          page
        }) => {
          await enterSessionOf({ page, participantCount });

          const banner = page.getByRole('banner');
          const buttons = await getBoxes(banner.getByRole('button'));
          const avatars = await getBoxes(banner.locator('.e-avatar'));
          const keys = await getBoxes(page.locator(KEY_SELECTOR));
          const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

          expect(scrollWidth, 'the width of the page').toBeLessThanOrEqual(viewport.width);
          expect(buttons.length, 'the buttons of the header').toBeGreaterThan(0);
          expect(avatars).toHaveLength(participantCount);
          for (const part of [...buttons, ...avatars]) {
            const isOverKey = keys.some(key => overlap({ first: part, second: key }));

            expect(isOverKey, 'a part of the header over a key').toBe(false);
            expect(part.x, 'the left of a part of the header').toBeGreaterThanOrEqual(0);
            expect(getRight(part), 'the right of a part of the header').toBeLessThanOrEqual(
              viewport.width
            );
          }
        });
      }
    });
  }

  test.describe('in a landscape window narrower than the smallest phone', () => {
    test.use({ viewport: THREE_LINE_HEADER_VIEWPORT });

    test('sends « Historique » to a third line, on the right (#454)', async ({ page }) => {
      await enterSessionOf({ page, participantCount: 4 });

      const banner = page.getByRole('banner');
      const header = await getBox(banner);
      const leave = await getBox(banner.getByRole('button', { name: 'Quitter la session' }));
      const history = await getBox(banner.getByRole('button', { name: 'Historique' }));

      expect(history.y, 'the top of « Historique »').toBeCloseTo(
        leave.y + leave.height + HEADER_GAP
      );
      expect(getRight(history), 'the right of « Historique »').toBeCloseTo(getRight(header));
    });
  });

  for (const { viewport, scrollOfFour } of NARROW_LANDSCAPE_SESSIONS) {
    test.describe(`in a landscape window of ${viewport.width} × ${viewport.height}`, () => {
      test.use({ viewport });

      for (const { participantCount, scroll } of [
        { participantCount: 2, scroll: 0 },
        { participantCount: 4, scroll: scrollOfFour }
      ]) {
        test(`keeps the links of the footer on two lines, clear of the keys, with ${participantCount} participants (#482)`, async ({
          page
        }) => {
          await enterSessionOf({ page, participantCount });

          const footer = page.getByRole('contentinfo');
          const { height: footerHeight } = await getBox(footer);
          const author = await getBox(footer.getByRole('link').last());
          const firstKey = await getBox(page.locator(KEY_SELECTOR).first());
          const { scrollWidth, scrollHeight } = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight
          }));

          expect(footerHeight, 'the height of the footer').toBe(2 * HIT_MIN);
          expect(getRight(author), 'the right of the author').toBeLessThan(firstKey.x);
          expect(scrollWidth, 'the width of the page').toBeLessThanOrEqual(viewport.width);
          expect(scrollHeight - viewport.height, 'the scroll of the page').toBe(scroll);
        });
      }
    });
  }

  for (const width of STILL_HEADER_WIDTHS) {
    test.describe(`in a landscape window ${width}px wide, during an attempt`, () => {
      test.use({ viewport: { width, height: STILL_HEADER_WINDOW_HEIGHT } });

      for (const participantCount of PARTICIPANT_COUNTS) {
        test(`keeps the header of ${participantCount} participants and the banner still (#509)`, async ({
          page
        }) => {
          const participants = [...FOUR_PARTICIPANTS.slice(0, participantCount - 1), SESSION_SELF];
          let isAnswering = true;
          const session = await routeSession({
            page,
            answer: request => {
              if (!isAnswering) {
                return [];
              }

              return request.type === 'hello'
                ? [{ ...SESSION_WELCOME, participants }]
                : answerAsRunningSession(request);
            }
          });
          const header = page.getByRole('banner');
          const banner = page.locator(BANNER_SELECTOR);

          await enterAsKarim(page);
          await session.drop();
          await expect(banner).toContainText('Connexion perdue.');
          await waitForStableLayout(page);

          const lostHeader = await getBox(header);
          const lostBanner = await getBox(banner);

          isAnswering = false;
          await page.getByRole('button', { name: 'Réessayer' }).click();
          await expect(header.locator('.e-pill')).toHaveText('Reconnexion…');
          await expect(banner).toContainText('Reconnexion…');
          await waitForStableLayout(page);

          expect(await getBox(header), 'the header during the attempt').toEqual(lostHeader);
          expect(await getBox(banner), 'the banner during the attempt').toEqual(lostBanner);
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calculatrice');
        });
      }
    });
  }

  for (const { viewport, hasSmallAvatars } of TWO_LINE_HEADER_EDGES) {
    test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
      test.use({ viewport });

      test(`${hasSmallAvatars ? 'takes' : 'does not take'} the header of the smallest phones in landscape (#437)`, async ({
        page
      }) => {
        await enterSessionOf({ page, participantCount: 4 });

        const avatars = await getBoxes(page.getByRole('banner').locator('.e-avatar'));

        expect(avatars).toHaveLength(4);
        expect(avatars.every(({ width }) => width === SMALL_AVATAR_SIZE)).toBe(hasSmallAvatars);
      });
    });
  }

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
