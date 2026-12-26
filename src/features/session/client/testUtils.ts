// Fixtures of the tests of the client of the sessions: participants, states of the calculator, a
// WebSocket driven by hand, and the messages of a session.
import { vi } from 'vitest';

import calculatorReducer, { type CalculatorSliceState } from '../../calculator/calculatorSlice';
import type { KeyId } from '../../calculator/types';
import type { Participant } from '../types';
import { NO_KEY_LIGHTS, SOCKET_OPEN } from './constants';
import { predictState } from './prediction';
import type { SeatStorage } from './seat';
import type { SocketLike } from './socket';
import type { KeyLights, PeerCursor, SessionController, SessionView } from './types';

/** `readyState` of a WebSocket that is opening. */
const SOCKET_CONNECTING = 0;

/** `readyState` of a closed WebSocket. */
const SOCKET_CLOSED = 3;

/** Identifier of the host in the tests. */
export const HOST_ID = 'host-id';

/** Identifier of this browser in the tests. */
export const OWN_ID = 'own-id';

/** Identifier of another guest in the tests. */
export const PEER_ID = 'peer-id';

/** A session identifier that `isRandomId` accepts. */
export const SESSION_ID = 'q7Hk2Lm9Xa4TbN8vRc3PwE';

/** A browser secret that `isRandomId` accepts. */
export const SECRET = 'A1b2C3d4E5f6G7h8I9j0Kw';

/**
 * Builds a participant of a session, the guest Sarah unless told otherwise.
 *
 * @param overrides - The fields that differ from those of Sarah.
 * @returns The participant.
 */
export const buildParticipant = (overrides: Partial<Participant> = {}): Participant => ({
  id: PEER_ID,
  name: 'Sarah',
  color: 'peer-1',
  isHost: false,
  isConnected: true,
  ...overrides
});

/** The host Adam. */
export const HOST = buildParticipant({ id: HOST_ID, name: 'Adam', color: 'ink', isHost: true });

/** This browser, Karim. */
export const OWN = buildParticipant({ id: OWN_ID, name: 'Karim', color: 'peer-2' });

/** The state of a calculator that nobody used. */
export const EMPTY_CALCULATOR: CalculatorSliceState = calculatorReducer(undefined, {
  type: '@@test/init'
});

/**
 * Gives the state of a calculator after keys pressed from the empty one.
 *
 * @param keys - The keys, in the order of their presses.
 * @returns The state.
 */
export const stateAfter = (keys: readonly KeyId[]): CalculatorSliceState =>
  predictState({ confirmed: EMPTY_CALCULATOR, pendingKeys: keys });

/** A listener of a fake socket. */
type SocketListener = (event: { data?: unknown }) => void;

/** A WebSocket the tests open, feed and close by hand. */
export class FakeSocket implements SocketLike {
  readyState: SocketLike['readyState'] = SOCKET_CONNECTING;

  /** Texts sent by the page, in order. */
  sent: string[] = [];

  /** Whether the page closed it. */
  isClosedByPage = false;

  private listeners = new Map<string, Set<SocketListener>>();

  send = (text: string) => {
    this.sent.push(text);
  };

  close = () => {
    this.isClosedByPage = true;
    this.disconnect();
  };

  addEventListener = ((type: string, listener: SocketListener) => {
    const set = this.listeners.get(type) ?? new Set();

    set.add(listener);
    this.listeners.set(type, set);
  }) as SocketLike['addEventListener'];

  removeEventListener = ((type: string, listener: SocketListener) => {
    this.listeners.get(type)?.delete(listener);
  }) as SocketLike['removeEventListener'];

  /** Opens the connection, as the network does. */
  open() {
    this.readyState = SOCKET_OPEN;
    this.emit('open', {});
  }

  /** Delivers a message of the session: an object is sent as JSON, a text as it is. */
  receive(message: unknown) {
    this.emit('message', { data: typeof message === 'string' ? message : JSON.stringify(message) });
  }

  /** Closes the connection from the network side. */
  disconnect() {
    if (this.readyState === SOCKET_CLOSED) {
      return;
    }

    this.readyState = SOCKET_CLOSED;
    this.emit('close', {});
  }

  /** The messages sent by the page, read back from JSON; the heartbeats as texts. */
  get messages(): unknown[] {
    return this.sent.map(text => {
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    });
  }

  /** Whether a listener of a type is attached. */
  hasListener(type: string): boolean {
    return (this.listeners.get(type)?.size ?? 0) > 0;
  }

  private emit(type: string, event: { data?: unknown }) {
    for (const listener of [...(this.listeners.get(type) ?? [])]) {
      listener(event);
    }
  }
}

/**
 * Creates a storage in memory, with the methods of `sessionStorage` that the seat of a tab uses.
 *
 * @param entries - What the storage holds at first.
 * @returns The storage.
 */
export const createSeatStorage = (entries: Record<string, string> = {}): SeatStorage => {
  const values = new Map(Object.entries(entries));

  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: key => {
      values.delete(key);
    }
  };
};

/**
 * Creates a client whose view the test sets, with spies for its methods.
 *
 * @param initial - The view the client shows first.
 * @returns The client, `show`, which changes its view and tells its subscribers, and `showCursors`
 * and `showKeyLights`, which do the same with the cursors of the others and with the lit keys.
 */
export const createFakeController = (initial: SessionView) => {
  const listeners = new Set<() => void>();
  const cursorListeners = new Set<() => void>();
  let view = initial;
  const keyLightListeners = new Set<() => void>();
  let cursors: readonly PeerCursor[] = [];
  let keyLights: KeyLights = NO_KEY_LIGHTS;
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
    host: vi.fn(),
    create: vi.fn(() => true),
    rename: vi.fn(() => true),
    chooseGuestRole: vi.fn(),
    remove: vi.fn(),
    end: vi.fn(),
    retry: vi.fn(),
    leave: vi.fn(),
    moveCursor: vi.fn(),
    getCursors: () => cursors,
    subscribeCursors: listener => {
      cursorListeners.add(listener);

      return () => cursorListeners.delete(listener);
    },
    getKeyLights: () => keyLights,
    subscribeKeyLights: listener => {
      keyLightListeners.add(listener);

      return () => keyLightListeners.delete(listener);
    }
  };

  return {
    controller,
    show: (next: SessionView) => {
      view = next;
      listeners.forEach(listener => listener());
    },
    /** Changes the cursors of the others, and tells the subscribers of the cursors. */
    showCursors: (next: readonly PeerCursor[]) => {
      cursors = next;
      cursorListeners.forEach(listener => listener());
    },
    /** Changes the lit keys, and tells the subscribers of the lights. */
    showKeyLights: (next: KeyLights) => {
      keyLights = next;
      keyLightListeners.forEach(listener => listener());
    }
  };
};
