import { expect, test, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  EMPTY_SESSION_CALCULATOR,
  RESULT_SELECTOR,
  SESSION_ADDRESS,
  SESSION_CHUNK_PATTERN,
  SESSION_GUEST,
  SESSION_HOST,
  SESSION_SELF,
  SESSION_WELCOME
} from './constants';
import { answerAsRunningSession, routeSession, type FakeSession } from './utils';

// This spec opens the screens of a shared session (T10b) at an invitation link, with a fake
// session that the test drives: Connecting, slow or cancelled, « Rejoindre », the shared
// calculator with the keys of the others and the refused keys, a dropped connection and its
// reconnection, and the pages of the errors. `session.spec.ts` runs the real Durable Object.

/** The participants of the session that the page enters. */
const PARTICIPANTS = [SESSION_HOST, SESSION_GUEST];

/** The calculator of the session, its entry at a value. */
const calculatorAt = (entry: string) => ({
  ...EMPTY_SESSION_CALCULATOR,
  engine: { ...EMPTY_SESSION_CALCULATOR.engine, entry }
});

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

/** The last message of a type that the page sent. */
const lastRequestOf = ({ session, type }: { session: FakeSession; type: string }) =>
  session.requests.filter(request => request.type === type).at(-1);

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

    session.send({ ...SESSION_WELCOME, calculator: calculatorAt('42') });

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
      calculator: calculatorAt('74'),
      key: 'digit-4',
      by: SESSION_GUEST.id
    });
    session.send({
      type: 'state',
      calculator: calculatorAt('74'),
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

  test('goes on alone when the connection drops, then takes the session back', async ({ page }) => {
    const session = await routeSession({ page, answer: answerAsRunningSession });

    await enterAsKarim(page);
    await session.drop();

    await expect(page.getByText('Hors ligne')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveText(
      'Connexion perdue. Vos calculs continuent sur cet appareil.'
    );

    await page.getByRole('button', { name: 'Réessayer' }).click();

    await expect(page.getByText('Reconnecté · écran de la session repris')).toBeVisible();
    await expect(page.getByText('Hors ligne')).toBeHidden();
    await expect(page.getByRole('alert')).toBeHidden();
    expect(session.connectionCount()).toBe(2);
    expect(lastRequestOf({ session, type: 'hello' })).toMatchObject({ intent: 'resume' });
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
