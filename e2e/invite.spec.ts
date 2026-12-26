import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SESSION_SOCKET_PATTERN
} from './constants';
import { HOST_NAME_LABEL, INVITE_DIALOG_NAME } from './utils';

// This spec opens shared sessions from « Calculer à plusieurs » of the solo calculator (T10c,
// #236), through the Worker and its Durable Object, from several browser contexts, as people
// would: Inviter, the link that goes out, the presence in the header, the rights of the guests, a
// removal, a departure and the end of a session, on a desktop and on a phone.

/** A phone in portrait, as the Mobile and CollabMobile captures draw it. */
const PHONE_VIEWPORT = { width: 390, height: 844 };

/** A phone in landscape, as the Landscape capture draws it. */
const LANDSCAPE_VIEWPORT = { width: 844, height: 390 };

/** Size of the buttons of the header that show their icon alone: `hit-min`. */
const HIT_MIN = 44;

/** The laptop of the tests at 200 % zoom, its size halved in CSS pixels. */
const ZOOMED_VIEWPORT = NARROW_VIEWPORTS[1];

/** A color that draws nothing, as `getComputedStyle` writes it. */
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** Address of a session, `/s/<id>`, its identifier of 128 bits in base64url. */
const SESSION_PATH_PATTERN = /\/s\/[\w-]{22}$/;

/** The browser contexts that a test opened, closed after it. */
const contexts: BrowserContext[] = [];

/** Parameters of {@link openPage}. */
interface OpenPageParams {
  /** The browser of the test. */
  browser: Browser;
  /** Size of the window. @default the size of the project */
  viewport?: { width: number; height: number };
}

/** Opens the solo calculator in a new browser context, as another person, who may copy. */
const openPage = async ({ browser, viewport }: OpenPageParams) => {
  const context = await browser.newContext(viewport ? { viewport } : {});

  contexts.push(context);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();

  await page.goto('/');

  return page;
};

/** Inviter of a page. */
const getInvite = (page: Page) => page.getByRole('dialog', { name: INVITE_DIALOG_NAME });

/** The result of the calculator of a page. */
const getResult = (page: Page) =>
  page.getByRole('region', { name: CALCULATOR_NAME }).locator(RESULT_SELECTOR);

/** Opens Inviter from « Calculer à plusieurs », and creates the session as Adam with its link. */
const hostAsAdam = async (page: Page) => {
  await page.getByRole('button', { name: 'Calculer à plusieurs' }).click();

  const dialog = getInvite(page);

  await dialog.getByRole('textbox', { name: HOST_NAME_LABEL }).fill('Adam');
  await dialog.getByRole('button', { name: 'Copier le lien' }).click();
  await expect(page).toHaveURL(SESSION_PATH_PATTERN);
  await expect(page.getByText('En direct')).toBeVisible();

  return { dialog, link: await page.evaluate(() => navigator.clipboard.readText()) };
};

/** Parameters of {@link joinAs}. */
interface JoinAsParams {
  /** The page of the guest. */
  page: Page;
  /** The invitation link. */
  link: string;
  /** First name of the guest. */
  name: string;
}

/** Opens the invitation link and enters the session with a first name. */
const joinAs = async ({ page, link, name }: JoinAsParams) => {
  await page.goto(link);
  await page.getByRole('textbox', { name: 'Votre prénom' }).fill(name);
  await page.getByRole('button', { name: 'Rejoindre la session' }).click();
  await expect(page.getByText('En direct')).toBeVisible();
};

/** The avatars of the header, named together as one picture. */
const getPresence = (page: Page) => page.getByRole('img', { name: /^Participants :/ });

/**
 * Holds what the session sends to a page until the test lets it through, so that the page stays on
 * a session being created, « En direct » not shown yet, as on a slow network. What the page sends
 * goes to the session at once.
 *
 * @returns Lets through what was held, and what comes after.
 */
const holdSessionMessages = async (page: Page) => {
  const heldSends: (() => void)[] = [];
  let isHolding = true;

  await page.routeWebSocket(SESSION_SOCKET_PATTERN, socket => {
    socket.connectToServer().onMessage(message => {
      const send = () => socket.send(message);

      if (isHolding) {
        heldSends.push(send);
      } else {
        send();
      }
    });
  });

  return () => {
    isHolding = false;
    heldSends.splice(0).forEach(send => send());
  };
};

test.afterEach(async () => {
  await Promise.all(contexts.splice(0).map(context => context.close()));
});

test.describe('Inviter', () => {
  test('opens a session from « Calculer à plusieurs », which a second browser joins', async ({
    browser
  }) => {
    const adam = await openPage({ browser });

    await adam.getByRole('button', { name: 'Calculer à plusieurs' }).click();

    const dialog = getInvite(adam);
    const nameField = dialog.getByRole('textbox', { name: HOST_NAME_LABEL });
    const copyButton = dialog.getByRole('button', { name: 'Copier le lien' });

    await expect(nameField).toBeFocused();
    await expect(copyButton).toHaveAttribute('aria-disabled', 'true');

    // Without a first name, the link does not go out: the field says so and takes the focus. The
    // button stays pressable, aria-disabled only, which Playwright would wait on.
    await copyButton.click({ force: true });

    await expect(nameField).toHaveAttribute('aria-invalid', 'true');
    await expect(nameField).toBeFocused();
    await expect(adam).toHaveURL(/\/$/);

    await nameField.fill('Adam');
    await copyButton.click();

    await expect(dialog.getByText('Lien copié')).toBeVisible();
    await expect(adam).toHaveURL(SESSION_PATH_PATTERN);

    const link = await adam.evaluate(() => navigator.clipboard.readText());

    expect(link).toBe(adam.url());
    await expect(dialog.getByRole('textbox', { name: "Lien d'invitation" })).toHaveValue(link);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    await expect(dialog).toBeHidden();
    await expect(adam.getByRole('button', { name: 'Inviter', exact: true })).toBeFocused();
    await expect(adam.getByText('Votre session · 1 participant')).toBeVisible();
    await expect(getPresence(adam)).toHaveAccessibleName('Participants : vous');

    const karim = await openPage({ browser });

    await joinAs({ page: karim, link, name: 'Karim' });

    await expect(getPresence(adam)).toHaveAccessibleName('Participants : Karim, vous');
    await expect(adam.getByText('Votre session · 2 participants')).toBeVisible();
    await expect(getPresence(karim)).toHaveAccessibleName('Participants : Adam, vous');
    await expect(karim.getByText("Session d'Adam · 2 participants")).toBeVisible();

    await karim.locator('[data-key-id="digit-6"]').click();

    await expect(getResult(adam)).toHaveText('6');

    // The host changes the first name that the guests see.
    await adam.getByRole('button', { name: 'Inviter', exact: true }).click();
    await nameField.fill('Adama');
    await nameField.press('Enter');

    await expect(getPresence(karim)).toHaveAccessibleName('Participants : Adama, vous');
  });

  test('gives the session up when it closes before its link goes out', async ({ browser }) => {
    const adam = await openPage({ browser });
    const sockets: string[] = [];

    adam.on('websocket', socket => sockets.push(socket.url()));
    await adam.getByRole('button', { name: 'Calculer à plusieurs' }).click();
    await getInvite(adam).getByRole('textbox', { name: HOST_NAME_LABEL }).fill('Adam');
    await adam.keyboard.press('Escape');

    await expect(getInvite(adam)).toBeHidden();
    await expect(adam.getByRole('button', { name: 'Calculer à plusieurs' })).toBeFocused();
    await expect(adam).toHaveURL(/\/$/);
    expect(sockets).toEqual([]);
  });

  // Inviter that closes before the session runs gives the focus back to « Calculer à plusieurs »,
  // which « Inviter » replaces once the session runs: the focus goes with it (#351).
  for (const { layout, viewport, inviteName } of [
    { layout: 'a desktop', viewport: undefined, inviteName: 'Inviter' },
    { layout: 'a phone', viewport: PHONE_VIEWPORT, inviteName: "Inviter quelqu'un d'autre" }
  ]) {
    test(`gives the focus to « ${inviteName} » once the session runs, after it closed while the session was being created, on ${layout}`, async ({
      browser
    }) => {
      const adam = await openPage({ browser, viewport });
      const letSessionThrough = await holdSessionMessages(adam);
      const dialog = getInvite(adam);

      await adam.getByRole('button', { name: 'Calculer à plusieurs' }).click();
      await dialog.getByRole('textbox', { name: HOST_NAME_LABEL }).fill('Adam');
      await dialog.getByRole('button', { name: 'Copier le lien' }).click();
      await expect(adam).toHaveURL(SESSION_PATH_PATTERN);
      await dialog.getByRole('button', { name: 'Fermer' }).click();

      await expect(dialog).toBeHidden();
      await expect(adam.getByRole('button', { name: 'Calculer à plusieurs' })).toBeFocused();
      await expect(adam.getByText('En direct')).toBeHidden();

      letSessionThrough();

      await expect(adam.getByText('En direct')).toBeVisible();
      await expect(adam.getByRole('button', { name: inviteName, exact: true })).toBeFocused();
    });
  }

  test('lets the host let the guests watch, remove one and end the session after a confirmation', async ({
    browser
  }) => {
    const adam = await openPage({ browser });
    const { dialog, link } = await hostAsAdam(adam);
    const karim = await openPage({ browser });
    const sarah = await openPage({ browser });

    await joinAs({ page: karim, link, name: 'Karim' });
    await joinAs({ page: sarah, link, name: 'Sarah' });
    await expect(dialog.getByText('Participants · 3 sur 4')).toBeVisible();
    await expect(dialog.getByText('1 place libre')).toBeVisible();

    await dialog.getByRole('button', { name: 'Peuvent regarder' }).click();

    await expect(dialog.getByRole('button', { name: 'Peuvent regarder' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await karim.getByRole('button', { name: 'Inviter', exact: true }).click();

    const karimDialog = getInvite(karim);

    await expect(karimDialog.getByRole('listitem').filter({ hasText: 'Vous' })).toContainText(
      'Peut regarder'
    );
    await expect(karimDialog.getByRole('button', { name: 'Peuvent regarder' })).toHaveCount(0);
    await expect(karimDialog.getByRole('button', { name: /^Retirer/ })).toHaveCount(0);
    await karimDialog.getByRole('button', { name: 'Fermer' }).click();

    const karimKey = karim.locator('[data-key-id="digit-5"]');
    const readOnlyPill = karim.getByText('Lecture seule', { exact: true });

    await expect(readOnlyPill).toBeVisible();
    await expect(karimKey).toHaveAttribute('aria-disabled', 'true');
    await expect(adam.getByText('Lecture seule', { exact: true })).toHaveCount(0);

    // Playwright waits for a key that is not disabled, `aria-disabled` included.
    await karimKey.click({ force: true });
    await karim.keyboard.press('5');

    await expect(getResult(karim)).toHaveText('0');
    await expect(getResult(adam)).toHaveText('0');
    await expect(karim.getByText('Touche non prise en compte')).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Peuvent calculer' }).click();
    await expect(readOnlyPill).toHaveCount(0);
    await karimKey.click();
    await expect(getResult(adam)).toHaveText('5');

    await dialog.getByRole('button', { name: 'Peuvent regarder' }).click();
    await expect(readOnlyPill).toBeVisible();
    await expect(karimKey).toHaveAttribute('aria-disabled', 'true');

    await dialog.getByRole('button', { name: 'Retirer Sarah' }).click();

    await expect(dialog.getByText('Vous avez retiré Sarah de la session')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Retirer Karim' })).toBeFocused();
    await expect(sarah.getByRole('heading', { level: 1 })).toHaveText(
      'Adam vous a retiré de la session'
    );

    await dialog.getByRole('button', { name: 'Terminer la session pour tout le monde' }).click();

    await expect(dialog.getByRole('alert')).toHaveText(
      'Karim verra « Cette session est terminée ». Les calculs restent dans votre historique.'
    );
    await expect(dialog.getByRole('button', { name: 'Garder la session' })).toBeFocused();

    await dialog.getByRole('button', { name: 'Garder la session' }).click();

    await expect(
      dialog.getByRole('button', { name: 'Terminer la session pour tout le monde' })
    ).toBeFocused();

    await dialog.getByRole('button', { name: 'Terminer la session pour tout le monde' }).click();
    await dialog.getByRole('button', { name: 'Terminer', exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(adam).toHaveURL(/\/$/);
    await expect(adam.getByRole('button', { name: 'Calculer à plusieurs' })).toBeFocused();
    await expect(karim.getByRole('heading', { level: 1 })).toHaveText('Cette session est terminée');
  });

  test('tells the host when a guest leaves the session', async ({ browser }) => {
    const adam = await openPage({ browser });
    const { dialog, link } = await hostAsAdam(adam);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    const karim = await openPage({ browser });

    await joinAs({ page: karim, link, name: 'Karim' });
    await karim.getByRole('button', { name: 'Quitter la session' }).click();

    await expect(karim).toHaveURL(/\/$/);
    await expect(karim.getByRole('button', { name: 'Calculer à plusieurs' })).toBeVisible();
    await expect(adam.getByText('Karim a quitté la session')).toBeVisible();
    await expect(getPresence(adam)).toHaveAccessibleName('Participants : vous');
  });

  test('moves « Inviter » and « Quitter » under the keys of a phone, as CollabMobile draws them', async ({
    browser
  }) => {
    const adam = await openPage({ browser, viewport: PHONE_VIEWPORT });
    const { dialog } = await hostAsAdam(adam);
    const dialogBox = await dialog.boundingBox();

    expect(dialogBox?.x).toBeGreaterThanOrEqual(0);
    expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(PHONE_VIEWPORT.width);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    const footer = adam.getByRole('contentinfo');
    const inviteAnother = footer.getByRole('button', { name: "Inviter quelqu'un d'autre" });

    // The header hides « Inviter », so the focus goes to the invitation under the keys.
    await expect(inviteAnother).toBeFocused();
    await expect(adam.getByRole('button', { name: 'Inviter', exact: true })).toBeHidden();
    await expect(adam.getByRole('button', { name: 'Réglages' })).toBeHidden();
    await expect(adam.getByText('Votre session · 1 participant')).toBeHidden();
    await expect(adam.getByText('En direct')).toBeVisible();
    await expect(getPresence(adam)).toBeVisible();

    const lastKeyBottom = await adam
      .locator('[data-key-id="equals"]')
      .evaluate(key => key.getBoundingClientRect().bottom);

    for (const name of ['Quitter la session', "Inviter quelqu'un d'autre"]) {
      const box = await footer.getByRole('button', { name }).boundingBox();

      expect(box?.height, name).toBeGreaterThanOrEqual(HIT_MIN);
      expect(box?.y, name).toBeGreaterThanOrEqual(lastKeyBottom);
    }

    await inviteAnother.click();
    await expect(dialog).toBeVisible();
    await adam.keyboard.press('Escape');

    await expect(inviteAnother).toBeFocused();
    expect(await adam.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      PHONE_VIEWPORT.width
    );
  });

  test('keeps « Inviter » and « Quitter la session » as icons in the header in landscape', async ({
    browser
  }) => {
    const adam = await openPage({ browser, viewport: LANDSCAPE_VIEWPORT });
    const { dialog } = await hostAsAdam(adam);

    await dialog.getByRole('button', { name: 'Fermer' }).click();

    for (const name of ['Inviter', 'Quitter la session']) {
      const box = await adam
        .getByRole('banner')
        .getByRole('button', { name, exact: true })
        .boundingBox();

      expect(box, name).toMatchObject({ width: HIT_MIN, height: HIT_MIN });
    }

    await expect(
      adam.getByRole('contentinfo').getByRole('button', { name: "Inviter quelqu'un d'autre" })
    ).toBeHidden();
    expect(
      await adam.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight
      ])
    ).toEqual([LANDSCAPE_VIEWPORT.width, LANDSCAPE_VIEWPORT.height]);
  });

  test('keeps the edges of Inviter, its rule, its choice and its warning in forced colors', async ({
    browser
  }) => {
    const adam = await openPage({ browser });

    await adam.emulateMedia({ forcedColors: 'active' });
    await adam.getByRole('button', { name: 'Calculer à plusieurs' }).click();

    const dialog = getInvite(adam);
    const nameField = dialog.getByRole('textbox', { name: HOST_NAME_LABEL });

    await dialog.getByRole('button', { name: 'Copier le lien' }).click({ force: true });

    await expect(nameField).toHaveAttribute('aria-invalid', 'true');
    await expect(nameField).toHaveCSS('outline-style', 'solid');
    await expect(dialog).toHaveCSS('outline-style', 'solid');
    await expect(dialog.locator('.invite__rule')).not.toHaveCSS('background-color', TRANSPARENT);
    await expect(dialog.locator('.participant-list__seat').first()).toHaveCSS(
      'outline-style',
      'solid'
    );
    await expect(dialog.getByRole('button', { name: 'Peuvent calculer' })).toHaveCSS(
      'forced-color-adjust',
      'none'
    );

    await nameField.fill('Adam');
    await dialog.getByRole('button', { name: 'Copier le lien' }).click();

    const endButton = dialog.getByRole('button', {
      name: 'Terminer la session pour tout le monde'
    });

    await expect(endButton).toHaveCSS('outline-style', 'solid');
    await expect(endButton).not.toHaveCSS('outline-color', TRANSPARENT);

    await endButton.click();

    await expect(dialog.getByRole('alert')).toHaveCSS('outline-style', 'solid');
  });

  test('scrolls Inviter at 200 % zoom, each of its buttons within reach', async ({ browser }) => {
    const adam = await openPage({ browser, viewport: ZOOMED_VIEWPORT });
    const { dialog } = await hostAsAdam(adam);
    const dialogBox = await dialog.boundingBox();

    expect(dialogBox?.x).toBeGreaterThanOrEqual(0);
    expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(
      ZOOMED_VIEWPORT.width
    );
    expect((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0)).toBeLessThanOrEqual(
      ZOOMED_VIEWPORT.height
    );

    for (const name of ['Fermer', 'Copier le lien', 'Terminer la session pour tout le monde']) {
      const button = dialog.getByRole('button', { name });

      await button.scrollIntoViewIfNeeded();
      await expect(button, name).toBeInViewport({ ratio: 1 });
    }

    expect(await adam.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      ZOOMED_VIEWPORT.width
    );
  });
});
