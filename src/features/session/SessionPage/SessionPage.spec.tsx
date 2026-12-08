import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../app/testUtils';
import { createSessionController } from '../client/controller';
import {
  EMPTY_CALCULATOR,
  FakeSocket,
  HOST,
  OWN,
  OWN_ID,
  SESSION_ID,
  buildParticipant,
  createSeatStorage
} from '../client/testUtils';
import type { SessionController, SessionView } from '../client/types';
import { SessionPage } from './SessionPage';

/** A client whose view the test sets, with spies for its methods. */
const createFakeController = (initial: SessionView) => {
  const listeners = new Set<() => void>();
  let view = initial;
  const controller: SessionController = {
    getSnapshot: () => view,
    subscribe: listener => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    start: vi.fn(),
    stop: vi.fn(),
    join: vi.fn(() => true),
    cancel: vi.fn(),
    retry: vi.fn(),
    leave: vi.fn()
  };

  return {
    controller,
    show: (next: SessionView) => {
      view = next;
      listeners.forEach(listener => listener());
    }
  };
};

/** Renders the page on a fake client showing a view. */
const renderPage = (view: SessionView) => {
  const fake = createFakeController(view);
  const rendered = renderWithStore({
    ui: <SessionPage createController={() => fake.controller} />
  });

  return { ...rendered, ...fake };
};

describe('SessionPage', () => {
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

  it('shows the shared calculator without pill nor banner while the connection is up', () => {
    const { container } = renderPage({ screen: 'live', connection: 'online', retryAt: null });

    expect(container.querySelector('.app')).not.toBeNull();
    expect(container.querySelector('.e-pill')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('announces the results and the errors of the session only, not the result of the screen', () => {
    const { container } = renderPage({ screen: 'live', connection: 'online', retryAt: null });
    const regions = screen.getAllByRole('status');

    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveClass('visually-hidden');
    expect(container.querySelector('.e-screen__result')).not.toHaveAttribute('role');
  });

  it('shows the pill and the banner of a lost connection, and tries again', async () => {
    const { user, controller } = renderPage({
      screen: 'live',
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
      const createController = (store: Parameters<typeof createSessionController>[0]['store']) =>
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
});
