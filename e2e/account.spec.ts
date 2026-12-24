import { expect, test, type Locator, type Page } from '@playwright/test';
import { CLOSED_SESSION_KEPT_MS } from '../worker/session/constants';
import {
  ACCOUNT_PATH,
  AUTH_PATHS,
  AVATAR_NAME,
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  IMPORT_OFFERED_KEY,
  LAPTOP_VIEWPORT,
  MOCKUP_SESSION,
  NARROW_VIEWPORTS,
  PRIVACY_PATH,
  SERVICE_PAGE_PATH,
  SIGN_IN_NAME,
  SIGNED_IN_FLAG_KEY,
  SMALL_PHONE_VIEWPORT,
  VIEWPORTS
} from './constants';
import { checkFooterLinks, getBox, holdEscape, signInAsMockupUser } from './utils';

// The accounts: « Se connecter », the sign-in dialog, the avatar and its menu, « Mon compte » and
// the privacy policy. A real sign-in goes through Google or GitHub, which a test cannot do: the
// tests of a signed-in user answer the routes of the Worker themselves (`signInAsMockupUser`), and
// the Worker itself is tested in `worker/`. « Me connecter d'abord » of « Rejoindre » is tested
// with the screens of a shared session (`session-screens.spec.ts`).

// The footer of the history in a browser that refuses the local storage (#323).
const NO_SYNC_FOOTER_TEXT =
  'Synchronisation impossible dans ce navigateur. Les calculs restent sur cet appareil.';

// A refused sign-in, as the Worker sends the browser back from GitHub.
const REFUSED_SIGN_IN_ADDRESS = '/?connexion=github&error=access_denied';

// A refused sign-in of a visitor who opened « Mon compte », as the Worker sends the browser back
// from GitHub (#260).
const REFUSED_ACCOUNT_SIGN_IN_ADDRESS = `${ACCOUNT_PATH}?connexion=github&error=access_denied`;

// The sentence of « Vos droits » that names the data controller of the privacy policy (CALC-336).
const DATA_CONTROLLER_SENTENCE =
  'Le responsable du traitement est Issoufi Adam, joignable à contact@issoufi.fr.';

// How long a session that ended keeps who hosted it, in hours, as the privacy policy says it.
const CLOSED_SESSION_KEPT_HOURS = CLOSED_SESSION_KEPT_MS / (60 * 60_000);

// The date of the last change of the privacy policy, as its header writes it.
const PRIVACY_UPDATE = { datetime: '2026-12-22', label: '22 décembre 2026' };

// What the tests of the open menu type, and the result it must leave alone (#458).
const TYPED_KEYS = '2+3*4=';
const TYPED_RESULT = '20';

// The ways to open the account menu on its first item.
const MENU_OPENINGS = [
  { name: 'with the mouse', open: (avatar: Locator) => avatar.click() },
  { name: 'with the keyboard', open: (avatar: Locator) => avatar.press('Enter') }
];

// A first name of 35 characters, which « Mon compte » kept before it took 30 at most (#310).
const OLD_LONG_NAME = 'Marie-Bernadette Anne-Charlotte Lou';

// Typed in the first name field: 34 characters, of which the field keeps the first 30 (#310).
const TYPED_LONG_NAME = 'abcdefghijklmnopqrstuvwxyzABCDEFGH';

// What the field keeps of TYPED_LONG_NAME, and sends.
const KEPT_TYPED_NAME = 'abcdefghijklmnopqrstuvwxyzABCD';

// The name of the file of « Exporter mon historique (CSV) ».
const EXPORT_FILE_NAME = 'historique-calculatrice.csv';

// The toast of « Exporter mon historique (CSV) », as soon as it is pressed, without the name of the
// file so that it fits on one line from 320px (#327, #363).
const EXPORT_STARTED_TOAST = 'Téléchargement lancé';

// The former toast of the export, wider than a phone in portrait: the toast wraps such a text
// beside its icon rather than cut it at the edge of the window (#363).
const WIDER_THAN_PHONE_TOAST = `Téléchargement lancé : ${EXPORT_FILE_NAME}`;

// Phones in portrait, from the narrowest, past which the former toast of the export went (#327).
const PHONE_VIEWPORTS = [NARROW_VIEWPORTS[0], SMALL_PHONE_VIEWPORT, VIEWPORTS[0]];

/**
 * Counts the lines on which an element shows a part of its text, in the page: one when the part
 * stays whole, more when the text breaks inside it, and zero when the element does not hold it.
 *
 * @param element - The element of the text, whose first node holds it.
 * @param part - The part of the text, such as the name of a file.
 * @returns The number of lines of the part.
 */
const countLinesOfPart = (element: Element, part: string) => {
  const node = element.firstChild;
  const start = node?.textContent?.indexOf(part) ?? -1;

  if (node === null || start < 0) {
    return 0;
  }

  const range = document.createRange();

  range.setStart(node, start);
  range.setEnd(node, start + part.length);

  return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size;
};

/**
 * Signs in, opens « Mon compte » and presses « Exporter mon historique (CSV) », whose toast shows
 * at the press: the download, which the Worker of the preview refuses, does not matter here.
 *
 * @param page - The page of the test.
 * @returns The toast of the page.
 */
const showExportToast = async (page: Page) => {
  await signInAsMockupUser(page);
  await page.goto(ACCOUNT_PATH);
  await page.getByRole('link', { name: 'Exporter mon historique (CSV)' }).click();

  return page.locator('.e-toast');
};

/** The toast to measure, and the window it must stay inside. */
interface ExpectToastInsideWindowParams {
  /** The toast of the page, shown. */
  toast: Locator;
  /** The width of the window, in CSS pixels. */
  viewportWidth: number;
}

/**
 * Checks that the toast stays inside the window and that its text stays whole, right of its icon,
 * which sits beside the text, and inside the toast, past no edge.
 */
const expectToastInsideWindow = async ({ toast, viewportWidth }: ExpectToastInsideWindowParams) => {
  const text = toast.locator('.toast__message');
  const toastBox = await getBox(toast);
  const textBox = await getBox(text);
  const iconBox = await getBox(toast.locator('svg'));
  const iconMiddle = iconBox.y + iconBox.height / 2;

  expect(toastBox.x, 'the left of the toast').toBeGreaterThanOrEqual(0);
  expect(toastBox.x + toastBox.width, 'the right of the toast').toBeLessThanOrEqual(viewportWidth);
  expect(textBox.x, 'the text right of the icon').toBeGreaterThan(iconBox.x + iconBox.width);
  expect(textBox.x + textBox.width, 'the text inside the toast').toBeLessThanOrEqual(
    toastBox.x + toastBox.width
  );
  expect(iconMiddle, 'the icon beside the text').toBeGreaterThan(textBox.y);
  expect(iconMiddle, 'the icon beside the text').toBeLessThan(textBox.y + textBox.height);
  expect(
    await text.evaluate(element => element.scrollWidth <= element.clientWidth),
    'the text whole, past no edge'
  ).toBe(true);
};

/** Gives « Se connecter » of the header, which the history panel of a desktop repeats. */
const getHeaderSignInButton = (page: Page) =>
  page.getByRole('navigation', { name: 'Outils' }).getByRole('button', { name: SIGN_IN_NAME });

/**
 * Answers the start of a sign-in with the page of a service, which the test serves, and records
 * the body of each start.
 */
const recordSignInBodies = (page: Page) => {
  const bodies: unknown[] = [];

  void page.route(`**${AUTH_PATHS.signIn}`, async route => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({
      json: { url: new URL(SERVICE_PAGE_PATH, route.request().url()).href, redirect: false }
    });
  });
  void page.route(`**${SERVICE_PAGE_PATH}`, route =>
    route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>GitHub</title>' })
  );

  return bodies;
};

/** Reads the signed-in flag of the page. */
const readSignedInFlag = (page: Page) =>
  page.evaluate(key => window.localStorage.getItem(key), SIGNED_IN_FLAG_KEY);

/** Records the path of every request that the page sends to `/api`. */
const recordApiRequests = (page: Page) => {
  const paths: string[] = [];

  page.on('request', request => {
    const { pathname } = new URL(request.url());

    if (pathname.startsWith('/api/')) {
      paths.push(pathname);
    }
  });

  return paths;
};

test.use({ viewport: DESKTOP_VIEWPORT });

test.describe('a visitor who never signed in', () => {
  test('sends no request to /api, whatever they open', async ({ page }) => {
    const apiPaths = recordApiRequests(page);

    await page.goto('/');
    await expect(page.getByRole('status').first()).toBeVisible();
    await page.keyboard.type('12+3=');
    await page.getByRole('button', { name: 'Réglages' }).click();

    // The panel loads on demand: Escape closes it once it is open.
    const settings = page.getByRole('dialog', { name: 'Réglages' });

    await expect(settings).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(settings).toBeHidden();
    await getHeaderSignInButton(page).click();
    await expect(page.getByRole('dialog', { name: SIGN_IN_NAME })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(page.getByRole('status').first()).toBeVisible();

    expect(apiPaths).toEqual([]);
  });

  test('opens the sign-in dialog from the header, the focus on « Fermer »', async ({ page }) => {
    await page.goto('/');

    const signInButton = getHeaderSignInButton(page);

    await signInButton.click();

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Continuer avec Google' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Continuer avec GitHub' })).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
    await expect(signInButton).toBeFocused();
  });

  test('goes to the page of the service given by the Worker, noting the sign-in', async ({
    page,
    baseURL
  }) => {
    const servicePage = new URL(SERVICE_PAGE_PATH, baseURL).href;
    let signInBody: unknown = null;

    await page.route(`**${AUTH_PATHS.signIn}`, async route => {
      signInBody = route.request().postDataJSON();
      await route.fulfill({ json: { url: servicePage, redirect: false } });
    });
    await page.route(`**${SERVICE_PAGE_PATH}`, route =>
      route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>GitHub</title>' })
    );
    await page.goto('/');
    await getHeaderSignInButton(page).click();
    await page.getByRole('button', { name: 'Continuer avec GitHub' }).click();

    await expect(page).toHaveURL(servicePage);
    expect(signInBody).toMatchObject({ provider: 'github', disableRedirect: true });
    expect(await readSignedInFlag(page)).toBe('1');
  });

  test('finds the banner of a refused sign-in, the address cleaned', async ({ page }) => {
    await page.goto(REFUSED_SIGN_IN_ADDRESS);

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog.getByRole('alert')).toHaveText(
      "La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
    await expect(page).toHaveURL(/\/$/);
  });

  test('opens the privacy policy from the sign-in dialog', async ({ page }) => {
    await page.goto('/');
    await getHeaderSignInButton(page).click();
    await page.getByRole('link', { name: 'politique de confidentialité' }).click();

    await expect(page).toHaveURL(new RegExp(`${PRIVACY_PATH}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Politique de confidentialité' })
    ).toBeVisible();
  });

  test('finds the calculator and the sign-in dialog at « Mon compte »', async ({ page }) => {
    const apiPaths = recordApiRequests(page);

    await page.goto(ACCOUNT_PATH);

    await expect(page.getByRole('dialog', { name: SIGN_IN_NAME })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    expect(apiPaths).toEqual([]);
  });

  test('comes back to « Mon compte » once signed in from its dialog (#260)', async ({ page }) => {
    const signInBodies = recordSignInBodies(page);

    await page.goto(ACCOUNT_PATH);
    await page.getByRole('button', { name: 'Continuer avec GitHub' }).click();

    await expect(page).toHaveURL(new RegExp(`${SERVICE_PAGE_PATH}$`));
    expect(signInBodies).toEqual([
      expect.objectContaining({
        provider: 'github',
        callbackURL: ACCOUNT_PATH,
        errorCallbackURL: `${ACCOUNT_PATH}?connexion=github`
      })
    ]);
  });

  test('finds the calculator with the banner after a refusal from « Mon compte », and tries again towards it (#260)', async ({
    page
  }) => {
    const signInBodies = recordSignInBodies(page);

    await page.goto(REFUSED_ACCOUNT_SIGN_IN_ADDRESS);

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog.getByRole('alert')).toHaveText(
      "La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('main')).toBeVisible();

    await dialog.getByRole('button', { name: 'Continuer avec Google' }).click();

    await expect(page).toHaveURL(new RegExp(`${SERVICE_PAGE_PATH}$`));
    expect(signInBodies).toEqual([
      expect.objectContaining({ provider: 'google', callbackURL: ACCOUNT_PATH })
    ]);
  });

  test('stays on the calculator once the dialog of « Mon compte » closes (#260)', async ({
    page
  }) => {
    const signInBodies = recordSignInBodies(page);

    await page.goto(ACCOUNT_PATH);

    const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/$/);

    // « Se connecter » of the header leads back to the calculator, where it was pressed.
    await getHeaderSignInButton(page).click();
    await dialog.getByRole('button', { name: 'Continuer avec GitHub' }).click();

    await expect(page).toHaveURL(new RegExp(`${SERVICE_PAGE_PATH}$`));
    expect(signInBodies).toEqual([
      expect.objectContaining({ provider: 'github', callbackURL: '/' })
    ]);
  });
});

test.describe('a visitor whose browser refuses the local storage (#323)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('The operation is insecure.', 'SecurityError');
        }
      });
    });
  });

  test('is offered no sign-in, and told the sync is impossible', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));

    await page.goto('/');
    await page.keyboard.type('7+8=');

    await expect(page.getByText(NO_SYNC_FOOTER_TEXT, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: SIGN_IN_NAME })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('finds the calculator at « Mon compte », without the sign-in dialog', async ({ page }) => {
    await page.goto(ACCOUNT_PATH);

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(NO_SYNC_FOOTER_TEXT, { exact: true })).toBeVisible();
    // The dialog loads on demand: once nothing loads any more, it would have shown.
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

/**
 * Signs in, opens the calculator and types {@link TYPED_KEYS}, whose result shows. The browser has
 * offered its import already: typed before the sync starts, the calculation would be offered too,
 * in a dialog above the menu.
 */
const openWithResult = async (page: Page) => {
  await page.addInitScript(key => window.localStorage.setItem(key, '1'), IMPORT_OFFERED_KEY);
  await signInAsMockupUser(page);
  await page.goto('/');

  const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');

  await expect(result).toBeVisible();
  await page.keyboard.type(TYPED_KEYS);
  await expect(result).toHaveText(TYPED_RESULT);

  return {
    result,
    avatar: page.getByRole('button', { name: AVATAR_NAME }),
    menu: page.getByRole('menu', { name: AVATAR_NAME })
  };
};

test.describe('the account menu above the calculator (#458)', () => {
  test.use({ viewport: LAPTOP_VIEWPORT });

  for (const opening of MENU_OPENINGS) {
    test(`closes alone with Escape, opened ${opening.name}, then Escape clears`, async ({
      page
    }) => {
      const { result, avatar, menu } = await openWithResult(page);

      await opening.open(avatar);
      await expect(menu.getByRole('menuitem', { name: 'Mon compte' })).toBeFocused();

      await page.keyboard.press('Escape');

      await expect(menu).toBeHidden();
      await expect(avatar).toBeFocused();
      await expect(result).toHaveText(TYPED_RESULT);

      await page.keyboard.press('Escape');

      await expect(result).toHaveText('0');
    });
  }

  test('keeps every other key from the calculation and from the page', async ({ page }) => {
    const { result, avatar, menu } = await openWithResult(page);
    const historyPanel = page.getByRole('complementary', { name: 'Historique' });

    await avatar.click();
    await expect(menu).toBeVisible();

    for (const key of ['Backspace', '7', '+', 'h', '?']) {
      await page.keyboard.press(key);

      await expect(result, `the result after ${key}`).toHaveText(TYPED_RESULT);
      await expect(menu, `the menu after ${key}`).toBeVisible();
    }

    await expect(historyPanel).toBeVisible();
    // Settings load on demand: once nothing loads any more, they would have shown.
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('closes with Escape after a press on the name at its top', async ({ page }) => {
    const { result, avatar, menu } = await openWithResult(page);

    await avatar.click();
    await page.getByText(MOCKUP_SESSION.user.name, { exact: true }).click();
    await expect(menu.getByRole('menuitem', { name: 'Mon compte' })).not.toBeFocused();

    await page.keyboard.press('Escape');

    await expect(menu).toBeHidden();
    await expect(avatar).toBeFocused();
    await expect(result).toHaveText(TYPED_RESULT);
  });

  test('takes a held Escape for one press', async ({ page }) => {
    const { result, avatar, menu } = await openWithResult(page);

    await avatar.click();
    await expect(menu).toBeVisible();
    await holdEscape(page);

    await expect(menu).toBeHidden();
    await expect(result).toHaveText(TYPED_RESULT);
  });

  test('closes in the sheet of a phone before the sheet, then Escape clears', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS[0]);
    const { result, avatar, menu } = await openWithResult(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.getByRole('button', { name: 'Historique' }).click();
    await avatar.click();
    await expect(menu).toBeVisible();

    await page.keyboard.press('h');
    await expect(menu).toBeVisible();

    // Held, Escape closes the menu alone.
    await holdEscape(page);
    await expect(menu).toBeHidden();
    await expect(sheet).toBeVisible();
    await expect(avatar).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(result).toHaveText(TYPED_RESULT);

    await page.keyboard.press('Escape');
    await expect(result).toHaveText('0');
  });
});

test.describe('a signed-in user', () => {
  test('finds the avatar last of the tools, in place of « Se connecter »', async ({ page }) => {
    await signInAsMockupUser(page);
    await page.goto('/');

    const tools = page.getByRole('navigation', { name: 'Outils' });
    const avatar = tools.getByRole('button', { name: AVATAR_NAME });

    await expect(avatar).toBeVisible();
    await expect(tools.getByRole('button', { name: SIGN_IN_NAME })).toHaveCount(0);
    await expect(tools.getByRole('button').last()).toHaveAccessibleName(AVATAR_NAME);
  });

  test('moves in the menu with the arrows, Home and End, and leaves it with Escape', async ({
    page
  }) => {
    await signInAsMockupUser(page);
    await page.goto('/');

    const avatar = page.getByRole('button', { name: AVATAR_NAME });
    const menu = page.getByRole('menu', { name: AVATAR_NAME });
    const item = (name: string) => menu.getByRole('menuitem', { name });

    await avatar.focus();
    await page.keyboard.press('ArrowDown');
    await expect(item('Mon compte')).toBeFocused();
    await expect(avatar).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('ArrowDown');
    await expect(item('Raccourcis clavier')).toBeFocused();
    await page.keyboard.press('End');
    await expect(item('Se déconnecter')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(item('Mon compte')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(item('Se déconnecter')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(item('Mon compte')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(avatar).toBeFocused();
    await expect(avatar).toHaveAttribute('aria-expanded', 'false');

    await page.keyboard.press('ArrowUp');
    await expect(item('Se déconnecter')).toBeFocused();
  });

  test('closes the menu with Tab and goes on from the avatar', async ({ page }) => {
    await signInAsMockupUser(page);
    await page.goto('/');

    const avatar = page.getByRole('button', { name: AVATAR_NAME });

    await avatar.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Mon compte' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');

    await expect(page.getByRole('menu')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Historique' })).toBeFocused();
  });

  test('opens the shortcuts from the menu', async ({ page }) => {
    await signInAsMockupUser(page);
    await page.goto('/');
    await page.getByRole('button', { name: AVATAR_NAME }).click();
    await page.getByRole('menuitem', { name: 'Raccourcis clavier' }).click();

    await expect(page.getByRole('dialog', { name: 'Réglages' })).toBeVisible();
  });

  test('signs out from the menu', async ({ page }) => {
    const requests = await signInAsMockupUser(page);

    await page.goto('/');
    await page.getByRole('button', { name: AVATAR_NAME }).click();
    await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();

    await expect(getHeaderSignInButton(page)).toBeVisible();
    expect(requests.paths).toContain(AUTH_PATHS.signOut);
    expect(await readSignedInFlag(page)).toBeNull();
  });

  test('opens « Mon compte » from the menu, and comes back', async ({ page }) => {
    await signInAsMockupUser(page);
    await page.goto('/');
    await page.getByRole('button', { name: AVATAR_NAME }).click();
    await page.getByRole('menuitem', { name: 'Mon compte' }).click();

    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
    await expect(page).toHaveTitle('Mon compte | Calculatrice');

    const main = page.getByRole('main');

    await expect(main.getByRole('heading', { level: 1, name: 'Adam Issoufi' })).toBeVisible();
    await expect(main.getByText('adam@issoufi.fr · connecté avec Google')).toBeVisible();
    await expect(
      main.getByRole('textbox', { name: 'Prénom affiché dans les sessions' })
    ).toHaveValue('Adam');

    await main.getByRole('link', { name: 'Retour à la calculatrice' }).click();

    await expect(page.getByRole('region', { name: 'Calculatrice' })).toBeVisible();
    await expect(page.getByRole('button', { name: AVATAR_NAME })).toBeVisible();
  });

  test('changes the first name shown in the sessions', async ({ page }) => {
    const requests = await signInAsMockupUser(page);

    await page.goto(ACCOUNT_PATH);

    const field = page.getByRole('textbox', { name: 'Prénom affiché dans les sessions' });

    await field.fill('  Adamo  ');
    await field.press('Enter');

    await expect(page.getByText('Prénom enregistré')).toBeInViewport();
    expect(requests.bodies[AUTH_PATHS.updateUser]).toEqual({ displayName: 'Adamo' });
  });

  test('keeps an older first name over 30 characters until it is changed, then 30 at most', async ({
    page
  }) => {
    const requests = await signInAsMockupUser(page);

    // Registered after the routes of signInAsMockupUser, this one answers the session first.
    await page.route(`**${AUTH_PATHS.session}`, route =>
      route.fulfill({
        json: { ...MOCKUP_SESSION, user: { ...MOCKUP_SESSION.user, displayName: OLD_LONG_NAME } }
      })
    );
    await page.goto(ACCOUNT_PATH);

    const field = page.getByRole('textbox', { name: 'Prénom affiché dans les sessions' });

    await expect(field).toHaveValue(OLD_LONG_NAME);
    await expect(field).toHaveAttribute('maxlength', '30');

    await field.focus();
    await field.press('Tab');

    await expect(field).toHaveValue(OLD_LONG_NAME);

    await field.clear();
    await field.pressSequentially(TYPED_LONG_NAME);

    await expect(field).toHaveValue(KEPT_TYPED_NAME);

    await field.press('Enter');

    await expect(page.getByText('Prénom enregistré')).toBeInViewport();
    // A single change reached the Worker: leaving the field untouched sent none.
    expect(requests.paths.filter(route => route === AUTH_PATHS.updateUser)).toHaveLength(1);
    expect(requests.bodies[AUTH_PATHS.updateUser]).toEqual({
      displayName: KEPT_TYPED_NAME
    });
  });

  test('saves the export of the history, in the time zone of the browser', async ({ page }) => {
    await signInAsMockupUser(page);
    await page.goto(ACCOUNT_PATH);

    // A download leaves the routes of the page: the Worker of the preview answers it, which refuses
    // a session it never made, and the test reads what the page asked for.
    const download = page.waitForEvent('download');

    await page.getByRole('link', { name: 'Exporter mon historique (CSV)' }).click();

    const saved = await download;
    const timeZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);

    expect(saved.suggestedFilename()).toBe(EXPORT_FILE_NAME);
    expect(new URL(saved.url()).pathname).toBe('/api/history/export');
    expect(new URL(saved.url()).searchParams.get('tz')).toBe(timeZone);
    await expect(page.getByText(EXPORT_STARTED_TOAST, { exact: true })).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`${ACCOUNT_PATH}$`));
  });

  for (const viewport of PHONE_VIEWPORTS) {
    test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
      test.use({ viewport });

      test('shows the toast of the export on one line, beside its icon, inside the window (#363)', async ({
        page
      }) => {
        const toast = await showExportToast(page);
        const text = toast.locator('.toast__message');

        await expect(text).toHaveText(EXPORT_STARTED_TOAST);
        await expectToastInsideWindow({ toast, viewportWidth: viewport.width });
        expect(
          await text.evaluate(countLinesOfPart, EXPORT_STARTED_TOAST),
          'the text on one line'
        ).toBe(1);
      });

      test('wraps a text wider than the window on two lines beside its icon, never cut (#363)', async ({
        page
      }) => {
        const toast = await showExportToast(page);
        const text = toast.locator('.toast__message');

        // No toast of the app is wider than a phone any more: the test puts the former text of the
        // export in the shown toast, to check the rule of its style that wraps such a text.
        await text.evaluate((element, message) => {
          element.textContent = message;
        }, WIDER_THAN_PHONE_TOAST);

        await expect(text).toHaveText(WIDER_THAN_PHONE_TOAST);
        await expectToastInsideWindow({ toast, viewportWidth: viewport.width });
        expect(
          await text.evaluate(countLinesOfPart, WIDER_THAN_PHONE_TOAST),
          'the text on two lines'
        ).toBe(2);
        expect(
          await text.evaluate(countLinesOfPart, EXPORT_FILE_NAME),
          'the name of the file on one line'
        ).toBe(1);
      });
    });
  }

  test('signs out from « Mon compte », back to the calculator', async ({ page }) => {
    const requests = await signInAsMockupUser(page);

    await page.goto(ACCOUNT_PATH);
    await page.getByRole('main').getByRole('button', { name: 'Se déconnecter' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(getHeaderSignInButton(page)).toBeVisible();
    expect(requests.paths).toContain(AUTH_PATHS.signOut);
    expect(await readSignedInFlag(page)).toBeNull();
  });

  test('deletes the account once SUPPRIMER is typed', async ({ page }) => {
    const requests = await signInAsMockupUser(page);

    await page.goto(ACCOUNT_PATH);

    const main = page.getByRole('main');

    await main.getByRole('button', { name: 'Supprimer mon compte' }).click();

    const confirmation = main.getByRole('textbox', { name: 'Confirmation' });
    const askedButton = main.getByRole('button', { name: 'Supprimer mon compte' });
    const deleteButton = main.getByRole('button', { name: 'Supprimer définitivement' });

    await expect(confirmation).toBeFocused();
    await expect(main.getByRole('alert')).toHaveText(
      'Cette action est définitive. Tapez SUPPRIMER pour confirmer.'
    );
    await expect(askedButton).toHaveAttribute('aria-disabled', 'true');

    await confirmation.fill('SUPPRIME');
    await confirmation.press('Enter');
    await expect(askedButton).toHaveAttribute('aria-disabled', 'true');
    expect(requests.paths).not.toContain(AUTH_PATHS.deleteUser);

    await confirmation.fill('SUPPRIMER');
    await expect(deleteButton).toHaveAttribute('aria-disabled', 'false');
    await deleteButton.click();

    await expect(page).toHaveURL(/\/$/);
    await expect(getHeaderSignInButton(page)).toBeVisible();
    expect(requests.paths).toContain(AUTH_PATHS.deleteUser);
    expect(await readSignedInFlag(page)).toBeNull();
  });
});

test.describe('the privacy policy', () => {
  test('runs no script and links the calculator, « Mon compte » and the contact', async ({
    page
  }) => {
    const response = await page.goto(PRIVACY_PATH);

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle('Politique de confidentialité | Calculatrice');
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Retour à la calculatrice' })).toHaveAttribute(
      'href',
      '/'
    );
    await expect(page.getByRole('link', { name: 'Mon compte' })).toHaveAttribute(
      'href',
      ACCOUNT_PATH
    );
    await expect(page.getByRole('link', { name: 'contact@issoufi.fr' })).toHaveAttribute(
      'href',
      'mailto:contact@issoufi.fr'
    );
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'Sans compte',
      'Avec un compte',
      'Calculer à plusieurs',
      'Calculs partagés par lien',
      'Cookies',
      'Hébergement et durée',
      'Vos droits'
    ]);
  });

  test('names the data controller in « Vos droits », before the contact, with its date', async ({
    page
  }) => {
    const response = await page.goto(PRIVACY_PATH);
    const date = page.locator('.privacy-page__date time');

    expect(response?.status()).toBe(200);
    // The whole paragraph, so that the sentence stands between « Mon compte » and the contact, with
    // no postal address around it.
    await expect(page.getByRole('region', { name: 'Vos droits' }).locator('p')).toHaveText(
      'Vous pouvez exporter votre historique ou supprimer votre compte depuis Mon compte. ' +
        `${DATA_CONTROLLER_SENTENCE} Pour toute question : contact@issoufi.fr.`
    );
    // Nowhere else on the page.
    await expect(page.getByText(DATA_CONTROLLER_SENTENCE)).toHaveCount(1);
    await expect(date).toHaveAttribute('datetime', PRIVACY_UPDATE.datetime);
    await expect(date).toHaveText(PRIVACY_UPDATE.label);
  });

  test('names Google and GitHub, the only services of the sign-in, and never Facebook (#258)', async ({
    page
  }) => {
    await page.goto(PRIVACY_PATH);

    await expect(page.getByRole('region', { name: 'Avec un compte' }).locator('p')).toHaveText(
      "Nous gardons votre adresse e-mail, le prénom affiché dans les sessions, vos calculs, vos notes et, si vous l'activez, vos réglages. " +
        'Avec Google ou GitHub, nous ne récupérons que votre nom et votre adresse e-mail. ' +
        'Nous ne gardons ni votre photo de profil, ni votre adresse IP.'
    );
    await expect(page.getByText(/Facebook/)).toHaveCount(0);
  });

  test('says what an ended session keeps, for how long and why (#411)', async ({ page }) => {
    await page.goto(PRIVACY_PATH);

    // The duration comes from the code of the session, so that the page cannot drift from it.
    await expect(
      page.getByRole('region', { name: 'Calculer à plusieurs' }).locator('p')
    ).toHaveText(
      'Pendant une session, votre prénom, la position de votre curseur et vos touches sont transmis en direct aux autres participants. ' +
        `Quand la session est terminée, elle garde pendant ${CLOSED_SESSION_KEPT_HOURS} heures le prénom de son hôte, la raison et l'heure de sa fin, ` +
        "pour informer les invités qui arrivent en retard, ainsi que l'heure de sa dernière activité, puis tout est supprimé. " +
        "Rien d'autre n'y est conservé, ni les prénoms des invités, ni les calculs : " +
        "les calculs faits ensemble restent dans l'historique de chaque personne, sur son appareil ou dans son compte."
    );
  });

  test('links to the project, its source code, then its author, the last stop of Tab', async ({
    page
  }) => {
    await page.goto(PRIVACY_PATH);

    await checkFooterLinks(page);
  });

  for (const viewport of NARROW_VIEWPORTS) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });

      test('fits the width of the window', async ({ page }) => {
        await page.goto(PRIVACY_PATH);

        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

        expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
      });
    });
  }

  test('loads its stylesheet, with the fonts of the app', async ({ page }) => {
    await page.goto(PRIVACY_PATH);

    const title = page.getByRole('heading', { level: 1 });

    await expect(title).toHaveCSS('font-family', /Sora/);
    await expect(title).toHaveCSS('font-size', '32px');
  });
});
