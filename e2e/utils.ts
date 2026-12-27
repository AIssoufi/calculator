import { expect, type Locator, type Page, type WebSocketRoute } from '@playwright/test';
import {
  AUTH_PATHS,
  BP_COMPACT,
  BP_TALL,
  BP_TALL_PHONE,
  HISTORY_API_PATH,
  HISTORY_STORAGE_KEY,
  MOCKUP_SESSION,
  NESTED_UNKNOWN_PATH,
  EMPTY_SESSION_CALCULATOR,
  FOOTER_LINKS,
  HIT_MIN,
  SESSION_GUEST,
  SESSION_HOST,
  SESSION_SOCKET_PATTERN,
  SESSION_WELCOME,
  SETTINGS_NAME,
  SETTLING_FRAME_COUNT,
  SHARE_DIALOG_NAME,
  SIGNED_IN_FLAG_KEY,
  TWO_LINE_FOOTER_MAX_WIDTH,
  UNKNOWN_ROOT_FOLDER,
  VAT_ENTRY
} from './constants';

/** A point of the page, in CSS pixels from its top-left corner. */
export interface Point {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** A box of the page, from its top-left corner, as `boundingBox` gives it. */
export interface Box extends Point {
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

/** Parameters of {@link overlap}. */
interface OverlapParams {
  /** One box. */
  first: Box;
  /** The other box. */
  second: Box;
}

/**
 * Tells whether two boxes of the page overlap: boxes that only touch do not.
 *
 * @param params - The two boxes.
 * @returns Whether they share an area.
 */
export const overlap = ({ first, second }: OverlapParams): boolean =>
  first.x < second.x + second.width &&
  second.x < first.x + first.width &&
  first.y < second.y + second.height &&
  second.y < first.y + first.height;

/**
 * Gives the box of a locator, which must be rendered: the test fails when it is not.
 *
 * @param locator - The element to measure.
 * @returns Its box on the page.
 */
export const getBox = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox();

  expect(box, 'the box of the element').not.toBeNull();

  return box as Box;
};

/**
 * Waits until the layout of the page stays put, before a test measures it: the fonts that the
 * page asked for have loaded, the browser has drawn {@link SETTLING_FRAME_COUNT} more frames, so
 * that what reacts to the new sizes of the text, such as a `ResizeObserver` and the render it
 * starts, has run, and every animation and transition of the page has finished. Until its fonts
 * load, a page lays its text out in a fallback font, whose lines can be a pixel higher: the card
 * of a shared link, its calculation in JetBrains Mono, pushed the keys one pixel past the window
 * at 768 × 870 and 1280 × 870 (#245). An animation that never ends, such as a spinner, is not
 * waited for.
 *
 * @param page - The page to measure, which must have laid out the text it shows.
 */
export const waitForStableLayout = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async frameCount => {
    for (let frame = 0; frame < frameCount; frame += 1) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }, SETTLING_FRAME_COUNT);
  await page.evaluate(async () => {
    const hasEnd = (animation: Animation) =>
      animation.effect?.getComputedTiming().endTime !== Infinity;
    // A canceled animation, such as a transition that another one replaced, is over too.
    const waitForEnd = (animation: Animation) => animation.finished.catch(() => animation);

    await Promise.all(document.getAnimations().filter(hasEnd).map(waitForEnd));
  });
};

/** Parameters of {@link readImageSize}. */
interface ReadImageSizeParams {
  /** The page of the test, which decodes the image. */
  page: Page;
  /** URL of the image, absolute or relative to the page. */
  url: string;
}

/**
 * Decodes an image in the page and gives its size as a manifest or a `sizes` attribute writes it,
 * so that a test compares it with the size that a file declares. An image that does not decode
 * fails the test.
 *
 * @param params - The page and the image.
 * @returns The width and the height of the image, in pixels, such as `1200x630`.
 */
export const readImageSize = ({ page, url }: ReadImageSizeParams): Promise<string> =>
  page.evaluate(async imageUrl => {
    const image = new Image();

    image.src = imageUrl;
    await image.decode();

    return `${image.naturalWidth}x${image.naturalHeight}`;
  }, url);

/** Parameters of {@link readTokenColor}. */
interface ReadTokenColorParams {
  /** The page whose tokens are read. */
  page: Page;
  /** Name of the custom property of the color token, such as `--bg-300`. */
  token: string;
}

/**
 * Gives the computed color of a color token, as the browser writes the background or the color of
 * an element, such as `rgb(26, 30, 58)`, so that a test follows the tokens if they change.
 *
 * @param params - The page and the token.
 * @returns The color of the token, as `getComputedStyle` gives it.
 */
export const readTokenColor = ({ page, token }: ReadTokenColorParams): Promise<string> =>
  page.evaluate(name => {
    const probe = document.createElement('div');

    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);

    const color = getComputedStyle(probe).backgroundColor;

    probe.remove();

    return color;
  }, token);

/** Milliseconds in a second, the unit in which the browser computes a duration. */
const MILLISECONDS_PER_SECOND = 1000;

/** Parameters of {@link readTokenTime}. */
interface ReadTokenTimeParams {
  /** The page whose tokens are read. */
  page: Page;
  /** Name of the custom property of the duration token, such as `--dur-away`. */
  token: string;
}

/**
 * Gives the time of a duration token in milliseconds, whether `tokens.css` writes it in `ms` or the
 * minifier of the build in `s`, so that a test follows the tokens if they change.
 *
 * @param params - The page and the token.
 * @returns The time of the token in milliseconds, or 0 when the page does not define it.
 */
export const readTokenTime = async ({ page, token }: ReadTokenTimeParams): Promise<number> => {
  const seconds = await page.evaluate(name => {
    const probe = document.createElement('div');

    probe.style.transitionDuration = `var(${name})`;
    document.body.append(probe);

    const duration = Number.parseFloat(getComputedStyle(probe).transitionDuration);

    probe.remove();

    return duration;
  }, token);

  return Math.round(seconds * MILLISECONDS_PER_SECOND);
};

/** Attributes whose text a user reads or hears. */
const READ_ATTRIBUTES = ['aria-label', 'aria-description', 'title', 'alt', 'placeholder'];

/**
 * Lists the words of the page that a user reads or hears, in lower case, its title included.
 *
 * @param page - The page whose words are read.
 * @returns Its words, each once, in alphabetic order.
 */
export const readWords = async (page: Page): Promise<string[]> => {
  const texts = await page.evaluate(attributes => {
    const elements = [...document.body.querySelectorAll('*:not(noscript, script, style)')];

    return [
      document.title,
      ...elements.flatMap(element => [
        ...[...element.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent ?? ''),
        ...attributes.map(name => element.getAttribute(name) ?? '')
      ])
    ];
  }, READ_ATTRIBUTES);
  const words = texts.flatMap(text => text.toLowerCase().match(/\p{L}+/gu) ?? []);

  return [...new Set(words)].sort();
};

/**
 * Tells whether a window shows the chip « Ajouter une note » under the result, where the screen
 * holds it without pushing the keys: a phone in portrait at least `bp-tall-phone` high, and
 * `hit-min` more where the footer takes a second line from its screen (#416), and a wider window at
 * least `bp-tall` high. Landscape is lower than `bp-tall-phone`.
 *
 * @param viewport - Size of the window, in CSS pixels.
 * @returns Whether the screen shows the chip after `=`.
 */
export const holdsChip = ({ width, height }: { width: number; height: number }): boolean => {
  const secondFooterLine = width <= TWO_LINE_FOOTER_MAX_WIDTH ? HIT_MIN : 0;
  const isTooLow = height < BP_TALL_PHONE + secondFooterLine;
  const isTightenedWindow = width > BP_COMPACT && height < BP_TALL;

  return !isTooLow && !isTightenedWindow;
};

/** Parameters of {@link seedHistoryEntries}. */
interface SeedHistoryEntriesParams {
  /** The page, before it loads. */
  page: Page;
  /** The entries, as the storage keeps them, newest first. */
  entries: readonly Record<string, unknown>[];
}

/** Puts entries in the history, before the page loads, once. */
export const seedHistoryEntries = async ({ page, entries }: SeedHistoryEntriesParams) => {
  await page.addInitScript(
    ({ key, storedEntries }) => {
      if (window.localStorage.getItem(key) === null) {
        window.localStorage.setItem(key, JSON.stringify({ version: 1, entries: storedEntries }));
      }
    },
    { key: HISTORY_STORAGE_KEY, storedEntries: entries }
  );
};

/**
 * Puts the calculation of the Share mockup in the history, before the page loads, once.
 *
 * @param page - The page, before it loads.
 */
export const seedHistory = (page: Page) => seedHistoryEntries({ page, entries: [VAT_ENTRY] });

/** Gives the browser a share menu that records what it receives, as a phone has. */
export const stubSystemShare = async (page: Page) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        (window as unknown as { sharedData: ShareData[] }).sharedData ??= [];
        (window as unknown as { sharedData: ShareData[] }).sharedData.push(data);
      }
    });
  });
};

/**
 * Opens the page with the calculation of the Share mockup in its history, then the row actions of
 * that calculation: in the panel of a desktop, or in the sheet that « Historique » opens.
 */
export const openRowActions = async (page: Page) => {
  await seedHistory(page);
  await page.goto('/');

  const historyButton = page.getByRole('button', { name: 'Historique' });

  await expect(historyButton).toBeVisible();

  // The panel of a desktop is open from the start, and its button pressed; elsewhere, it opens
  // the sheet.
  if ((await historyButton.getAttribute('aria-pressed')) !== 'true') {
    await historyButton.click();
  }

  await page.locator('.history-row__summary').first().click();

  return page.getByRole('button', { name: 'Partager le calcul' });
};

/** Opens the Share dialog from the row of the calculation of the Share mockup. */
export const openShareDialog = async (page: Page) => {
  const shareButton = await openRowActions(page);

  await shareButton.click();

  const dialog = page.getByRole('dialog', { name: SHARE_DIALOG_NAME });

  await expect(dialog).toBeVisible();

  return { dialog, shareButton };
};

/**
 * Waits until the Settings panel shows and has risen, so that its boxes stay put: a sheet rises
 * from the bottom of the window in dur-panel.
 *
 * @returns The panel.
 */
export const waitForSettingsPanel = async (page: Page, name = SETTINGS_NAME) => {
  const dialog = page.getByRole('dialog', { name });

  await expect(dialog).toBeVisible();
  await dialog.evaluate(element =>
    Promise.all(element.getAnimations().map(animation => animation.finished))
  );

  return dialog;
};

/**
 * Opens the Settings panel from « Réglages » once the page has loaded, and waits until it has
 * risen, so that its boxes stay put. The button and the panel share their name, in French unless
 * the page is in another language.
 */
export const openSettingsPanel = async (page: Page, name = SETTINGS_NAME) => {
  const settingsButton = page.getByRole('button', { name });

  await settingsButton.click();
  const dialog = await waitForSettingsPanel(page, name);

  return { dialog, settingsButton };
};

// Channels of a pixel in the data of a canvas (red, green, blue and alpha), and the alpha one.
const RGBA_CHANNEL_COUNT = 4;
const ALPHA_CHANNEL = 3;

/** Parts of the page that a test watches on a canvas, each `null` when it is missing. */
export interface WatchedAreas {
  /** The area of the result: the width of the screen, from the top of the result to its bottom. */
  result: Box | null;
  /** The links of the footer, over the width that they share. */
  links: Box | null;
  /**
   * The gap between the screen and the keys, over the height of the page, when the keys stand
   * right of the screen; `null` when they stand under it.
   */
  joint: Box | null;
}

/** Highest alpha that a canvas drew over each watched area and anywhere, out of 255. */
export type DrawnAlphas = Record<keyof WatchedAreas | 'anywhere', number>;

/**
 * Watches a canvas frame after frame for a time, and gives the highest alpha it drew over each
 * area and anywhere: -1 for an area missing from the page, or for a canvas missing.
 */
export const watchCanvas = ({
  page,
  selector,
  durationMs,
  areas = { result: null, links: null, joint: null }
}: {
  page: Page;
  selector: string;
  durationMs: number;
  areas?: WatchedAreas;
}) =>
  page.evaluate(
    ({ selector, durationMs, areas, channels }) =>
      new Promise<DrawnAlphas>(resolve => {
        const canvas = document.querySelector<HTMLCanvasElement>(selector);
        const context = canvas?.getContext('2d');
        const boxes = {
          ...areas,
          anywhere: { x: 0, y: 0, width: innerWidth, height: innerHeight }
        };
        const names = Object.keys(boxes) as (keyof typeof boxes)[];
        const drawn = Object.fromEntries(names.map(name => [name, -1])) as DrawnAlphas;

        if (!canvas || !context) {
          resolve(drawn);

          return;
        }

        const scale = canvas.width / canvas.getBoundingClientRect().width;
        const maxAlpha = (box: Box) => {
          const { data } = context.getImageData(
            Math.round(box.x * scale),
            Math.round(box.y * scale),
            Math.max(1, Math.round(box.width * scale)),
            Math.max(1, Math.round(box.height * scale))
          );
          let max = 0;

          for (let index = channels.alpha; index < data.length; index += channels.count) {
            max = Math.max(max, data[index]);
          }

          return max;
        };
        const start = performance.now();
        const sample = (now: number) => {
          for (const name of names) {
            const box = boxes[name];

            if (box) {
              drawn[name] = Math.max(drawn[name], maxAlpha(box));
            }
          }

          if (now - start < durationMs) {
            requestAnimationFrame(sample);
          } else {
            resolve(drawn);
          }
        };

        requestAnimationFrame(sample);
      }),
    {
      selector,
      durationMs,
      areas,
      channels: { count: RGBA_CHANNEL_COUNT, alpha: ALPHA_CHANNEL }
    }
  );

/**
 * Checks the footer of a page: its links, in order, each one named by its text, and Tab going from
 * one to the next, then out of the page, whose last stop is the author.
 *
 * @param page - The page of the test, open on the screen whose footer it checks.
 */
export const checkFooterLinks = async (page: Page) => {
  const links = page.getByRole('contentinfo').getByRole('link');

  await expect(links).toHaveCount(FOOTER_LINKS.length);

  for (const [index, { name, href, language }] of FOOTER_LINKS.entries()) {
    const link = links.nth(index);

    await expect(link).toHaveAccessibleName(name);
    await expect(link).toHaveAttribute('href', href);
    expect(await link.getAttribute('hreflang'), `the language of « ${name} »`).toBe(language);
  }

  await links.first().focus();

  for (const link of await links.all()) {
    await expect(link).toBeFocused();
    await page.keyboard.press('Tab');
  }

  await expect(page.locator(':focus'), 'what Tab reaches after the last link').toHaveCount(0);
};

/** Parameters of {@link openErrorPageAtNestedPath}. */
interface OpenErrorPageAtNestedPathParams {
  /** The page of the test. */
  page: Page;
  /**
   * Built file of the error page, from the root of the repository, such as `build/503.html`,
   * which the test serves itself.
   *
   * @default none: the site of the tests answers, with its 404 page
   */
  builtFile?: string;
  /** HTTP status that the error page answers with. */
  status: number;
}

/** What an error page loaded, and would load, at an unknown path. */
export interface ErrorPageFiles {
  /** URL of every file that the page requested, but the page itself. */
  requestedUrls: URL[];
  /** URL of every `<link>` of the page, such as the favicons that headless Chromium never asks. */
  linkedUrls: URL[];
}

/**
 * Opens {@link NESTED_UNKNOWN_PATH}, an unknown path a few levels deep, and gives the files that
 * the error page requested and links to once its fonts are loaded. The Worker answers it with its
 * 404 page; a test of another error page, which the Worker serves only when a service fails, serves
 * the built file there itself.
 *
 * @param params - The page of the test, the built file and its status.
 * @returns The URLs of its files.
 */
export const openErrorPageAtNestedPath = async ({
  page,
  builtFile,
  status
}: OpenErrorPageAtNestedPathParams): Promise<ErrorPageFiles> => {
  const requestedUrls: URL[] = [];

  if (builtFile) {
    await page.route(`**${NESTED_UNKNOWN_PATH}`, route =>
      route.fulfill({ status, path: builtFile })
    );
  }
  page.on('request', request => requestedUrls.push(new URL(request.url())));

  const response = await page.goto(NESTED_UNKNOWN_PATH, { waitUntil: 'load' });

  expect(response?.status(), `the status of ${NESTED_UNKNOWN_PATH}`).toBe(status);
  await page.evaluate(() => document.fonts.ready);

  const linkedHrefs = await page
    .locator('link[href]')
    .evaluateAll(links => links.map(link => (link as HTMLLinkElement).href));
  const isPageItself = (url: URL) => url.pathname === NESTED_UNKNOWN_PATH;

  return {
    requestedUrls: requestedUrls.filter(url => !isPageItself(url)),
    linkedUrls: linkedHrefs.map(href => new URL(href))
  };
};

/** Parameters of {@link findMisplacedUrls}. */
interface FindMisplacedUrlsParams {
  /** URLs of the files of the page. */
  urls: URL[];
  /** Origin of the page, such as `http://localhost:4173`. */
  origin: string;
}

/**
 * Lists the URLs of an error page that leave its origin, or that resolve inside the unknown
 * folders of {@link NESTED_UNKNOWN_PATH}, as a relative path would: none should.
 *
 * @param params - The URLs of the files of the page, and its origin.
 * @returns The URLs at fault, as text.
 */
export const findMisplacedUrls = ({ urls, origin }: FindMisplacedUrlsParams): string[] =>
  urls
    .filter(url => url.origin !== origin || url.pathname.startsWith(UNKNOWN_ROOT_FOLDER))
    .map(url => url.href);

/** A message of the page to a shared session, as the fake session parsed it. */
export type SessionRequest = { type: string } & Record<string, unknown>;

/** Parameters of {@link routeSession}. */
interface RouteSessionParams {
  /** The page, before it opens the invitation link. */
  page: Page;
  /**
   * Gives the messages that the fake session sends back to a message of the page, in order: none
   * leaves it unanswered, as a session that does not answer. The heartbeat is answered apart.
   */
  answer?: (request: SessionRequest) => readonly object[];
}

/** What a test keeps of the fake session of a page. */
export interface FakeSession {
  /** The messages the page sent, in order, the heartbeat left out. */
  requests: SessionRequest[];
  /** How many connections the page opened. */
  connectionCount: () => number;
  /** Sends a message to the page through its last connection. */
  send: (message: object) => void;
  /** Closes the last connection from the server side, as a dropped network. */
  drop: () => Promise<void>;
}

/**
 * Answers the WebSockets of the shared sessions of a page in its place, so that a test shows any
 * screen of a session, a slow or a dropped connection included, without the Durable Object.
 *
 * @param params - The page and how the session answers.
 * @returns The fake session, which records what the page sends.
 */
export const routeSession = async ({
  page,
  answer = () => []
}: RouteSessionParams): Promise<FakeSession> => {
  const requests: SessionRequest[] = [];
  const connections: WebSocketRoute[] = [];
  const lastConnection = () => {
    const connection = connections.at(-1);

    expect(connection, 'a connection of the page').toBeDefined();

    return connection as WebSocketRoute;
  };

  await page.routeWebSocket(SESSION_SOCKET_PATTERN, connection => {
    connections.push(connection);
    connection.onMessage(data => {
      if (data === 'ping') {
        connection.send('pong');

        return;
      }

      const request = JSON.parse(String(data)) as SessionRequest;

      requests.push(request);
      answer(request).forEach(message => connection.send(JSON.stringify(message)));
    });
  });

  return {
    requests,
    connectionCount: () => connections.length,
    send: message => lastConnection().send(JSON.stringify(message)),
    drop: () => lastConnection().close()
  };
};

/**
 * Answers as a session of Adam and Sarah that runs: it shows itself to a peek, and lets a hello
 * in as Karim. Give it to {@link routeSession}.
 *
 * @param request - The message of the page.
 * @returns The messages of the session.
 */
export const answerAsRunningSession = (request: SessionRequest): readonly object[] => {
  if (request.type === 'peek') {
    return [{ type: 'preview', participants: [SESSION_HOST, SESSION_GUEST] }];
  }

  return request.type === 'hello' ? [SESSION_WELCOME] : [];
};

/**
 * Answers as {@link answerAsRunningSession}, whose guests may only watch. Give it to
 * {@link routeSession}.
 *
 * @param request - The message of the page.
 * @returns The messages of the session.
 */
export const answerAsWatchedSession = (request: SessionRequest): readonly object[] =>
  request.type === 'hello'
    ? [{ ...SESSION_WELCOME, guestRole: 'watch' }]
    : answerAsRunningSession(request);

/**
 * Answers as a session that the page creates as Adam, its host, which Sarah joins at once, as on
 * the Invite mockup. Give it to {@link routeSession}.
 *
 * @param request - The message of the page.
 * @returns The messages of the session.
 */
export const answerAsHostedSession = (request: SessionRequest): readonly object[] =>
  request.type === 'hello'
    ? [
        {
          type: 'welcome',
          you: SESSION_HOST.id,
          calculator: EMPTY_SESSION_CALCULATOR,
          participants: [SESSION_HOST, SESSION_GUEST],
          guestRole: 'calculate'
        }
      ]
    : [];

/** Name of Inviter, the dialog of a shared session, after its title. */
export const INVITE_DIALOG_NAME = 'Calculer à plusieurs';

/** Label of the field of the first name of the host in Inviter. */
export const HOST_NAME_LABEL = 'Votre prénom, vu par les invités';

/**
 * Opens Inviter from « Calculer à plusieurs » of the solo calculator, as a host, and creates the
 * session as Adam with Enter in the field of the first name.
 *
 * @param page - The page, at the solo calculator.
 * @returns Inviter.
 */
export const createSessionAsAdam = async (page: Page): Promise<Locator> => {
  await page.getByRole('button', { name: 'Calculer à plusieurs' }).click();

  const dialog = page.getByRole('dialog', { name: INVITE_DIALOG_NAME });
  const nameField = dialog.getByRole('textbox', { name: HOST_NAME_LABEL });

  await nameField.fill('Adam');
  await nameField.press('Enter');
  await expect(page).toHaveURL(/\/s\/[\w-]{22}$/);

  return dialog;
};

/**
 * Opens the demonstration of a shared session (#414) from Inviter, on the calculator of a visitor
 * alone.
 *
 * @param page - The page, on the calculator alone.
 */
export const openDemoFromInviter = async (page: Page) => {
  await page.getByRole('button', { name: INVITE_DIALOG_NAME }).click();
  await page
    .getByRole('dialog', { name: INVITE_DIALOG_NAME })
    .getByRole('button', { name: 'Voir une démonstration' })
    .click();
  await expect(getDemoGuide(page)).toBeVisible();
};

/**
 * Gives the card that guides a visitor through the demonstration of a shared session.
 *
 * @param page - The page of the test.
 * @returns The locator of the card.
 */
export const getDemoGuide = (page: Page): Locator =>
  page.getByRole('region', { name: 'Commandes de la démonstration' });

/**
 * Builds the calculator of a session whose entry holds a number, nothing pending, as the session
 * sends it.
 *
 * @param entry - The number of the entry, as the engine writes it.
 * @returns The calculator.
 */
export const buildSessionCalculator = (entry: string) => ({
  ...EMPTY_SESSION_CALCULATOR,
  engine: { ...EMPTY_SESSION_CALCULATOR.engine, entry }
});

/** Parameters of {@link buildSessionResult}. */
interface BuildSessionResultParams {
  /** The two numbers of the calculation, as the engine writes them. */
  operands: readonly [string, string];
  /** Its operator, as the engine writes it. */
  operator: string;
  /** Its result, as the engine writes it. */
  result: string;
  /** Identifier of the participant who pressed `=`. */
  by: string;
}

/**
 * Builds the result of a calculation of two numbers that the session sends to every participant.
 *
 * @returns The message.
 * @example
 *   // 5 × 4 = 20, by Sarah
 *   buildSessionResult({ operands: ['5', '4'], operator: '*', result: '20', by: 'guest-sarah' });
 */
export const buildSessionResult = ({
  operands,
  operator,
  result,
  by
}: BuildSessionResultParams) => ({
  type: 'result',
  calculation: {
    expression: [
      { type: 'number', value: operands[0] },
      { type: 'operator', operator },
      { type: 'number', value: operands[1] }
    ],
    result,
    isResultRounded: false
  },
  by
});

/** What {@link signInAsMockupUser} records of the requests that the app sends to the Worker. */
export interface AccountRequests {
  /** The path of each request to `/api`, in order. */
  paths: string[];
  /** The JSON body of each POST, by path. */
  bodies: Record<string, unknown>;
}

/** How many times a held Escape repeats in {@link holdEscape}. */
const ESCAPE_REPEATS = 3;

/**
 * Holds Escape down as a person does, then releases it: Playwright marks each press after the first
 * one as a repeat. The page draws a frame between two presses, as it does on a real keyboard, so
 * that what the first press closes is gone when the next one comes.
 *
 * @param page - The page that has the focus.
 */
export const holdEscape = async (page: Page): Promise<void> => {
  await page.keyboard.down('Escape');

  for (let repeat = 0; repeat < ESCAPE_REPEATS; repeat += 1) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    await page.keyboard.down('Escape');
  }

  await page.keyboard.up('Escape');
};

/**
 * Signs the page in as the user of the Account and MainSignedIn mockups, before it loads: it sets
 * the flag of a signed-in browser once, and answers the routes of the Worker that the app calls
 * after a sign-in, as Better Auth does, and the history of the account, empty. A real session
 * takes a sign-in with Google or GitHub, which a test cannot do.
 *
 * @param page - The page of the test, before its first `goto`.
 * @returns What the app sent to the Worker, filled in as the page runs.
 */
export const signInAsMockupUser = async (page: Page): Promise<AccountRequests> => {
  const requests: AccountRequests = { paths: [], bodies: {} };

  await page.addInitScript(key => {
    if (window.sessionStorage.getItem('e2e.signedIn') === null) {
      window.sessionStorage.setItem('e2e.signedIn', '1');
      window.localStorage.setItem(key, '1');
    }
  }, SIGNED_IN_FLAG_KEY);
  await page.route('**/api/**', async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());

    requests.paths.push(pathname);

    if (request.method() === 'POST') {
      requests.bodies[pathname] = request.postDataJSON();
    }

    // The history of the account starts empty, and keeps nothing it receives: the Worker gives an
    // empty history the cursor 0.
    const historyAnswer =
      request.method() === 'POST'
        ? { written: (request.postDataJSON() as { changes?: unknown[] }).changes?.length ?? 0 }
        : { entries: [], cursor: 0, isFullHistory: true };
    const answers: Record<string, unknown> = {
      [AUTH_PATHS.session]: MOCKUP_SESSION,
      [AUTH_PATHS.signOut]: { success: true },
      [AUTH_PATHS.updateUser]: { status: true },
      [AUTH_PATHS.deleteUser]: { success: true, message: 'User deleted' },
      [HISTORY_API_PATH]: historyAnswer
    };

    await (pathname in answers
      ? route.fulfill({ json: answers[pathname] })
      : route.fulfill({ status: 404, json: { message: 'Not found' } }));
  });

  return requests;
};

/** The farthest that the names of the cursors went, over all the frames recorded. */
export interface FlagEdges {
  /** Number of frames that showed a name. */
  frameCount: number;
  /** Number of sides of the arrow that the names took: 2 once one went on the left. */
  sideCount: number;
  /** The leftmost edge of a name, in pixels from the left of the window. */
  left: number;
  /** The rightmost edge of a name, in pixels from the left of the window. */
  right: number;
  /** The widest that the page got, in pixels: wider than the window, it would scroll sideways. */
  pageWidth: number;
}

/**
 * Records where the names of the cursors are at each frame, as the browser painted it, from now on.
 *
 * @param page - The page of the test.
 * @returns A function that reads the record.
 */
export const recordFlagEdges = async (page: Page): Promise<() => Promise<FlagEdges>> => {
  const record = await page.evaluateHandle(() => {
    const edges = { frames: 0, sides: new Set<boolean>(), left: Infinity, right: 0, pageWidth: 0 };

    const readFrame = () => {
      const flags = [...document.querySelectorAll('.e-cursor__flag')];

      flags.forEach(flag => {
        const { left, right } = flag.getBoundingClientRect();

        edges.left = Math.min(edges.left, left);
        edges.right = Math.max(edges.right, right);
        edges.sides.add(flag.closest('.is-flag-left') !== null);
      });
      edges.frames += flags.length > 0 ? 1 : 0;
      edges.pageWidth = Math.max(edges.pageWidth, document.documentElement.scrollWidth);
    };
    // A task that a frame starts runs after its paint: it reads what the visitor sees.
    const followFrames = () => {
      setTimeout(readFrame);
      requestAnimationFrame(followFrames);
    };

    requestAnimationFrame(followFrames);

    return edges;
  });

  return () =>
    record.evaluate(({ frames, sides, left, right, pageWidth }) => ({
      frameCount: frames,
      sideCount: sides.size,
      left,
      right,
      pageWidth
    }));
};
