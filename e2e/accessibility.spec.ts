import { expect, test } from '@playwright/test';
import {
  ACCOUNT_PATH,
  AUTH_PATHS,
  AVATAR_NAME,
  BP_COMPACT,
  BP_SHORT,
  CALCULATOR_NAME,
  ENGLISH_LOCALE,
  FRENCH_LOCALE,
  HISTORY_API_PATH,
  IMPORT_DEVICE_ENTRIES,
  IMPORT_DIALOG_NAME,
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  NOT_FOUND_PATH,
  ENGLISH_PRIVACY_PATH,
  PRIVACY_PATH,
  SERVICE_UNAVAILABLE_PATH,
  SESSION_ADDRESS,
  SESSION_GUEST,
  SESSION_HISTORY_ENTRIES,
  SETTINGS_NAME,
  SIGN_IN_NAME,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  VIEWPORTS
} from './constants';
import { readViolations } from './screen-reader';
import {
  HOST_NAME_LABEL,
  INVITE_DIALOG_NAME,
  answerAsHostedSession,
  answerAsRunningSession,
  answerAsWatchedSession,
  buildSessionCalculator,
  buildSessionResult,
  createSessionAsAdam,
  getDemoGuide,
  holdsChip,
  openDemoFromInviter,
  openSettingsPanel,
  openShareDialog,
  routeSession,
  seedHistoryEntries,
  signInAsMockupUser,
  stubSystemShare,
  waitForStableLayout
} from './utils';

// The calculator, the error pages as `vite preview` serves them (see `not-found.spec.ts`) and the
// privacy policy. Each has a layout of its own for a phone in landscape.
const PAGES = [
  {
    name: 'the calculator',
    route: '/',
    readyRole: 'status',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the not found page',
    route: NOT_FOUND_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the page of a service unavailable',
    route: SERVICE_UNAVAILABLE_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the privacy policy',
    route: PRIVACY_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  },
  {
    name: 'the privacy policy in English',
    route: ENGLISH_PRIVACY_PATH,
    readyRole: 'heading',
    viewports: [...VIEWPORTS, LANDSCAPE_VIEWPORT]
  }
] as const;

for (const { name, route, readyRole, viewports } of PAGES) {
  for (const viewport of viewports) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport });

      test(`${name} has no axe violation`, async ({ page }) => {
        await page.goto(route);
        await expect(page.getByRole(readyRole).first()).toBeVisible();

        expect(await readViolations(page), `the axe violations of ${route}`).toEqual([]);
      });
    });
  }
}

// The card of a calculation received by link, with its note, above the body.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the card of a shared calculation has no axe violation', async ({ page }) => {
      await page.goto(SHARED_VAT_ADDRESS);
      await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the card').toEqual([]);
    });
  });
}

// The Share dialog of a calculation with its note, all its actions shown, « Partager… » included.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the Share dialog has no axe violation', async ({ page }) => {
      await stubSystemShare(page);
      const { dialog } = await openShareDialog(page);

      await expect(dialog.getByRole('button', { name: 'Partager…' })).toBeVisible();
      expect(await readViolations(page), 'the axe violations of the dialog').toEqual([]);
    });
  });
}

// The Settings panel, in each language: a modal where the history is a panel beside the body, a sheet
// elsewhere.
for (const { locale, name } of [
  { locale: FRENCH_LOCALE, name: SETTINGS_NAME },
  { locale: ENGLISH_LOCALE, name: 'Settings' }
]) {
  for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
    test.describe(`in ${locale}, at ${viewport.width}x${viewport.height}`, () => {
      test.use({ locale, viewport });

      test('the Settings panel has no axe violation', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('status').first()).toBeVisible();
        await openSettingsPanel(page, name);

        expect(await readViolations(page), 'the axe violations of the panel').toEqual([]);
      });
    });
  }
}

// The explanation of the order of the operations (#413): its button on the screen, at rest then after
// a surprising result, and the explanation, a panel in place of the history or a sheet elsewhere.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the explanation of a result has no axe violation', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Calcul de gauche à droite' })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the button at rest').toEqual([]);

      await page.keyboard.type('2+3*4=');
      const button = page.getByRole('button', { name: 'Pourquoi ce résultat ?' });
      await expect(button).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the button').toEqual([]);

      await button.click();
      await expect(page.getByRole('heading', { name: 'Pourquoi 20 ?' })).toBeVisible();
      await waitForStableLayout(page);

      expect(await readViolations(page), 'the axe violations of the explanation').toEqual([]);
    });
  });
}

// The history with calculations, a pinned one and a selected row showing its actions: in the panel
// beside the body where the window is wide and high enough, in the sheet elsewhere.
for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the history has no axe violation', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();
      await page.keyboard.type('12+3=');
      await page.keyboard.type('48*3+12=');

      const historyButton = page.getByRole('button', { name: 'Historique' });
      const opensSheet = (await historyButton.getAttribute('aria-pressed')) === 'false';
      if (opensSheet) {
        await historyButton.click();
      }
      const history = opensSheet
        ? page.getByRole('dialog', { name: 'Historique' })
        : page.getByRole('complementary', { name: 'Historique' });
      await history.getByRole('button', { expanded: false }).first().click();
      await history.getByRole('button', { name: 'Épingler' }).click();
      await expect(history.getByRole('heading', { level: 3 }).first()).toHaveText('Épinglés');

      expect(await readViolations(page), 'the axe violations of the history').toEqual([]);
    });

    // The chip under the result, the field of the note, then the note under the result: where the
    // screen holds the chip.
    test('the note of a calculation has no axe violation', async ({ page }) => {
      test.skip(!holdsChip(viewport), 'the screen holds no chip at this size');
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();
      await page.keyboard.type('12+3=');
      const chip = page.getByRole('button', { name: 'Ajouter une note' });
      await expect(chip).toBeVisible();
      const withChip = await readViolations(page);

      await chip.click();
      await expect(page.getByRole('textbox', { name: 'Note du calcul' })).toBeFocused();
      const withField = await readViolations(page);

      await page.keyboard.type('TVA facture');
      await page.keyboard.press('Enter');
      // The sheet of a phone covers the screen; Escape on the panel would clear the calculator.
      const sheet = page.getByRole('dialog', { name: 'Historique' });
      if (await sheet.isVisible()) {
        await page.keyboard.press('Escape');
      }
      await expect(
        page.getByRole('region', { name: 'Calculatrice' }).getByText('TVA facture')
      ).toBeVisible();
      const withNote = await readViolations(page);

      expect({ withChip, withField, withNote }).toEqual({
        withChip: [],
        withField: [],
        withNote: []
      });
    });
  });
}

// The history with calculations of a shared session, each row with the initial of who pressed `=`:
// a guest's, filled with their color, and the one of this browser, outlined.
for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the history of a shared session has no axe violation', async ({ page }) => {
      await seedHistoryEntries({ page, entries: SESSION_HISTORY_ENTRIES });
      await page.goto('/');

      const historyButton = page.getByRole('button', { name: 'Historique' });

      await expect(historyButton).toBeVisible();
      if ((await historyButton.getAttribute('aria-pressed')) === 'false') {
        await historyButton.click();
      }
      await expect(page.locator('.history-row .e-avatar')).toHaveCount(2);

      expect(await readViolations(page), 'the axe violations of the history').toEqual([]);
    });
  });
}

/** The text of Connecting once the connection is slow. */
const SLOW_CONNECTION_TEXT = "Ça prend plus de temps que d'habitude. Votre connexion semble lente.";

// The screens of a shared session at its invitation link, with a fake session: « Rejoindre »,
// Connecting once slow, the page of the sessions unavailable with its two buttons, and the shared
// calculator once its connection dropped, with its pill and its banner.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('« Rejoindre » has no axe violation', async ({ page }) => {
      await routeSession({ page, answer: answerAsRunningSession });
      await page.goto(SESSION_ADDRESS);
      await expect(page.getByRole('textbox', { name: 'Votre prénom' })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of « Rejoindre »').toEqual([]);
    });

    test('a slow Connecting has no axe violation', async ({ page }) => {
      await routeSession({ page });
      await page.goto(SESSION_ADDRESS);
      await expect(page.getByText(SLOW_CONNECTION_TEXT)).toBeVisible();

      expect(await readViolations(page), 'the axe violations of Connecting').toEqual([]);
    });

    test('the page of the sessions unavailable has no axe violation', async ({ page }) => {
      await routeSession({
        page,
        answer: () => [{ type: 'closed', reason: 'unavailable', retryAt: Date.UTC(2026, 11, 9) }]
      });
      await page.goto(SESSION_ADDRESS);
      await expect(page.getByRole('button', { name: 'Réessayer' })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of ErrorSession').toEqual([]);
    });

    test('the shared calculator with a dropped connection has no axe violation', async ({
      page
    }) => {
      const session = await routeSession({ page, answer: answerAsRunningSession });

      await page.goto(SESSION_ADDRESS);
      await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
      await page.getByRole('button', { name: 'Rejoindre la session' }).click();
      await expect(page.getByRole('region', { name: 'Calculatrice' })).toBeVisible();
      await session.drop();
      await expect(page.getByRole('alert')).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the banner').toEqual([]);
    });
  });
}

// Inviter and the shared calculator, in each layout: Inviter before the session exists, then for
// its host with a guest, « Retirer » and the confirmation of the end; the shared calculator of a
// guest, with its pill, its summary and its avatars, then the Inviter of that guest; and the
// demonstration that Inviter opens for a visitor alone.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('Inviter has no axe violation, before the session exists and for its host', async ({
      page
    }) => {
      await routeSession({ page, answer: answerAsHostedSession });
      await page.goto('/');
      await page.getByRole('button', { name: 'Calculer à plusieurs' }).click();

      const dialog = page.getByRole('dialog', { name: INVITE_DIALOG_NAME });

      await expect(dialog).toBeVisible();

      expect(await readViolations(page), 'the axe violations of a new Inviter').toEqual([]);

      await dialog.getByRole('textbox', { name: HOST_NAME_LABEL }).fill('Adam');
      await dialog.getByRole('textbox', { name: HOST_NAME_LABEL }).press('Enter');
      await expect(dialog.getByRole('button', { name: 'Retirer Sarah' })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the Inviter of a host').toEqual([]);

      await dialog.getByRole('button', { name: 'Terminer la session pour tout le monde' }).click();
      await expect(dialog.getByRole('alert')).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the end').toEqual([]);
    });

    test('the demonstration of a session has no axe violation, at its start and its end', async ({
      page
    }) => {
      await page.goto('/');
      await openDemoFromInviter(page);

      expect(await readViolations(page), 'the axe violations of its start').toEqual([]);

      const nextButton = getDemoGuide(page).getByRole('button', { name: 'Suivant' });

      while (await nextButton.isVisible()) {
        await nextButton.click();
      }

      await expect(getDemoGuide(page).getByRole('button', { name: 'Revoir' })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of its end').toEqual([]);
    });

    test('the shared calculator of a guest who may only watch has no axe violation', async ({
      page
    }) => {
      await routeSession({ page, answer: answerAsWatchedSession });
      await page.goto(SESSION_ADDRESS);
      await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
      await page.getByRole('button', { name: 'Rejoindre la session' }).click();
      await expect(page.getByText('Lecture seule', { exact: true })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the inactive keys').toEqual([]);
    });

    test('the shared calculator of a guest and their Inviter have no axe violation', async ({
      page
    }) => {
      await routeSession({ page, answer: answerAsRunningSession });
      await page.goto(SESSION_ADDRESS);
      await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
      await page.getByRole('button', { name: 'Rejoindre la session' }).click();
      await expect(page.getByRole('region', { name: 'Calculatrice' })).toBeVisible();
      await expect(page.getByText('En direct')).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the shared calculator').toEqual([]);

      await page
        .getByRole('button', { name: /^Inviter/ })
        .filter({ visible: true })
        .click();
      await expect(page.getByRole('dialog', { name: INVITE_DIALOG_NAME })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the Inviter of a guest').toEqual(
        []
      );
    });
  });
}

/**
 * `dur-release` while axe runs, which times how long a key pressed by another participant stays
 * lit: axe waits on timers, which a stopped clock would hold.
 */
const LIT_KEY_DURATION = '60s';

// The shared calculator of a host while Sarah plays, in each layout: the author of her last key,
// her initial on that key, kept lit while axe runs, then her cursor, and, where the panel shows,
// « Historique de la session » with her result. Every part of them is hidden from screen readers,
// which hear the calculations from the screen and the history.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the shared calculator while a guest plays has no axe violation', async ({ page }) => {
      const session = await routeSession({ page, answer: answerAsHostedSession });

      await page.goto('/');
      await page.evaluate(
        duration => document.documentElement.style.setProperty('--dur-release', duration),
        LIT_KEY_DURATION
      );
      await (await createSessionAsAdam(page)).getByRole('button', { name: 'Fermer' }).click();
      session.send(
        buildSessionResult({
          operands: ['35', '4'],
          operator: '*',
          result: '140',
          by: SESSION_GUEST.id
        })
      );
      session.send({
        type: 'state',
        calculator: buildSessionCalculator('8'),
        key: 'digit-8',
        by: SESSION_GUEST.id
      });
      await expect(page.locator('.key-author')).toHaveText('SSarah');
      await expect(page.locator('.e-key__peer-initial')).toHaveText('S');

      expect(await readViolations(page), 'the axe violations of a key of a guest').toEqual([]);
      await expect(page.locator('.e-key__peer-initial'), 'the initial, axe done').toHaveCount(1);

      session.send({
        type: 'cursor',
        participantId: SESSION_GUEST.id,
        position: { x: 0.5, y: 0.5 }
      });
      await expect(page.locator('.e-cursor')).toHaveText('Sarah');

      expect(await readViolations(page), 'the axe violations of a cursor').toEqual([]);
    });
  });
}

// The sign-in dialog, with the banner of a refused sign-in, as a sign-in refused on GitHub opens it.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the sign-in dialog has no axe violation', async ({ page }) => {
      await page.goto('/?connexion=github&error=access_denied');
      await expect(
        page.getByRole('dialog', { name: SIGN_IN_NAME }).getByRole('alert')
      ).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the dialog').toEqual([]);
    });
  });
}

// The account menu of a signed-in user: under the avatar of the header, or above the avatar of the
// history sheet on a phone, where the header leaves the account to the sheet.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the account menu has no axe violation', async ({ page }) => {
      await signInAsMockupUser(page);
      await page.goto('/');
      await expect(page.getByRole('status').first()).toBeVisible();

      // The layout of a phone, upright or in landscape, as COMPACT_LAYOUT_QUERY of the app.
      const isCompact = viewport.width <= BP_COMPACT || viewport.height <= BP_SHORT;

      if (isCompact) {
        await page.getByRole('button', { name: 'Historique' }).click();
      }

      const place = isCompact
        ? page.getByRole('dialog', { name: 'Historique' })
        : page.getByRole('banner');

      await place.getByRole('button', { name: AVATAR_NAME }).click();
      await expect(page.getByRole('menu', { name: AVATAR_NAME })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the menu').toEqual([]);
    });
  });
}

// The import of the history of the device at the first sign-in: the question, then the banner of
// the calculations imported.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the import of the history has no axe violation', async ({ page }) => {
      await seedHistoryEntries({ page, entries: IMPORT_DEVICE_ENTRIES });
      await signInAsMockupUser(page);
      await page.goto('/');

      const dialog = page.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

      await expect(dialog.getByRole('listitem')).toHaveCount(3);
      const asked = await readViolations(page);

      await dialog.getByRole('button', { name: 'Ajouter à mon compte' }).click();
      await expect(dialog.getByRole('button', { name: 'Ouvrir la calculatrice' })).toBeFocused();
      const imported = await readViolations(page);

      expect({ asked, imported }).toEqual({ asked: [], imported: [] });
    });
  });
}

// The loading states of an account (mockup Loading): the history of the account at its first
// load, then the header while the app asks the Worker for the session, each request unanswered.
for (const viewport of VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('the history of an account that loads has no axe violation', async ({ page }) => {
      await signInAsMockupUser(page);
      await page.route(`**${HISTORY_API_PATH}**`, () => undefined);
      await page.goto('/');
      await expect(page.getByRole('region', { name: CALCULATOR_NAME })).toBeVisible();

      // The button of a closed panel or of the sheet reads as not pressed.
      const historyButton = page.getByRole('button', { name: 'Historique' });
      const opensSheet = (await historyButton.getAttribute('aria-pressed')) === 'false';

      if (opensSheet) {
        await historyButton.click();
      }

      await expect(page.locator('.history-skeleton')).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the history').toEqual([]);
    });

    test('the header of an account whose session is checked has no axe violation', async ({
      page
    }) => {
      await signInAsMockupUser(page);
      await page.route(`**${AUTH_PATHS.session}`, () => undefined);
      await page.goto('/');
      await expect(page.getByRole('region', { name: CALCULATOR_NAME })).toBeVisible();

      expect(await readViolations(page), 'the axe violations of the header').toEqual([]);
    });
  });
}

// « Mon compte », the deletion of the account asked, its field of confirmation shown.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('« Mon compte » has no axe violation', async ({ page }) => {
      await signInAsMockupUser(page);
      await page.goto(ACCOUNT_PATH);

      const main = page.getByRole('main');

      await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
      const atFirst = await readViolations(page);

      await main.getByRole('button', { name: 'Supprimer mon compte' }).click();
      await expect(main.getByRole('textbox', { name: 'Confirmation' })).toBeFocused();
      const withConfirmation = await readViolations(page);

      expect({ atFirst, withConfirmation }).toEqual({ atFirst: [], withConfirmation: [] });
    });
  });
}
