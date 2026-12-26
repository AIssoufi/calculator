import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../app/testUtils';
import { sessionCheckStarted, sessionChecked } from '../../account/accountSlice';
import { refuseLocalStorage, TEST_USER } from '../../account/testUtils';
import type { AccountUser } from '../../account/types';
import { pressDigit, pressEquals, pressOperator } from '../../calculator/calculatorSlice';
import { chooseEffectsSetting } from '../../effects/effectsSlice';
import { stubMatchMedia } from '../../effects/testUtils';
import { prepareExplanationButton } from '../../explanation/testUtils';
import { createSessionController } from '../client/controller';
import {
  EMPTY_CALCULATOR,
  FakeSocket,
  HOST,
  OWN,
  OWN_ID,
  SESSION_ID,
  buildParticipant,
  createFakeController,
  createSeatStorage
} from '../client/testUtils';
import type { SessionView } from '../client/types';
import { SessionPage } from './SessionPage';

prepareExplanationButton();

/** The view of the shared calculator, online, this browser a guest of Adam. */
const LIVE_VIEW = {
  screen: 'live',
  connection: 'online',
  retryAt: null,
  sessionId: SESSION_ID,
  participants: [HOST, OWN],
  you: OWN_ID,
  guestRole: 'calculate',
  lastKeyBy: null,
  joinedAt: 0
} as const satisfies SessionView;

/** The view of a session that this browser prepares as its host. */
const HOSTING_VIEW = {
  screen: 'hosting',
  sessionId: SESSION_ID,
  guestRole: 'calculate',
  isCreating: false
} as const satisfies SessionView;

/** Adam, hosting the session of {@link LIVE_VIEW}. */
const HOST_VIEW = { ...LIVE_VIEW, you: HOST.id } as const satisfies SessionView;

/** Karim, signed in, the guest who opens the invitation. */
const SIGNED_IN_KARIM: AccountUser = { ...TEST_USER, name: 'Karim Ben', displayName: 'Karim' };

/** Label of the field of the first name of the host in Inviter. */
const HOST_NAME_LABEL = 'Votre prénom, vu par les invités';

/** Renders the page on a fake client showing a view, maybe from « Calculer à plusieurs ». */
const renderPage = (view: SessionView, { startsHosting = false } = {}) => {
  const fake = createFakeController(view);
  const rendered = renderWithStore({
    ui: <SessionPage startsHosting={startsHosting} createController={() => fake.controller} />
  });

  return { ...rendered, ...fake };
};

/** Inviter, open. */
const getInvite = () => screen.getByRole('dialog', { name: 'Calculer à plusieurs' });

describe('SessionPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows Connecting while it looks at the session', () => {
    renderPage({ screen: 'connecting', hostName: null, isSlow: false, isPeeking: true });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Connexion à la session…');
    expect(screen.queryByRole('group', { name: 'Calculatrice' })).toBeNull();
  });

  it('gives Connecting up for the solo calculator, or cancels', async () => {
    const { user, controller } = renderPage({
      screen: 'connecting',
      hostName: 'Adam',
      isSlow: true,
      isPeeking: false
    });

    await user.click(screen.getByRole('link', { name: 'Calculer seul en attendant' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(controller.leave).toHaveBeenCalledOnce();
    expect(controller.cancel).toHaveBeenCalledOnce();
  });

  it('enters with the first name of « Rejoindre »', async () => {
    const { user, controller } = renderPage({ screen: 'join', participants: [HOST] });

    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim{Enter}');

    expect(controller.join).toHaveBeenCalledWith('Karim');
  });

  it("opens the sign-in dialog from « Me connecter d'abord » of a visitor, then gives the focus back", async () => {
    const { user } = renderPage({ screen: 'join', participants: [HOST] });
    const signIn = screen.getByRole('button', { name: "Me connecter d'abord" });

    await user.click(signIn);

    const dialog = await screen.findByRole('dialog', { name: 'Se connecter' });

    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(signIn).toHaveFocus();
  });

  it("offers no « Me connecter d'abord » in a browser that refuses the storage (#323)", async () => {
    refuseLocalStorage();
    const { user, controller } = renderPage({ screen: 'join', participants: [HOST] });

    expect(screen.queryByRole('button', { name: "Me connecter d'abord" })).toBeNull();

    await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim{Enter}');

    expect(controller.join).toHaveBeenCalledWith('Karim');
  });

  it("proposes the first name of the account on « Rejoindre », without « Me connecter d'abord »", async () => {
    const { user, controller, store } = renderPage({ screen: 'join', participants: [HOST] });

    act(() => {
      store.dispatch(sessionChecked(SIGNED_IN_KARIM));
    });

    expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('Karim');
    expect(screen.queryByRole('button', { name: "Me connecter d'abord" })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Rejoindre la session' }));

    expect(controller.join).toHaveBeenCalledWith('Karim');
  });

  it("hides « Me connecter d'abord » while the app asks the Worker whether the person signed in", () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {}))
    );

    const { store } = renderPage({ screen: 'join', participants: [HOST] });

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(screen.queryByRole('button', { name: "Me connecter d'abord" })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Votre prénom' })).toHaveValue('');
  });

  it('drives the three buttons of the page of an error', async () => {
    const { user, controller, show } = renderPage({
      screen: 'closed',
      reason: 'ended',
      hostName: 'Adam',
      retryAt: null
    });

    await user.click(screen.getByRole('link', { name: 'Ouvrir la calculatrice' }));
    await user.click(screen.getByRole('link', { name: 'Voir mon historique' }));
    act(() => show({ screen: 'closed', reason: 'full', hostName: null, retryAt: null }));
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(controller.leave).toHaveBeenNthCalledWith(1);
    expect(controller.leave).toHaveBeenNthCalledWith(2, { opensHistory: true });
    expect(controller.retry).toHaveBeenCalledOnce();
  });

  it('shows the shared calculator with « En direct » and no banner while the connection is up', () => {
    const { container } = renderPage(LIVE_VIEW);

    expect(container.querySelector('.app')).not.toBeNull();
    expect(screen.getByText('En direct')).toHaveClass('e-pill--live');
    expect(screen.getByText("Session d'Adam · 2 participants")).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('draws the cursors of the others over the body of the calculator', () => {
    const { container, showCursors } = renderPage(LIVE_VIEW);

    act(() => {
      showCursors([{ participantId: HOST.id, position: { x: 0.5, y: 0.25 }, isAway: false }]);
    });

    const cursor = container.querySelector('.e-calc > .remote-cursors .e-cursor');

    expect(cursor).toHaveTextContent('Adam');
    expect(cursor).toHaveClass('is-ink');
  });

  it('lights the keys that the others press in their color', () => {
    const { showKeyLights } = renderPage(LIVE_VIEW);

    act(() => {
      showKeyLights({ 'operator-+': { type: 'peer', color: 'ink', initial: 'A' } });
    });

    const plus = screen.getByRole('button', { name: 'Plus' });

    expect(plus).toHaveClass('is-peer');
    expect(plus).toHaveTextContent('+A');

    act(() => showKeyLights({}));

    expect(plus).not.toHaveClass('is-peer');
  });

  it('shows « Historique de la session » in place of the history panel of the desktop', () => {
    stubMatchMedia(true);
    renderPage({ ...LIVE_VIEW, connection: 'lost', retryAt: Date.now() + 5_000 });

    const panel = screen.getByRole('complementary', { name: 'Historique de la session' });

    // The header of the page tells the lost connection, not the panel (decision of #294).
    expect(panel).not.toHaveTextContent('Hors ligne');
    expect(panel).toHaveTextContent('Adam choisit qui peut calculer.');
    expect(screen.queryByRole('complementary', { name: 'Historique' })).toBeNull();
  });

  it('names who pressed the last key in the corner of the screen', () => {
    const { container, show } = renderPage(LIVE_VIEW);

    expect(container.querySelector('.key-author')).toBeNull();

    act(() => show({ ...LIVE_VIEW, lastKeyBy: HOST.id }));

    expect(container.querySelector('.e-screen > .key-author')).toHaveTextContent('Adam');
  });

  it('leaves the explanation of the order of the operations to the solo calculator (#413)', () => {
    renderPage(LIVE_VIEW);

    expect(screen.getByRole('region', { name: 'Calculatrice' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Calcul de gauche à droite' })).toBeNull();
  });

  it('sends the moves of the mouse over the calculator, and its departure from the window', () => {
    const { container, controller } = renderPage(LIVE_VIEW);
    const body = container.querySelector('.e-calc') as HTMLElement;
    const move = new MouseEvent('pointermove', { bubbles: true, clientX: 0, clientY: 0 });
    const leave = new MouseEvent('pointerout', { bubbles: true });

    body.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 100 });
    Object.defineProperty(move, 'pointerType', { value: 'mouse' });
    body.dispatchEvent(move);
    body.dispatchEvent(leave);

    expect(controller.moveCursor).toHaveBeenNthCalledWith(1, { x: 0, y: 0 });
    expect(controller.moveCursor).toHaveBeenNthCalledWith(2, null);
  });

  it('sends no move of the mouse outside a session that runs', () => {
    const { controller } = renderPage({ screen: 'join', participants: [HOST] });
    const move = new MouseEvent('pointermove', { bubbles: true });

    Object.defineProperty(move, 'pointerType', { value: 'mouse' });
    document.body.dispatchEvent(move);

    expect(controller.moveCursor).not.toHaveBeenCalled();
  });

  it('announces the results and the errors of the session only, not the result of the screen', () => {
    const { container } = renderPage(LIVE_VIEW);
    const regions = screen.getAllByRole('status');

    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveClass('visually-hidden');
    expect(container.querySelector('.e-screen__result')).not.toHaveAttribute('role');
  });

  it('shows the pill and the banner of a lost connection, and tries again', async () => {
    const { user, controller } = renderPage({
      ...LIVE_VIEW,
      connection: 'lost',
      retryAt: Date.now() + 5_000
    });

    expect(screen.getByText('Hors ligne')).toHaveClass('e-pill--offline');
    expect(screen.getByRole('alert')).toHaveTextContent('Connexion perdue.');

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(controller.retry).toHaveBeenCalledOnce();
  });

  it('shows the solo calculator once left', () => {
    const { container } = renderPage({ screen: 'solo' });

    expect(container.querySelector('.app')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  describe('Inviter', () => {
    it('opens over the calculator for a session prepared from « Calculer à plusieurs »', async () => {
      const { user, controller } = renderPage(HOSTING_VIEW, { startsHosting: true });

      expect(screen.getByRole('textbox', { name: HOST_NAME_LABEL })).toHaveFocus();
      expect(screen.getByRole('textbox', { name: "Lien d'invitation" })).toHaveValue(
        `${window.location.origin}/s/${SESSION_ID}`
      );

      await user.type(screen.getByRole('textbox', { name: HOST_NAME_LABEL }), 'Adam{Enter}');
      await user.click(screen.getByRole('button', { name: 'Peuvent regarder' }));

      expect(controller.create).toHaveBeenCalledExactlyOnceWith('Adam');
      expect(controller.chooseGuestRole).toHaveBeenCalledExactlyOnceWith('watch');
    });

    it('gives up the session that never got out when it closes', async () => {
      const { user, controller } = renderPage(HOSTING_VIEW, { startsHosting: true });

      await user.click(screen.getByRole('button', { name: 'Fermer' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(controller.leave).toHaveBeenCalledOnce();
    });

    it('keeps the session being created when it closes, and opens again from « Calculer à plusieurs »', async () => {
      const { user, controller } = renderPage(
        { ...HOSTING_VIEW, isCreating: true },
        { startsHosting: true }
      );

      await user.click(screen.getByRole('button', { name: 'Fermer' }));
      await user.click(screen.getByRole('button', { name: 'Calculer à plusieurs' }));

      expect(controller.leave).not.toHaveBeenCalled();
      expect(getInvite()).toBeInTheDocument();
    });

    it('gives the focus to « Inviter » once the session runs, after it closed while the session was being created', async () => {
      const { user, show } = renderPage(
        { ...HOSTING_VIEW, isCreating: true },
        { startsHosting: true }
      );

      await user.click(screen.getByRole('button', { name: 'Fermer' }));

      expect(screen.getByRole('button', { name: 'Calculer à plusieurs' })).toHaveFocus();

      act(() => {
        show(HOST_VIEW);
      });

      expect(screen.getByRole('button', { name: 'Inviter' })).toHaveFocus();
    });

    it('leaves the focus that moved away from « Calculer à plusieurs » once the session runs', async () => {
      const { user, show } = renderPage(
        { ...HOSTING_VIEW, isCreating: true },
        { startsHosting: true }
      );

      await user.click(screen.getByRole('button', { name: 'Fermer' }));

      const settings = screen.getByRole('button', { name: 'Réglages' });

      settings.focus();
      act(() => {
        show(HOST_VIEW);
      });

      expect(settings).toHaveFocus();
    });

    it('stays closed at an invitation link until « Inviter »', async () => {
      const { user } = renderPage(LIVE_VIEW);

      expect(screen.queryByRole('dialog')).toBeNull();

      await user.click(screen.getByRole('button', { name: 'Inviter' }));

      expect(getInvite()).toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: HOST_NAME_LABEL })).toBeNull();
    });

    it('lets the host rename, remove a guest and end the session', async () => {
      const { user, controller } = renderPage({
        ...HOST_VIEW,
        participants: [HOST, buildParticipant()]
      });

      await user.click(screen.getByRole('button', { name: 'Inviter' }));
      await user.clear(screen.getByRole('textbox', { name: HOST_NAME_LABEL }));
      await user.type(screen.getByRole('textbox', { name: HOST_NAME_LABEL }), 'Adama{Enter}');
      await user.click(screen.getByRole('button', { name: 'Retirer Sarah' }));
      await user.click(
        screen.getByRole('button', { name: 'Terminer la session pour tout le monde' })
      );
      await user.click(screen.getByRole('button', { name: 'Terminer' }));

      // Enter, then the blur of the field, both commit the name: the client sends it once.
      expect(controller.rename).toHaveBeenLastCalledWith('Adama');
      expect(controller.remove).toHaveBeenCalledExactlyOnceWith('peer-id');
      expect(controller.end).toHaveBeenCalledOnce();
    });

    it('manages nothing while the connection is lost', async () => {
      const { user, controller } = renderPage({
        ...HOST_VIEW,
        connection: 'lost',
        retryAt: Date.now() + 5_000
      });

      await user.click(screen.getByRole('button', { name: 'Inviter' }));
      await user.click(screen.getByRole('button', { name: 'Peuvent regarder' }));

      expect(screen.getByRole('button', { name: 'Peuvent regarder' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(controller.chooseGuestRole).not.toHaveBeenCalled();
    });

    it('closes on the shared calculator, which stays', async () => {
      const { user, controller } = renderPage(LIVE_VIEW);

      await user.click(screen.getByRole('button', { name: 'Inviter' }));
      await user.click(screen.getByRole('button', { name: 'Fermer' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(controller.leave).not.toHaveBeenCalled();
    });

    it('opens from « Calculer à plusieurs » of the solo calculator, which hosts again', async () => {
      const { user, controller } = renderPage({ screen: 'solo' });

      await user.click(screen.getByRole('button', { name: 'Calculer à plusieurs' }));

      expect(controller.host).toHaveBeenCalledOnce();
    });
  });

  describe('the demonstration', () => {
    /** Opens the demonstration from the page that shows its link. */
    const openDemo = async ({ user }: Pick<ReturnType<typeof renderPage>, 'user'>) => {
      await user.click(screen.getByRole('button', { name: 'Voir une démonstration' }));
    };

    /** The title of the demonstration, or `null` elsewhere. */
    const queryDemoTitle = () => screen.queryByRole('heading', { level: 1, name: /Démonstration/ });

    it('opens from Inviter, gives up the session, and goes back to the calculator', async () => {
      const page = renderPage(HOSTING_VIEW, { startsHosting: true });

      vi.mocked(page.controller.leave).mockImplementation(() => page.show({ screen: 'solo' }));
      await openDemo(page);

      expect(page.controller.leave).toHaveBeenCalledOnce();
      expect(queryDemoTitle()).toHaveFocus();
      expect(screen.queryByRole('dialog')).toBeNull();

      await page.user.click(screen.getByRole('button', { name: 'Quitter la démonstration' }));

      expect(queryDemoTitle()).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('button', { name: 'Calculer à plusieurs' })).toHaveFocus();
    });

    it('opens from the page of unavailable sessions, and goes back to the calculator', async () => {
      const page = renderPage({
        screen: 'closed',
        reason: 'unavailable',
        hostName: null,
        retryAt: null
      });

      vi.mocked(page.controller.leave).mockImplementation(() => page.show({ screen: 'solo' }));
      await openDemo(page);
      expect(queryDemoTitle()).toHaveFocus();

      await page.user.click(screen.getByRole('button', { name: 'Quitter la démonstration' }));
      expect(page.container.querySelector('.app')).not.toBeNull();
    });

    it('gives back the calculation in progress and the history as they were', async () => {
      const page = renderPage(HOSTING_VIEW, { startsHosting: true });

      vi.mocked(page.controller.leave).mockImplementation(() => page.show({ screen: 'solo' }));
      act(() => {
        page.store.dispatch(pressDigit('7'));
        page.store.dispatch(pressOperator('+'));
        page.store.dispatch(pressDigit('2'));
        page.store.dispatch(pressEquals());
        page.store.dispatch(pressOperator('/'));
        page.store.dispatch(pressDigit('5'));
        page.store.dispatch(chooseEffectsSetting('off'));
      });

      const { calculator, history } = page.store.getState();
      const readScreen = () => page.container.querySelector('.e-screen')?.textContent;
      const screenBefore = readScreen();

      expect(history.entries).toHaveLength(1);

      await openDemo(page);

      for (let moment = 1; moment < 4; moment += 1) {
        await page.user.click(screen.getByRole('button', { name: 'Suivant' }));
      }

      expect(screen.getByRole('button', { name: 'Revoir' })).toBeInTheDocument();
      await page.user.click(screen.getByRole('button', { name: 'Quitter la démonstration' }));

      expect(page.store.getState().calculator).toEqual(calculator);
      expect(page.store.getState().history).toEqual(history);
      expect(readScreen()).toBe(screenBefore);
    });
  });

  it('leaves from « Quitter la session » of the header and of the footer of a phone', async () => {
    const { user, controller } = renderPage(LIVE_VIEW);

    for (const button of screen.getAllByRole('button', { name: 'Quitter la session' })) {
      await user.click(button);
    }

    expect(controller.leave).toHaveBeenCalledTimes(2);
  });

  it('stops the client when the page goes', () => {
    const { unmount, controller } = renderPage({ screen: 'solo' });

    unmount();

    expect(controller.stop).toHaveBeenCalled();
  });

  describe('with the client of the sessions', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('goes from « Rejoindre » to the shared calculator, which shows the state of the session', async () => {
      const sockets: FakeSocket[] = [];
      const createController = ({
        store
      }: {
        store: Parameters<typeof createSessionController>[0]['store'];
      }) =>
        createSessionController({
          sessionId: SESSION_ID,
          store,
          createSocket: () => {
            const socket = new FakeSocket();

            sockets.push(socket);

            return socket;
          },
          storage: createSeatStorage()
        });
      const { user, store } = renderWithStore({
        ui: <SessionPage createController={createController} />
      });
      const socket = () => sockets.at(-1) as FakeSocket;

      act(() => {
        socket().open();
        socket().receive({ type: 'preview', participants: [HOST, buildParticipant()] });
      });
      await user.type(screen.getByRole('textbox', { name: 'Votre prénom' }), 'Karim{Enter}');

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        "Connexion à la session d'Adam…"
      );

      const calculator = {
        ...EMPTY_CALCULATOR,
        engine: { ...EMPTY_CALCULATOR.engine, entry: '42' }
      };

      act(() =>
        socket().receive({
          type: 'welcome',
          you: OWN_ID,
          calculator,
          participants: [HOST, OWN],
          guestRole: 'calculate'
        })
      );

      expect(store.getState().calculator.engine.entry).toBe('42');
      expect(screen.getByRole('heading', { level: 1, name: 'Calculatrice' })).toBeInTheDocument();
    });
  });

  describe('for a guest who may only watch (#419)', () => {
    const WATCH_VIEW = { ...LIVE_VIEW, guestRole: 'watch' } as const satisfies SessionView;

    /** The key 7 of the calculator. */
    const getSeven = () => screen.getByRole('button', { name: '7' });

    it('shows « Lecture seule » and inactive keys, which a click and the keyboard leave alone', async () => {
      const { user, store } = renderPage(WATCH_VIEW);

      expect(screen.getByText('Lecture seule')).toBeInTheDocument();
      expect(getSeven()).toHaveAttribute('aria-disabled', 'true');

      await user.click(getSeven());
      await user.keyboard('8');

      expect(store.getState().calculator).toEqual(EMPTY_CALCULATOR);
    });

    it.each([
      ['the host', { ...WATCH_VIEW, you: HOST.id }],
      ['a guest who may calculate', LIVE_VIEW],
      ['a guest whose connection is lost', { ...WATCH_VIEW, connection: 'lost' }],
      ['a guest who reconnects', { ...WATCH_VIEW, connection: 'reconnecting' }]
    ] as const)('shows neither to %s', (_, view) => {
      renderPage(view);

      expect(screen.queryByText('Lecture seule')).toBeNull();
      expect(getSeven()).not.toHaveAttribute('aria-disabled');
    });

    it('follows the choice of the host in both directions, the focus kept', () => {
      const { show } = renderPage(LIVE_VIEW);

      getSeven().focus();
      act(() => show(WATCH_VIEW));

      expect(getSeven()).toHaveAttribute('aria-disabled', 'true');
      expect(getSeven()).toHaveFocus();
      expect(screen.getByText('Lecture seule. Les touches sont désactivées.')).toBeInTheDocument();

      act(() => show(LIVE_VIEW));

      expect(getSeven()).not.toHaveAttribute('aria-disabled');
      expect(getSeven()).toHaveFocus();
      expect(screen.queryByText('Lecture seule')).toBeNull();
      expect(
        screen.getByText('Vous pouvez calculer. Les touches sont actives.')
      ).toBeInTheDocument();
    });
  });
});
