import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupStore } from '../../../app/store';
import { readTokenProperty } from '../../effects/testUtils';
import { parseTokenTime } from '../../effects/utils/tokens';
import { pressDigit, pressEquals, pressOperator } from '../../calculator/calculatorSlice';
import { OPERATORS } from '../../calculator/constants';
import { selectShownToast } from '../../toast/toastSlice';
import { CURSOR_AWAY_TOKEN } from '../SessionPage/constants';
import { HEARTBEAT_REQUEST } from '../constants';
import type { Participant } from '../types';
import {
  CURSOR_SEND_INTERVAL_MS,
  HEARTBEAT_INTERVAL_MS,
  RECONNECT_TIMEOUT_MS,
  RECONNECTED_TOAST,
  REFUSED_KEY_TOAST,
  RETRY_DELAY_MS,
  SEAT_STORAGE_KEY_PREFIX
} from './constants';
import { createSessionController } from './controller';
import { createKeyLightBoard } from './keyLightBoard';
import { readSeat } from './seat';
import {
  EMPTY_CALCULATOR,
  FakeSocket,
  HOST,
  HOST_ID,
  OWN,
  OWN_ID,
  PEER_ID,
  SECRET,
  SESSION_ID,
  buildParticipant,
  createSeatStorage,
  stateAfter
} from './testUtils';
import type { CreateSessionControllerParams } from './types';

/** How long an attempt waits before it shows as slow, in the tests. */
const SLOW_DELAY_MS = 2_000;

/** How long the cursor of another stays still before it shows as away: `dur-away` of the tokens. */
const CURSOR_AWAY_DELAY_MS = parseTokenTime(readTokenProperty(CURSOR_AWAY_TOKEN));

/** The guest Sarah, already in the session. */
const SARAH = buildParticipant();

/** Key of the seat of the session of the tests. */
const STORAGE_KEY = `${SEAT_STORAGE_KEY_PREFIX}${SESSION_ID}`;

/** What the view of the shared calculator tells of the session of {@link buildWelcome}. */
const LIVE_SESSION = {
  sessionId: SESSION_ID,
  participants: [HOST, OWN],
  you: OWN_ID,
  guestRole: 'calculate',
  lastKeyBy: null,
  joinedAt: expect.any(Number)
};

/** Builds the welcome of the session for this browser. */
const buildWelcome = ({
  calculator = EMPTY_CALCULATOR,
  participants = [HOST, OWN]
}: { calculator?: typeof EMPTY_CALCULATOR; participants?: Participant[] } = {}) => ({
  type: 'welcome',
  you: OWN_ID,
  calculator,
  participants,
  guestRole: 'calculate'
});

/** Creates a client of the session of the tests, with its fakes. */
const setup = (overrides: Partial<CreateSessionControllerParams> = {}) => {
  const store = setupStore({ readProperty: readTokenProperty });
  const sockets: FakeSocket[] = [];
  const storage = createSeatStorage();
  const feedback = { playPeerKey: vi.fn(), shakeKey: vi.fn() };
  const goToSolo = vi.fn();
  const goToSession = vi.fn();
  const openHistory = vi.fn();
  const network = new EventTarget();
  const controller = createSessionController({
    sessionId: SESSION_ID,
    store,
    createSocket: () => {
      const socket = new FakeSocket();

      sockets.push(socket);

      return socket;
    },
    storage,
    slowDelayMs: SLOW_DELAY_MS,
    cursorAwayDelayMs: CURSOR_AWAY_DELAY_MS,
    feedback,
    goToSolo,
    goToSession,
    openHistory,
    network,
    ...overrides
  });
  const lastSocket = () => {
    const socket = sockets.at(-1);

    if (!socket) {
      throw new Error('No socket was opened');
    }

    return socket;
  };

  return {
    controller,
    store,
    sockets,
    lastSocket,
    storage,
    feedback,
    goToSolo,
    goToSession,
    openHistory,
    network
  };
};

/** Identifier of the session that the client of the tests prepares as its host. */
const HOSTED_ID = 'H0st3dSess10nId0000000';

/** Secret of the host in the session it prepares. */
const HOST_SECRET = 'H0stS3cr3tH0stS3cr3t00';

/** Makes the identifiers of a prepared session, in order: the session, then the secret. */
const createIds = () => {
  const ids = [HOSTED_ID, HOST_SECRET];

  return () => ids.shift() ?? SECRET;
};

/** Starts a client that prepares a session as its host. */
const setupHosting = (overrides: Partial<CreateSessionControllerParams> = {}) => {
  const context = setup({ startsHosting: true, createId: createIds(), ...overrides });

  context.controller.start();

  return context;
};

/** Starts a client in a session it created as its host, Sarah already there. */
const setupHostLive = ({ participants = [HOST, SARAH] }: { participants?: Participant[] } = {}) => {
  const context = setupHosting();

  context.controller.create('Adam');
  context.lastSocket().open();
  context.lastSocket().receive({
    type: 'welcome',
    you: HOST_ID,
    calculator: EMPTY_CALCULATOR,
    participants,
    guestRole: 'calculate'
  });

  return context;
};

/** Starts a client on the page « Rejoindre », the host and Sarah in the session. */
const setupOnJoin = (overrides: Partial<CreateSessionControllerParams> = {}) => {
  const context = setup(overrides);

  context.controller.start();
  context.lastSocket().open();
  context.lastSocket().receive({ type: 'preview', participants: [HOST, SARAH] });

  return context;
};

/** Starts a client in the session, with its welcome received. */
const setupLive = (welcome = buildWelcome()) => {
  const context = setupOnJoin();

  context.controller.join('Karim');
  context.lastSocket().receive(welcome);

  return context;
};

describe('createSessionController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('looking at the session', () => {
    it('shows Connecting, looking, before anything is known', () => {
      const { controller } = setup();

      expect(controller.getSnapshot()).toEqual({
        screen: 'connecting',
        hostName: null,
        isSlow: false,
        isPeeking: true
      });
    });

    it('opens nothing before it starts', () => {
      const { sockets } = setup();

      expect(sockets).toHaveLength(0);
    });

    it('looks at the session once the connection opens', () => {
      const { controller, lastSocket } = setup();

      controller.start();
      lastSocket().open();

      expect(lastSocket().messages).toEqual([{ type: 'peek' }]);
    });

    it('shows « Rejoindre » with the participants', () => {
      const { controller } = setupOnJoin();

      expect(controller.getSnapshot()).toEqual({ screen: 'join', participants: [HOST, SARAH] });
    });

    it('shows a full session at once', () => {
      const { controller, lastSocket } = setup();
      const others = [2, 3, 4].map(rank => buildParticipant({ id: `guest-${rank}` }));

      controller.start();
      lastSocket().open();
      lastSocket().receive({ type: 'preview', participants: [HOST, ...others] });

      expect(controller.getSnapshot()).toEqual({
        screen: 'closed',
        reason: 'full',
        hostName: 'Adam',
        retryAt: null
      });
      expect(lastSocket().isClosedByPage).toBe(true);
    });

    it('shows a session that does not exist, and forgets its seat', () => {
      const { controller, lastSocket, storage } = setup();

      storage.setItem(STORAGE_KEY, JSON.stringify({ secret: SECRET }));
      controller.start();
      lastSocket().open();
      lastSocket().receive({ type: 'closed', reason: 'unknown' });

      expect(controller.getSnapshot()).toMatchObject({ screen: 'closed', reason: 'unknown' });
      expect(storage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('shows a link that cannot be a session without opening anything', () => {
      const { controller, sockets } = setup({ sessionId: 'abc' });

      controller.start();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'closed', reason: 'unknown' });
      expect(sockets).toHaveLength(0);
    });

    it('shows a slow attempt after the slow delay', () => {
      const { controller } = setup();

      controller.start();
      vi.advanceTimersByTime(SLOW_DELAY_MS - 1);

      expect(controller.getSnapshot()).toMatchObject({ isSlow: false });

      vi.advanceTimersByTime(1);

      expect(controller.getSnapshot()).toMatchObject({ screen: 'connecting', isSlow: true });
    });

    it('looks again after a dropped connection, still slow', () => {
      const { controller, lastSocket, sockets } = setup();

      controller.start();
      vi.advanceTimersByTime(SLOW_DELAY_MS);
      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(lastSocket().messages).toEqual([{ type: 'peek' }]);
      expect(controller.getSnapshot()).toMatchObject({ screen: 'connecting', isSlow: true });
    });

    it('reads no preview once it entered', () => {
      const { controller, lastSocket } = setupLive();

      lastSocket().receive({ type: 'preview', participants: [] });

      expect(controller.getSnapshot()).toMatchObject({ screen: 'live' });
    });
  });

  describe('joining', () => {
    it('enters with the first name on the same connection', () => {
      const { controller, lastSocket, sockets } = setupOnJoin();

      expect(controller.join('  Karim ')).toBe(true);
      expect(sockets).toHaveLength(1);
      expect(lastSocket().messages.at(-1)).toEqual({
        type: 'hello',
        intent: 'join',
        secret: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
        name: 'Karim'
      });
    });

    it('shows Connecting with the first name of the host', () => {
      const { controller } = setupOnJoin();

      controller.join('Karim');

      expect(controller.getSnapshot()).toEqual({
        screen: 'connecting',
        hostName: 'Adam',
        isSlow: false,
        isPeeking: false
      });
    });

    it('keeps the seat with the first name in the tab', () => {
      const { controller, storage } = setupOnJoin();

      controller.join('Karim');

      expect(readSeat({ storage, sessionId: SESSION_ID })).toMatchObject({
        name: 'Karim',
        hostName: 'Adam'
      });
    });

    it.each([
      ['an empty first name', ''],
      ['blanks', '   '],
      ['a first name too long', 'K'.repeat(31)]
    ])('enters nothing with %s', (_, name) => {
      const { controller, lastSocket } = setupOnJoin();

      expect(controller.join(name)).toBe(false);
      expect(lastSocket().messages).toEqual([{ type: 'peek' }]);
      expect(controller.getSnapshot()).toMatchObject({ screen: 'join' });
    });

    it('enters nothing before the page « Rejoindre »', () => {
      const { controller } = setup();

      controller.start();

      expect(controller.join('Karim')).toBe(false);
    });

    it('opens a new connection when the one of the preview dropped', () => {
      const { controller, lastSocket, sockets } = setupOnJoin();

      lastSocket().disconnect();
      controller.join('Karim');
      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(lastSocket().messages).toEqual([
        expect.objectContaining({ type: 'hello', name: 'Karim' })
      ]);
    });

    it('enters at once with the seat the tab keeps, after a reload', () => {
      const { controller, lastSocket, storage } = setup();

      storage.setItem(
        STORAGE_KEY,
        JSON.stringify({ secret: SECRET, name: 'Karim', hostName: 'Adam' })
      );
      controller.start();
      lastSocket().open();

      expect(controller.getSnapshot()).toMatchObject({
        screen: 'connecting',
        hostName: 'Adam',
        isPeeking: false
      });
      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'join', secret: SECRET, name: 'Karim' }
      ]);
    });

    it('tries again after a dropped attempt to enter', () => {
      const { controller, lastSocket, sockets } = setupOnJoin();

      controller.join('Karim');
      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(lastSocket().messages).toEqual([
        expect.objectContaining({ type: 'hello', intent: 'join' })
      ]);
    });
  });

  describe('in the session', () => {
    it('shows the shared calculator with the state of the session', () => {
      const calculator = stateAfter(['digit-4', 'digit-2']);
      const { controller, store } = setupLive(buildWelcome({ calculator }));

      expect(controller.getSnapshot()).toEqual({
        screen: 'live',
        connection: 'online',
        retryAt: null,
        ...LIVE_SESSION
      });
      expect(store.getState().calculator).toEqual(calculator);
    });

    it('tells when the tab entered the session, and keeps it with its seat', () => {
      const { controller, storage } = setupLive();
      const joinedAt = Date.now();

      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

      expect(controller.getSnapshot()).toMatchObject({ joinedAt });
      expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({ joinedAt });
    });

    it('keeps the time it entered the session after a reload', () => {
      const storage = createSeatStorage({
        [STORAGE_KEY]: JSON.stringify({ secret: SECRET, name: 'Karim', joinedAt: 1_000 })
      });
      const { controller, lastSocket } = setup({ storage });

      controller.start();
      lastSocket().open();
      lastSocket().receive(buildWelcome());

      expect(controller.getSnapshot()).toMatchObject({ screen: 'live', joinedAt: 1_000 });
    });

    it('keeps the time it entered the session after a dropped connection', () => {
      const { controller, lastSocket } = setupLive();
      const joinedAt = Date.now();

      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive(buildWelcome());

      expect(controller.getSnapshot()).toMatchObject({ connection: 'online', joinedAt });
    });

    it('checks that the session still answers', () => {
      const { lastSocket } = setupLive();

      vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

      expect(lastSocket().sent.at(-1)).toBe(HEARTBEAT_REQUEST);
    });

    it('shows a key pressed here at once and sends it', () => {
      const { store, lastSocket } = setupLive();

      store.dispatch(pressDigit('7'));

      expect(store.getState().calculator.engine.entry).toBe('7');
      expect(lastSocket().messages.at(-1)).toEqual({ type: 'key', key: 'digit-7' });
    });

    it('keeps the screen as it is when the session confirms the key', () => {
      const { store, lastSocket, feedback } = setupLive();

      store.dispatch(pressDigit('7'));
      const shown = store.getState().calculator;

      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-7']),
        key: 'digit-7',
        by: OWN_ID
      });

      expect(store.getState().calculator).toBe(shown);
      expect(feedback.playPeerKey).not.toHaveBeenCalled();
    });

    it('shows the key of another in their color', () => {
      const { store, lastSocket, feedback } = setupLive(
        buildWelcome({ participants: [HOST, SARAH, OWN] })
      );
      const after = stateAfter(['digit-9']);

      lastSocket().receive({ type: 'state', calculator: after, key: 'digit-9', by: SARAH.id });

      expect(store.getState().calculator).toEqual(after);
      expect(feedback.playPeerKey).toHaveBeenCalledWith({
        key: 'digit-9',
        color: 'peer-1',
        before: EMPTY_CALCULATOR,
        after,
        initial: 'S'
      });
    });

    it('shows the key of an unknown participant in the color of the host', () => {
      const { lastSocket, feedback } = setupLive();

      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-9']),
        key: 'digit-9',
        by: 'stranger'
      });

      expect(feedback.playPeerKey).toHaveBeenCalledWith(expect.objectContaining({ color: 'ink' }));
    });

    it('takes the colors of the participants who joined since', () => {
      const { lastSocket, feedback } = setupLive();
      const karima = buildParticipant({ id: 'karima', color: 'peer-3' });

      lastSocket().receive({
        type: 'participants',
        participants: [HOST, OWN, karima],
        guestRole: 'calculate'
      });
      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-1']),
        key: 'digit-1',
        by: 'karima'
      });

      expect(feedback.playPeerKey).toHaveBeenCalledWith(
        expect.objectContaining({ color: 'peer-3' })
      );
    });

    it('keeps a key of this browser on its way over the key of another', () => {
      const { store, lastSocket } = setupLive();

      store.dispatch(pressDigit('1'));
      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-9']),
        key: 'digit-9',
        by: SARAH.id
      });

      expect(store.getState().calculator.engine.entry).toBe('91');

      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-9', 'digit-1']),
        key: 'digit-1',
        by: OWN_ID
      });

      expect(store.getState().calculator.engine.entry).toBe('91');
    });

    it('takes a refused key back, shakes it and says so', () => {
      const { store, lastSocket, feedback } = setupLive();

      store.dispatch(pressDigit('5'));
      lastSocket().receive({ type: 'refused', key: 'digit-5' });

      expect(store.getState().calculator).toEqual(EMPTY_CALCULATOR);
      expect(feedback.shakeKey).toHaveBeenCalledWith('digit-5');
      expect(selectShownToast(store.getState())).toMatchObject({
        message: REFUSED_KEY_TOAST,
        tone: 'error'
      });
    });

    it('gives the lit keys of its board, and puts them out once the client stops', () => {
      const keyLightBoard = createKeyLightBoard();
      const onChange = vi.fn();
      const { controller, lastSocket } = setupOnJoin({ keyLightBoard });

      controller.join('Karim');
      lastSocket().receive(buildWelcome());
      controller.subscribeKeyLights(onChange);
      keyLightBoard.light({ key: 'digit-7', light: { type: 'refused' }, durationMs: 1_000 });

      expect(controller.getKeyLights()).toEqual({ 'digit-7': { type: 'refused' } });
      expect(onChange).toHaveBeenCalledOnce();

      controller.stop();

      expect(controller.getKeyLights()).toEqual({});
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('lights no key without a board', () => {
      const { controller } = setupLive();

      expect(controller.getKeyLights()).toEqual({});
    });

    it('shows the page of a session that ended, the host named, and forgets the seat', () => {
      const { controller, lastSocket, storage, store } = setupLive();

      lastSocket().receive({ type: 'closed', reason: 'ended', hostName: 'Adam' });
      store.dispatch(pressDigit('3'));

      expect(controller.getSnapshot()).toEqual({
        screen: 'closed',
        reason: 'ended',
        hostName: 'Adam',
        retryAt: null
      });
      expect(storage.getItem(STORAGE_KEY)).toBeNull();
      expect(lastSocket().messages.at(-1)).not.toEqual({ type: 'key', key: 'digit-3' });
    });

    it('keeps the seat when the sessions are unavailable for a while', () => {
      const { controller, lastSocket, storage } = setupLive();

      lastSocket().receive({ type: 'closed', reason: 'unavailable', retryAt: 3_600_000 });

      expect(controller.getSnapshot()).toMatchObject({ reason: 'unavailable', retryAt: 3_600_000 });
      expect(readSeat({ storage, sessionId: SESSION_ID })).not.toBeNull();
    });
  });

  describe('the cursors and the keys of the participants', () => {
    /** Points of the calculator. */
    const CENTER = { x: 0.5, y: 0.5 };
    const CORNER = { x: 1, y: 1 };

    /** Starts a client in the session of Adam and Sarah, as Karim. */
    const setupWithSarah = (overrides: Partial<CreateSessionControllerParams> = {}) => {
      const context = setupOnJoin(overrides);

      context.controller.join('Karim');
      context.lastSocket().receive(buildWelcome({ participants: [HOST, SARAH, OWN] }));

      return context;
    };

    /** The cursor messages that the page sent. */
    const sentCursors = (socket: FakeSocket) =>
      socket.messages.filter(message => (message as { type?: string } | null)?.type === 'cursor');

    /** A key of Sarah, applied by the session. */
    const sarahPresses = (socket: FakeSocket) =>
      socket.receive({
        type: 'state',
        calculator: stateAfter(['digit-9']),
        key: 'digit-9',
        by: SARAH.id
      });

    it('sends the point of the pointer of this browser, at most 10 times a second', () => {
      const { controller, lastSocket } = setupWithSarah();

      controller.moveCursor(CENTER);
      controller.moveCursor(CORNER);

      expect(sentCursors(lastSocket())).toEqual([{ type: 'cursor', position: CENTER }]);

      vi.advanceTimersByTime(CURSOR_SEND_INTERVAL_MS);

      expect(sentCursors(lastSocket())).toEqual([
        { type: 'cursor', position: CENTER },
        { type: 'cursor', position: CORNER }
      ]);
    });

    it('says at once that the pointer left the calculator', () => {
      const { controller, lastSocket } = setupWithSarah();

      controller.moveCursor(CENTER);
      controller.moveCursor(null);

      expect(sentCursors(lastSocket()).at(-1)).toEqual({ type: 'cursor', position: null });
    });

    it('sends no cursor before the session, nor while the connection is lost', () => {
      const { controller, lastSocket } = setupOnJoin();

      controller.moveCursor(CENTER);

      expect(sentCursors(lastSocket())).toEqual([]);

      controller.join('Karim');
      lastSocket().receive(buildWelcome());
      lastSocket().disconnect();
      controller.moveCursor(CORNER);

      expect(sentCursors(lastSocket())).toEqual([]);
    });

    it('sends the point again at once on a new connection, whose session knows no cursor', () => {
      const { controller, lastSocket } = setupWithSarah();

      controller.moveCursor(CENTER);
      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive(buildWelcome({ participants: [HOST, SARAH, OWN] }));
      controller.moveCursor(CENTER);

      expect(sentCursors(lastSocket())).toEqual([{ type: 'cursor', position: CENTER }]);
    });

    it('shows the cursor of another participant where it moved', () => {
      const { controller, lastSocket } = setupWithSarah();
      const onCursors = vi.fn();

      controller.subscribeCursors(onCursors);
      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });

      expect(controller.getCursors()).toEqual([
        { participantId: SARAH.id, position: CENTER, isAway: false }
      ]);
      expect(onCursors).toHaveBeenCalledOnce();
    });

    it('shows the cursor as away after dur-away (5 s) without a move, not a moment before', () => {
      const { controller, lastSocket } = setupWithSarah();

      expect(CURSOR_AWAY_DELAY_MS).toBe(5_000);

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      vi.advanceTimersByTime(CURSOR_AWAY_DELAY_MS - 1);

      expect(controller.getCursors()[0]?.isAway).toBe(false);

      vi.advanceTimersByTime(1);

      expect(controller.getCursors()[0]?.isAway).toBe(true);
    });

    it('keeps the cursor active without an away delay, as when the token cannot be read', () => {
      const { controller, lastSocket } = setupWithSarah({ cursorAwayDelayMs: undefined });

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      // Twice the delay, which stays under the heartbeat that would drop a silent connection.
      vi.advanceTimersByTime(CURSOR_AWAY_DELAY_MS * 2);

      expect(controller.getCursors()).toEqual([
        { participantId: SARAH.id, position: CENTER, isAway: false }
      ]);
    });

    it('takes the cursor off once it leaves the calculator', () => {
      const { controller, lastSocket } = setupWithSarah();

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: null });

      expect(controller.getCursors()).toEqual([]);
    });

    it.each([
      ['this browser', OWN_ID],
      ['a participant the page does not know', 'stranger'],
      ['a participant whose seat waits for them', 'away-id']
    ])('shows no cursor of %s', (_, participantId) => {
      const { controller, lastSocket } = setupOnJoin();
      const away = buildParticipant({ id: 'away-id', isConnected: false });

      controller.join('Karim');
      lastSocket().receive(buildWelcome({ participants: [HOST, away, OWN] }));
      lastSocket().receive({ type: 'cursor', participantId, position: CENTER });

      expect(controller.getCursors()).toEqual([]);
    });

    it('takes off the cursor of a participant who left or whose connection dropped', () => {
      const { controller, lastSocket } = setupWithSarah();
      const karima = buildParticipant({ id: 'karima', name: 'Karima', color: 'peer-3' });

      lastSocket().receive({
        type: 'participants',
        participants: [HOST, SARAH, OWN, karima],
        guestRole: 'calculate'
      });
      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      lastSocket().receive({ type: 'cursor', participantId: 'karima', position: CORNER });
      lastSocket().receive({
        type: 'participants',
        participants: [HOST, OWN, { ...karima, isConnected: false }],
        guestRole: 'calculate'
      });

      expect(controller.getCursors()).toEqual([]);
    });

    it('takes every cursor off when the connection drops, and shows none meanwhile', () => {
      const { controller, lastSocket } = setupWithSarah();
      const socket = lastSocket();

      socket.receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      socket.disconnect();
      socket.receive({ type: 'cursor', participantId: SARAH.id, position: CORNER });

      expect(controller.getCursors()).toEqual([]);
    });

    it('takes every cursor off when the participant leaves the session', () => {
      const { controller, lastSocket } = setupWithSarah();

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      controller.leave();

      expect(controller.getCursors()).toEqual([]);
    });

    it('names who pressed the last key the session applied', () => {
      const { controller, lastSocket, store } = setupWithSarah();

      expect(controller.getSnapshot()).toMatchObject({ lastKeyBy: null });

      sarahPresses(lastSocket());

      expect(controller.getSnapshot()).toMatchObject({ lastKeyBy: SARAH.id });

      store.dispatch(pressDigit('1'));

      expect(controller.getSnapshot()).toMatchObject({ lastKeyBy: SARAH.id });

      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-9', 'digit-1']),
        key: 'digit-1',
        by: OWN_ID
      });

      expect(controller.getSnapshot()).toMatchObject({ lastKeyBy: OWN_ID });
    });

    it('keeps the same view for a second key of the same participant', () => {
      const { controller, lastSocket } = setupWithSarah();

      sarahPresses(lastSocket());
      const view = controller.getSnapshot();

      sarahPresses(lastSocket());

      expect(controller.getSnapshot()).toBe(view);
    });

    it('names nobody once the connection drops, as the calculator goes on alone', () => {
      const { controller, lastSocket } = setupWithSarah();

      sarahPresses(lastSocket());
      lastSocket().disconnect();

      expect(controller.getSnapshot()).toMatchObject({ connection: 'lost', lastKeyBy: null });
    });

    it('puts the initial of the participant on their key where no cursor of theirs shows', () => {
      const { lastSocket, feedback } = setupWithSarah({ canShowCursors: () => true });

      sarahPresses(lastSocket());

      expect(feedback.playPeerKey).toHaveBeenLastCalledWith(
        expect.objectContaining({ initial: 'S' })
      );
    });

    it('puts no initial on the key of a participant whose cursor shows', () => {
      const { lastSocket, feedback } = setupWithSarah({ canShowCursors: () => true });

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      sarahPresses(lastSocket());

      expect(feedback.playPeerKey).toHaveBeenLastCalledWith(
        expect.objectContaining({ initial: null })
      );
    });

    it('puts the initial on the key of every participant on a screen without cursors', () => {
      const { lastSocket, feedback } = setupWithSarah({ canShowCursors: () => false });

      lastSocket().receive({ type: 'cursor', participantId: SARAH.id, position: CENTER });
      sarahPresses(lastSocket());

      expect(feedback.playPeerKey).toHaveBeenLastCalledWith(
        expect.objectContaining({ initial: 'S' })
      );
    });

    it('puts no initial on the key of a participant the page does not know', () => {
      const { lastSocket, feedback } = setupWithSarah();

      lastSocket().receive({
        type: 'state',
        calculator: stateAfter(['digit-9']),
        key: 'digit-9',
        by: 'stranger'
      });

      expect(feedback.playPeerKey).toHaveBeenLastCalledWith(
        expect.objectContaining({ initial: null })
      );
    });
  });

  describe('a lost connection', () => {
    it('shows the connection lost, and the time of the next attempt', () => {
      const { controller, lastSocket } = setupLive();

      lastSocket().disconnect();

      expect(controller.getSnapshot()).toEqual({
        screen: 'live',
        connection: 'lost',
        retryAt: Date.now() + RETRY_DELAY_MS,
        ...LIVE_SESSION
      });
    });

    it('keeps the calculator here, and sends none of its keys', () => {
      const { store, lastSocket } = setupLive();

      lastSocket().disconnect();
      store.dispatch(pressDigit('8'));

      expect(store.getState().calculator.engine.entry).toBe('8');
      expect(lastSocket().messages).not.toContainEqual({ type: 'key', key: 'digit-8' });
    });

    it('tries again after the delay, with the same seat', () => {
      const { controller, lastSocket, sockets } = setupLive();
      const { secret } = lastSocket().messages.at(-1) as { secret: string };

      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);

      expect(controller.getSnapshot()).toEqual({
        screen: 'live',
        connection: 'reconnecting',
        retryAt: null,
        ...LIVE_SESSION
      });

      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'resume', secret, name: 'Karim' }
      ]);
    });

    it('takes the screen of the session back, replaying nothing, and says so', () => {
      const { controller, store, lastSocket } = setupLive();
      const calculator = stateAfter(['digit-6']);

      lastSocket().disconnect();
      store.dispatch(pressDigit('8'));
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive(buildWelcome({ calculator }));

      expect(controller.getSnapshot()).toMatchObject({ connection: 'online' });
      expect(store.getState().calculator).toEqual(calculator);
      expect(lastSocket().messages).not.toContainEqual({ type: 'key', key: 'digit-8' });
      expect(selectShownToast(store.getState())).toMatchObject({ message: RECONNECTED_TOAST });
    });

    it('says nothing on the first welcome', () => {
      const { store } = setupLive();

      expect(selectShownToast(store.getState())).toBeNull();
    });

    it('counts an attempt without a welcome as failed, and plans the next one', () => {
      const { controller, lastSocket } = setupLive();

      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      vi.advanceTimersByTime(RECONNECT_TIMEOUT_MS);

      expect(controller.getSnapshot()).toMatchObject({ connection: 'lost' });
      expect(lastSocket().isClosedByPage).toBe(true);
    });

    it('tries at once on « Réessayer »', () => {
      const { controller, lastSocket, sockets } = setupLive();

      lastSocket().disconnect();
      controller.retry();

      expect(controller.getSnapshot()).toMatchObject({ connection: 'reconnecting' });
      expect(sockets).toHaveLength(2);
    });

    it('drops at once when the browser goes offline, and tries at once when it is back', () => {
      const { controller, network, sockets } = setupLive();

      network.dispatchEvent(new Event('offline'));

      expect(controller.getSnapshot()).toMatchObject({ connection: 'lost' });

      network.dispatchEvent(new Event('online'));

      expect(controller.getSnapshot()).toMatchObject({ connection: 'reconnecting' });
      expect(sockets).toHaveLength(2);
    });

    it('ignores the network events outside a session', () => {
      const { controller, network, sockets } = setupOnJoin();

      network.dispatchEvent(new Event('offline'));
      network.dispatchEvent(new Event('online'));

      expect(controller.getSnapshot()).toMatchObject({ screen: 'join' });
      expect(sockets).toHaveLength(1);
    });

    it('shows the page of a seat lost after the minute', () => {
      const { controller, lastSocket } = setupLive();

      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive({ type: 'closed', reason: 'disconnected' });

      expect(controller.getSnapshot()).toMatchObject({ screen: 'closed', reason: 'disconnected' });
    });
  });

  describe('the history', () => {
    /** The participants of the session, Sarah included. */
    const WITH_SARAH = buildWelcome({ participants: [HOST, OWN, SARAH] });

    /** Builds the result of `12 + 3 =` that the session sends, pressed by a participant. */
    const buildResult = (by: string) => ({
      type: 'result',
      calculation: {
        expression: [
          { type: 'number', value: '12' },
          { type: 'operator', operator: '+' },
          { type: 'number', value: '3' }
        ],
        result: '15',
        isResultRounded: false
      },
      by
    });

    /** The participant of this browser, as the history keeps it. */
    const SELF_AUTHOR = { initial: 'K', color: 'peer-2', isSelf: true };

    /** Types `12 + 3 =` on the calculator of this browser. */
    const typeTwelvePlusThree = (store: ReturnType<typeof setup>['store']) => {
      store.dispatch(pressDigit('1'));
      store.dispatch(pressDigit('2'));
      store.dispatch(pressOperator(OPERATORS.ADD));
      store.dispatch(pressDigit('3'));
      store.dispatch(pressEquals());
    };

    it('lets the session record the calculations once it welcomes this browser', () => {
      const { store } = setupLive();

      expect(store.getState().history.sessionRecording).toEqual({
        author: SELF_AUTHOR,
        isOnline: true
      });
    });

    it('keeps the initial of another participant, and their first name in memory only', () => {
      const { store, lastSocket } = setupLive(WITH_SARAH);

      lastSocket().receive(buildResult(PEER_ID));
      const { entries, sessionAuthorNames } = store.getState().history;

      expect(entries).toEqual([
        expect.objectContaining({
          result: '15',
          author: { initial: 'S', color: 'peer-1', isSelf: false }
        })
      ]);
      expect(sessionAuthorNames).toEqual({ [entries[0].id]: 'Sarah' });
    });

    it('keeps the result of this browser once the session sends it, and only then', () => {
      const { store, lastSocket } = setupLive();

      typeTwelvePlusThree(store);
      const before = store.getState().history.entries;
      lastSocket().receive(buildResult(OWN_ID));

      expect(before).toEqual([]);
      expect(store.getState().history.entries).toMatchObject([
        { result: '15', author: SELF_AUTHOR }
      ]);
    });

    it('finds a participant who came after the welcome', () => {
      const { store, lastSocket } = setupLive();

      lastSocket().receive({
        type: 'participants',
        participants: [HOST, OWN, SARAH],
        guestRole: 'calculate'
      });
      lastSocket().receive(buildResult(PEER_ID));

      expect(store.getState().history.entries[0].author).toMatchObject({ initial: 'S' });
      expect(Object.values(store.getState().history.sessionAuthorNames)).toEqual(['Sarah']);
    });

    it('keeps a result without author when nobody has its identifier', () => {
      const { store, lastSocket } = setupLive();

      lastSocket().receive(buildResult('gone-id'));

      expect(store.getState().history.entries).toHaveLength(1);
      expect(store.getState().history.entries[0]).not.toHaveProperty('author');
    });

    it('keeps no result before the welcome', () => {
      const { controller, store, lastSocket } = setupOnJoin();

      controller.join('Karim');
      lastSocket().receive(buildResult(HOST_ID));

      expect(store.getState().history.entries).toEqual([]);
    });

    it('records the calculations made here while the connection is lost, as this browser', () => {
      const { store, lastSocket } = setupLive();

      lastSocket().disconnect();
      typeTwelvePlusThree(store);

      expect(store.getState().history.sessionRecording).toEqual({
        author: SELF_AUTHOR,
        isOnline: false
      });
      expect(store.getState().history.entries).toMatchObject([
        { result: '15', author: SELF_AUTHOR }
      ]);
    });

    it('lets the session record again once it welcomes this browser back', () => {
      const { store, lastSocket } = setupLive();

      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive(buildWelcome());

      expect(store.getState().history.sessionRecording).toMatchObject({ isOnline: true });
    });

    it('records alone again and forgets the first names once the session closes', () => {
      const { store, lastSocket } = setupLive(WITH_SARAH);

      lastSocket().receive(buildResult(PEER_ID));
      lastSocket().receive({ type: 'closed', reason: 'ended', hostName: 'Adam' });

      expect(store.getState().history.sessionRecording).toBeNull();
      expect(store.getState().history.sessionAuthorNames).toEqual({});
      expect(store.getState().history.entries[0].author).toMatchObject({ initial: 'S' });
    });

    it('records the calculations alone again once the client stops', () => {
      const { controller, store } = setupLive();

      controller.stop();

      expect(store.getState().history.sessionRecording).toBeNull();
    });
  });

  describe('leaving', () => {
    it('cancels the look at the session for the solo calculator', () => {
      const { controller, lastSocket, goToSolo } = setup();

      controller.start();
      controller.cancel();

      expect(controller.getSnapshot()).toEqual({ screen: 'solo' });
      expect(goToSolo).toHaveBeenCalledOnce();
      expect(lastSocket().isClosedByPage).toBe(true);
    });

    it('cancels the entry back to « Rejoindre », giving the seat up', () => {
      const { controller, lastSocket, storage } = setupOnJoin();

      controller.join('Karim');
      controller.cancel();

      expect(lastSocket().messages.at(-1)).toEqual({ type: 'leave' });
      expect(controller.getSnapshot()).toEqual({ screen: 'join', participants: [HOST, SARAH] });
      expect(readSeat({ storage, sessionId: SESSION_ID })).toMatchObject({ name: null });
    });

    it('cancels an entry after a reload by looking at the session', () => {
      const { controller, storage, sockets } = setup();

      storage.setItem(STORAGE_KEY, JSON.stringify({ secret: SECRET, name: 'Karim' }));
      controller.start();
      controller.cancel();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'connecting', isPeeking: true });
      expect(sockets).toHaveLength(2);
    });

    it('cancels nothing outside Connecting', () => {
      const { controller } = setupOnJoin();

      controller.cancel();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'join' });
    });

    it('leaves the session for the solo calculator', () => {
      const { controller, lastSocket, storage, goToSolo, openHistory, store } = setupLive();
      const socket = lastSocket();

      controller.leave();
      store.dispatch(pressDigit('2'));

      expect(socket.messages).toContainEqual({ type: 'leave' });
      expect(socket.messages).not.toContainEqual({ type: 'key', key: 'digit-2' });
      expect(socket.isClosedByPage).toBe(true);
      expect(storage.getItem(STORAGE_KEY)).toBeNull();
      expect(goToSolo).toHaveBeenCalledOnce();
      expect(openHistory).not.toHaveBeenCalled();
      expect(controller.getSnapshot()).toEqual({ screen: 'solo' });
    });

    it('opens the history when asked', () => {
      const { controller, lastSocket, openHistory } = setup();

      controller.start();
      lastSocket().open();
      lastSocket().receive({ type: 'closed', reason: 'inactive' });
      controller.leave({ opensHistory: true });

      expect(openHistory).toHaveBeenCalledOnce();
      expect(lastSocket().messages).not.toContainEqual({ type: 'leave' });
    });
  });

  describe('trying again from the page of an error', () => {
    it('looks at a full session again', () => {
      const { controller, lastSocket, sockets } = setup();

      controller.start();
      lastSocket().open();
      lastSocket().receive({ type: 'closed', reason: 'full' });
      controller.retry();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'connecting', isPeeking: true });
      expect(sockets).toHaveLength(2);
    });

    it('enters again with the first name already given', () => {
      const { controller, lastSocket } = setupOnJoin();

      controller.join('Karim');
      lastSocket().receive({ type: 'closed', reason: 'full' });
      controller.retry();
      lastSocket().open();

      expect(lastSocket().messages).toEqual([
        expect.objectContaining({ type: 'hello', name: 'Karim' })
      ]);
    });

    it('does nothing on the page « Rejoindre »', () => {
      const { controller, sockets } = setupOnJoin();

      controller.retry();

      expect(sockets).toHaveLength(1);
    });
  });

  describe('hosting', () => {
    it('shows the solo calculator before it starts, rather than Connecting', () => {
      const { controller } = setup({ startsHosting: true, createId: createIds() });

      expect(controller.getSnapshot()).toEqual({ screen: 'solo' });
    });

    it('prepares a session with a new link, and opens nothing', () => {
      const { controller, sockets, goToSession } = setupHosting();

      expect(controller.getSnapshot()).toEqual({
        screen: 'hosting',
        sessionId: HOSTED_ID,
        guestRole: 'calculate',
        isCreating: false
      });
      expect(sockets).toHaveLength(0);
      expect(goToSession).not.toHaveBeenCalled();
    });

    it('creates the session with the first name the first time its link is given out', () => {
      const { controller, lastSocket, sockets, goToSession, storage } = setupHosting();

      expect(controller.create('  Adam ')).toBe(true);
      expect(goToSession).toHaveBeenCalledExactlyOnceWith(HOSTED_ID);
      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', isCreating: true });
      expect(readSeat({ storage, sessionId: HOSTED_ID })).toEqual({
        secret: HOST_SECRET,
        name: 'Adam',
        hostName: 'Adam'
      });

      lastSocket().open();

      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'create', secret: HOST_SECRET, name: 'Adam' }
      ]);
      expect(controller.create('Adam')).toBe(true);
      expect(sockets).toHaveLength(1);
    });

    it.each([
      ['an empty first name', ''],
      ['spaces only', '   '],
      ['a first name too long', 'a'.repeat(31)]
    ])('creates nothing with %s', (_, name) => {
      const { controller, sockets, goToSession } = setupHosting();

      expect(controller.create(name)).toBe(false);
      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', isCreating: false });
      expect(sockets).toHaveLength(0);
      expect(goToSession).not.toHaveBeenCalled();
    });

    it('creates nothing outside a session being prepared', () => {
      const { controller, sockets } = setupLive();

      expect(controller.create('Adam')).toBe(false);
      expect(sockets).toHaveLength(1);
    });

    it('enters the session it created, as its host', () => {
      const { controller } = setupHostLive({ participants: [HOST] });

      expect(controller.getSnapshot()).toEqual({
        screen: 'live',
        connection: 'online',
        retryAt: null,
        sessionId: HOSTED_ID,
        participants: [HOST],
        you: HOST_ID,
        guestRole: 'calculate',
        lastKeyBy: null,
        joinedAt: expect.any(Number)
      });
    });

    it('sends the role of the guests chosen before the session existed, once in it', () => {
      const { controller, lastSocket } = setupHosting();

      controller.chooseGuestRole('watch');

      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', guestRole: 'watch' });

      controller.create('Adam');
      lastSocket().open();
      lastSocket().receive({
        type: 'welcome',
        you: HOST_ID,
        calculator: EMPTY_CALCULATOR,
        participants: [HOST],
        guestRole: 'calculate'
      });

      expect(lastSocket().messages.at(-1)).toEqual({ type: 'guestRole', role: 'watch' });
      expect(controller.getSnapshot()).toMatchObject({ screen: 'live', guestRole: 'watch' });
    });

    it('sends no role when the host came back to the one of the session', () => {
      const { controller, lastSocket } = setupHosting();

      controller.chooseGuestRole('watch');
      controller.chooseGuestRole('calculate');
      controller.create('Adam');
      lastSocket().open();
      lastSocket().receive({
        type: 'welcome',
        you: HOST_ID,
        calculator: EMPTY_CALCULATOR,
        participants: [HOST],
        guestRole: 'calculate'
      });

      expect(lastSocket().messages).toHaveLength(1);
    });

    it('tries to create the session again after a dropped connection, with the same secret', () => {
      const { controller, lastSocket, sockets } = setupHosting();

      controller.create('Adam');
      lastSocket().disconnect();
      vi.advanceTimersByTime(RETRY_DELAY_MS - 1);

      expect(sockets).toHaveLength(1);

      vi.advanceTimersByTime(1);
      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'create', secret: HOST_SECRET, name: 'Adam' }
      ]);
      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', isCreating: true });
    });

    it('goes back to the solo calculator when the host gives up before the link is out', () => {
      const { controller, sockets } = setupHosting();

      controller.leave();

      expect(controller.getSnapshot()).toEqual({ screen: 'solo' });
      expect(sockets).toHaveLength(0);
    });

    it('prepares a new session from the solo calculator', () => {
      const { controller } = setupLive();

      controller.leave();
      controller.host();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', isCreating: false });
      expect(controller.getSnapshot()).not.toMatchObject({ sessionId: SESSION_ID });
    });

    it('keeps a session that runs, or one being prepared, when asked to host', () => {
      const live = setupLive();
      const hosting = setupHosting();

      live.controller.host();
      hosting.controller.host();

      expect(live.controller.getSnapshot()).toMatchObject({ screen: 'live' });
      expect(hosting.controller.getSnapshot()).toMatchObject({
        screen: 'hosting',
        sessionId: HOSTED_ID
      });
    });

    it('enters the session it created again when it starts over', () => {
      const { controller, lastSocket } = setupHostLive();

      controller.stop();
      controller.start();
      lastSocket().open();

      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'create', secret: HOST_SECRET, name: 'Adam' }
      ]);
    });

    it('prepares another session when it starts over before the link was out', () => {
      const { controller } = setupHosting({
        createId: (() => {
          const ids = [HOSTED_ID, HOST_SECRET, SESSION_ID, SECRET];

          return () => ids.shift() ?? SECRET;
        })()
      });

      controller.stop();
      controller.start();

      expect(controller.getSnapshot()).toMatchObject({ screen: 'hosting', sessionId: SESSION_ID });
    });
  });

  describe('the commands of the host', () => {
    it('chooses the role of the guests at once, and tells the session', () => {
      const { controller, lastSocket } = setupHostLive();

      controller.chooseGuestRole('watch');

      expect(lastSocket().messages.at(-1)).toEqual({ type: 'guestRole', role: 'watch' });
      expect(controller.getSnapshot()).toMatchObject({ guestRole: 'watch' });
    });

    it('sends nothing for the role the guests already have', () => {
      const { controller, lastSocket } = setupHostLive();
      const sentCount = lastSocket().sent.length;

      controller.chooseGuestRole('calculate');

      expect(lastSocket().sent).toHaveLength(sentCount);
    });

    it('removes a guest at once, with a toast, and tells no departure after', () => {
      const { controller, lastSocket, store } = setupHostLive();

      controller.remove(PEER_ID);

      expect(lastSocket().messages.at(-1)).toEqual({ type: 'remove', participantId: PEER_ID });
      expect(controller.getSnapshot()).toMatchObject({ participants: [HOST] });
      expect(selectShownToast(store.getState())).toMatchObject({
        message: 'Vous avez retiré Sarah de la session'
      });

      lastSocket().receive({ type: 'participants', participants: [HOST], guestRole: 'calculate' });

      expect(selectShownToast(store.getState())).toMatchObject({
        message: 'Vous avez retiré Sarah de la session'
      });
    });

    it('removes neither the host nor someone who is not in the session', () => {
      const { controller, lastSocket } = setupHostLive();
      const sentCount = lastSocket().sent.length;

      controller.remove(HOST_ID);
      controller.remove('nobody');
      controller.remove('');

      expect(lastSocket().sent).toHaveLength(sentCount);
      expect(controller.getSnapshot()).toMatchObject({ participants: [HOST, SARAH] });
    });

    it('ends the session for everyone, then opens the solo calculator', () => {
      const { controller, lastSocket, goToSolo, storage } = setupHostLive();
      const socket = lastSocket();

      controller.end();

      expect(socket.messages.at(-1)).toEqual({ type: 'end' });
      expect(socket.isClosedByPage).toBe(true);
      expect(goToSolo).toHaveBeenCalledOnce();
      expect(controller.getSnapshot()).toEqual({ screen: 'solo' });
      expect(readSeat({ storage, sessionId: HOSTED_ID })).toBeNull();
    });

    it('ignores the commands of the host from a guest', () => {
      const { controller, lastSocket } = setupLive(
        buildWelcome({ participants: [HOST, OWN, SARAH] })
      );
      const sentCount = lastSocket().sent.length;

      controller.chooseGuestRole('watch');
      controller.remove(PEER_ID);
      controller.end();

      expect(lastSocket().sent).toHaveLength(sentCount);
      expect(controller.getSnapshot()).toMatchObject({
        screen: 'live',
        guestRole: 'calculate',
        participants: [HOST, OWN, SARAH]
      });
    });

    it('sends no command of the host while the connection is lost', () => {
      const { controller, lastSocket, goToSolo } = setupHostLive();
      const socket = lastSocket();
      const sentCount = socket.sent.length;

      socket.disconnect();
      controller.chooseGuestRole('watch');
      controller.remove(PEER_ID);
      controller.end();

      expect(socket.sent).toHaveLength(sentCount);
      expect(goToSolo).not.toHaveBeenCalled();
      expect(controller.getSnapshot()).toMatchObject({ screen: 'live', connection: 'lost' });
    });
  });

  describe('a new first name', () => {
    it('tells the session, and shows it at once', () => {
      const { controller, lastSocket, storage } = setupHostLive();

      expect(controller.rename(' Adèle ')).toBe(true);
      expect(lastSocket().messages.at(-1)).toEqual({ type: 'rename', name: 'Adèle' });
      expect(controller.getSnapshot()).toMatchObject({
        participants: [{ ...HOST, name: 'Adèle' }, SARAH]
      });
      expect(readSeat({ storage, sessionId: HOSTED_ID })).toMatchObject({
        name: 'Adèle',
        hostName: 'Adèle'
      });
    });

    it('keeps the first name of the host for a guest who changes theirs', () => {
      const { controller, storage, lastSocket } = setupLive();

      controller.rename('Karima');

      expect(lastSocket().messages.at(-1)).toEqual({ type: 'rename', name: 'Karima' });
      expect(readSeat({ storage, sessionId: SESSION_ID })).toMatchObject({
        name: 'Karima',
        hostName: 'Adam'
      });
    });

    it('sends nothing for the same first name, and refuses an empty one', () => {
      const { controller, lastSocket } = setupHostLive();
      const sentCount = lastSocket().sent.length;

      expect(controller.rename('Adam')).toBe(true);
      expect(controller.rename('   ')).toBe(false);
      expect(controller.rename('a'.repeat(31))).toBe(false);
      expect(lastSocket().sent).toHaveLength(sentCount);
    });

    it('changes nothing outside a session', () => {
      const { controller, sockets } = setupHosting();

      expect(controller.rename('Adam')).toBe(false);
      expect(sockets).toHaveLength(0);
    });

    it('tells the session a first name changed while the connection was lost, once back', () => {
      const { controller, lastSocket } = setupHostLive();

      lastSocket().disconnect();
      controller.rename('Adèle');
      vi.advanceTimersByTime(RETRY_DELAY_MS);
      lastSocket().open();
      lastSocket().receive({
        type: 'welcome',
        you: HOST_ID,
        calculator: EMPTY_CALCULATOR,
        participants: [HOST, SARAH],
        guestRole: 'calculate'
      });

      expect(lastSocket().messages).toEqual([
        { type: 'hello', intent: 'resume', secret: HOST_SECRET, name: 'Adèle' },
        { type: 'rename', name: 'Adèle' }
      ]);
    });
  });

  describe('the participants', () => {
    it('shows the new participants and the role of the guests', () => {
      const { controller, lastSocket } = setupLive();

      lastSocket().receive({
        type: 'participants',
        participants: [HOST, OWN, SARAH],
        guestRole: 'watch'
      });

      expect(controller.getSnapshot()).toMatchObject({
        screen: 'live',
        participants: [HOST, OWN, SARAH],
        guestRole: 'watch'
      });
    });

    it('tells who left the session', () => {
      const { lastSocket, store } = setupLive(buildWelcome({ participants: [HOST, OWN, SARAH] }));

      lastSocket().receive({ type: 'participants', participants: [HOST, OWN], guestRole: 'watch' });

      expect(selectShownToast(store.getState())).toMatchObject({
        message: 'Sarah a quitté la session'
      });
    });

    it('tells nothing when someone arrives or loses their connection', () => {
      const { lastSocket, store } = setupLive();

      lastSocket().receive({
        type: 'participants',
        participants: [{ ...HOST, isConnected: false }, OWN, SARAH],
        guestRole: 'calculate'
      });

      expect(selectShownToast(store.getState())).toBeNull();
    });
  });

  describe('its subscribers', () => {
    it('calls them at each change, until they stop', () => {
      const { controller, lastSocket } = setup();
      const listener = vi.fn();
      const stop = controller.subscribe(listener);

      controller.start();
      lastSocket().open();
      lastSocket().receive({ type: 'preview', participants: [HOST] });
      stop();
      controller.join('Karim');

      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('gives the same view until it changes', () => {
      const { controller } = setupOnJoin();

      expect(controller.getSnapshot()).toBe(controller.getSnapshot());
    });
  });

  describe('stopping', () => {
    it('closes the connection and plans nothing more', () => {
      const { controller, lastSocket, sockets, store } = setupLive();

      lastSocket().disconnect();
      controller.stop();
      vi.advanceTimersByTime(RETRY_DELAY_MS * 3);
      store.dispatch(pressDigit('4'));

      expect(sockets).toHaveLength(1);
    });

    it('starts over after a stop', () => {
      const { controller, sockets, lastSocket } = setup();

      controller.start();
      controller.stop();
      controller.start();
      lastSocket().open();

      expect(sockets).toHaveLength(2);
      expect(sockets[0].isClosedByPage).toBe(true);
      expect(lastSocket().messages).toEqual([{ type: 'peek' }]);
    });

    it('follows the network no more', () => {
      const { controller, network, sockets } = setupLive();

      controller.stop();
      network.dispatchEvent(new Event('offline'));
      network.dispatchEvent(new Event('online'));

      expect(sockets).toHaveLength(1);
    });
  });
});
