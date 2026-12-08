import { INACTIVITY_CLOSE_MS, SEAT_KEPT_MS } from '../../src/features/session/constants';
import type {
  ClientMessage,
  JoinIntent,
  ParticipantsMessage,
  WelcomeMessage
} from '../../src/features/session/types';
import {
  FakeSocket,
  SOCKET_CLOSED,
  stubWebSocketRuntime,
  type UpgradedResponse,
  type WebSocketRuntime
} from '../testing/webSocketRuntime';
import type { Env } from '../types';
import { CalculatorSession } from './CalculatorSession';
import {
  ACTIVITY_STORAGE_KEY,
  ACTIVITY_WRITE_INTERVAL_MS,
  CLOSED_SESSION_KEPT_MS,
  SESSION_STORAGE_KEY
} from './constants';
import { SECRETS } from './testUtils';

const START = Date.UTC(2026, 11, 8, 10);

/** The storage of a Durable Object, in memory, which counts its writes. */
class FakeStorage {
  values = new Map<string, unknown>();
  alarm: number | null = null;
  writes: string[] = [];
  /** What a write throws, as past the daily rows of the Workers Free plan, or `null`. */
  failure: Error | null = null;

  async get(key: string) {
    return structuredClone(this.values.get(key));
  }

  async put(key: string, value: unknown) {
    if (this.failure) {
      throw this.failure;
    }

    this.writes.push(key);
    this.values.set(key, structuredClone(value));
  }

  async deleteAll() {
    this.values.clear();
  }

  async getAlarm() {
    return this.alarm;
  }

  async setAlarm(time: number) {
    this.alarm = time;
  }

  async deleteAlarm() {
    this.alarm = null;
  }
}

/** The state of a Durable Object: its storage and its WebSockets, which survive a restart. */
const createState = ({ storage = new FakeStorage(), sockets = [] as FakeSocket[] } = {}) => {
  const state = {
    storage,
    sockets,
    ready: Promise.resolve() as Promise<unknown>,
    setWebSocketAutoResponse: vi.fn(),
    acceptWebSocket: (socket: FakeSocket) => sockets.push(socket),
    getWebSockets: () => sockets,
    blockConcurrencyWhile: (callback: () => Promise<unknown>) => {
      state.ready = callback();

      return state.ready;
    }
  };

  return state;
};

type FakeState = ReturnType<typeof createState>;

/** Starts the Durable Object on a state, once it has read its storage. */
const startSession = async (state: FakeState = createState()) => {
  const session = new CalculatorSession(state as unknown as DurableObjectState, {} as Env);

  await state.ready;

  return session;
};

/** The WebSockets that the session opened. */
let runtime: WebSocketRuntime;

/** Opens a WebSocket to the session, as a browser does through the Worker. */
const connect = async (session: CalculatorSession) => {
  await session.fetch(
    new Request('https://calculator.issoufi.fr/session/q7Hk2Lm9Xa4TbN8vRc3PwE', {
      headers: { Upgrade: 'websocket' }
    })
  );

  if (!runtime.lastServerSocket) {
    throw new Error('The session opened no WebSocket.');
  }

  return { socket: runtime.lastServerSocket };
};

/** Parameters of {@link drop}. */
interface DropParams {
  /** The session. */
  session: CalculatorSession;
  /** The connection that drops. */
  socket: FakeSocket;
}

/** Drops a connection, as a browser that loses its network does. */
const drop = async ({ session, socket }: DropParams) => {
  socket.readyState = SOCKET_CLOSED;
  await session.webSocketClose(socket as unknown as WebSocket);
};

/** Parameters of {@link say}. */
interface SayParams {
  /** The session. */
  session: CalculatorSession;
  /** The connection of the browser. */
  socket: FakeSocket;
  /** The message, sent as JSON. */
  message: ClientMessage | Record<string, unknown>;
}

/** Sends a message of a browser to the session. */
const say = ({ session, socket, message }: SayParams) =>
  session.webSocketMessage(socket as unknown as WebSocket, JSON.stringify(message));

/** Parameters of {@link enter}. */
interface EnterParams {
  /** The session. */
  session: CalculatorSession;
  /** Secret of the browser. */
  secret: string;
  /** First name. */
  name: string;
  /** How the browser enters. */
  intent?: JoinIntent;
}

/** Opens a connection and says hello, as a browser that enters the session does. */
const enter = async ({ session, secret, name, intent = 'join' }: EnterParams) => {
  const { socket } = await connect(session);

  await say({ session, socket, message: { type: 'hello', intent, secret, name } });

  return socket;
};

/** Gives the welcome a connection received, which names its participant. */
const welcomeOf = (socket: FakeSocket) =>
  socket.sent.find((message): message is WelcomeMessage => message.type === 'welcome');

/** Starts a session with Adam as its host and Sarah as a guest. */
const startWithGuest = async (state: FakeState = createState()) => {
  const session = await startSession(state);
  const adam = await enter({ session, secret: SECRETS.adam, name: 'Adam', intent: 'create' });
  const sarah = await enter({ session, secret: SECRETS.sarah, name: 'Sarah' });

  return { state, session, adam, sarah };
};

/** Moves the clock of the tests forward. */
const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: START });
  runtime = stubWebSocketRuntime();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CalculatorSession', () => {
  describe('a request', () => {
    it('answers the heartbeat of the browsers without waking up', async () => {
      const state = createState();

      await startSession(state);

      expect(state.setWebSocketAutoResponse).toHaveBeenCalledWith({
        request: 'ping',
        response: 'pong'
      });
    });

    it('opens a WebSocket that waits for its hello', async () => {
      const state = createState();
      const session = await startSession(state);

      const response = (await session.fetch(
        new Request('https://calculator.issoufi.fr/session/q7Hk2Lm9Xa4TbN8vRc3PwE', {
          headers: { Upgrade: 'WebSocket' }
        })
      )) as UpgradedResponse;

      expect(response.upgradedStatus).toBe(101);
      expect(response.upgradedSocket).toBeInstanceOf(FakeSocket);
      expect(state.sockets).toHaveLength(1);
      expect(state.sockets[0]).not.toBe(response.upgradedSocket);
      expect(state.sockets[0].deserializeAttachment()).toEqual({
        participantId: null,
        lastActivityAt: 0
      });
    });

    it('refuses a request that does not open a WebSocket', async () => {
      const session = await startSession();

      const response = await session.fetch(new Request('https://calculator.issoufi.fr/session/x'));

      expect(response.status).toBe(426);
      expect(response.headers.get('Upgrade')).toBe('websocket');
    });
  });

  describe('the check of the uptime monitor', () => {
    /** Spies on every method of the storage that writes. */
    const spyOnWrites = (storage: FakeStorage) => [
      vi.spyOn(storage, 'put'),
      vi.spyOn(storage, 'deleteAll'),
      vi.spyOn(storage, 'setAlarm'),
      vi.spyOn(storage, 'deleteAlarm')
    ];

    it('reads the state of an empty session and writes nothing', async () => {
      const storage = new FakeStorage();
      const session = await startSession(createState({ storage }));
      const read = vi.spyOn(storage, 'get');
      const writes = spyOnWrites(storage);

      await expect(session.checkStorage()).resolves.toBeUndefined();

      expect(read).toHaveBeenCalledExactlyOnceWith(SESSION_STORAGE_KEY);
      for (const write of writes) {
        expect(write).not.toHaveBeenCalled();
      }
      expect(storage.values.size).toBe(0);
      expect(storage.alarm).toBeNull();
    });

    it('leaves a session that the object holds as it is', async () => {
      const { state, adam } = await startWithGuest();
      const valuesBefore = structuredClone(state.storage.values);
      const alarmBefore = state.storage.alarm;
      const sentBefore = adam.sent.length;
      const writes = spyOnWrites(state.storage);
      const restarted = await startSession(state);

      await restarted.checkStorage();

      for (const write of writes) {
        expect(write).not.toHaveBeenCalled();
      }
      expect(state.storage.values).toEqual(valuesBefore);
      expect(state.storage.alarm).toBe(alarmBefore);
      expect(adam.sent).toHaveLength(sentBefore);
      expect(adam.closedWith).toBeNull();
    });

    it('fails as the storage does, such as past the daily rows read of the free plan', async () => {
      const storage = new FakeStorage();
      const session = await startSession(createState({ storage }));
      const failure = new Error('Exceeded allowed rows read in Durable Objects free tier.');

      vi.spyOn(storage, 'get').mockRejectedValue(failure);

      await expect(session.checkStorage()).rejects.toBe(failure);
    });
  });

  describe('a hello', () => {
    it('creates the session, sets its alarm and keeps it in the storage', async () => {
      const state = createState();
      const session = await startSession(state);

      const adam = await enter({ session, secret: SECRETS.adam, name: 'Adam', intent: 'create' });

      expect(adam.last).toMatchObject({
        type: 'welcome',
        participants: [{ name: 'Adam', color: 'ink', isHost: true, isConnected: true }],
        guestRole: 'calculate'
      });
      expect(state.storage.values.get(SESSION_STORAGE_KEY)).toMatchObject({ status: 'open' });
      expect(state.storage.alarm).toBe(START + INACTIVITY_CLOSE_MS);
      expect(adam.deserializeAttachment()).toEqual({
        participantId: welcomeOf(adam)?.you,
        lastActivityAt: START
      });
    });

    it('lets a guest in and shows them to the host', async () => {
      const { adam, sarah } = await startWithGuest();

      expect(welcomeOf(sarah)?.participants.map(({ name, color }) => [name, color])).toEqual([
        ['Adam', 'ink'],
        ['Sarah', 'peer-1']
      ]);
      expect(adam.last).toMatchObject({
        type: 'participants',
        participants: [{}, { name: 'Sarah' }]
      });
    });

    it('refuses a browser at a link where no session runs, and closes it', async () => {
      const session = await startSession();

      const socket = await enter({ session, secret: SECRETS.zoe, name: 'Zoé' });

      expect(socket.sent).toEqual([{ type: 'closed', reason: 'unknown' }]);
      expect(socket.closedWith).toEqual({ code: 1000, reason: 'Session closed' });
    });

    it('refuses a fifth participant as a full session', async () => {
      const { session } = await startWithGuest();

      await enter({ session, secret: SECRETS.leo, name: 'Léo' });
      await enter({ session, secret: SECRETS.mia, name: 'Mia' });
      const zoe = await enter({ session, secret: SECRETS.zoe, name: 'Zoé' });

      expect(zoe.sent).toEqual([{ type: 'closed', reason: 'full' }]);
      expect(zoe.closedWith?.code).toBe(1000);
    });

    it('closes the older connection of a browser that enters again, without a drop', async () => {
      const { session, adam, sarah } = await startWithGuest();
      const sentToAdam = adam.sent.length;

      const again = await enter({ session, secret: SECRETS.sarah, name: 'Sarah' });

      await drop({ session, socket: sarah });
      const participantsSent = adam.sent
        .slice(sentToAdam)
        .filter((message): message is ParticipantsMessage => message.type === 'participants');

      expect(sarah.closedWith).toEqual({ code: 1000, reason: 'Replaced by a newer connection' });
      expect(welcomeOf(again)?.you).toBe(welcomeOf(sarah)?.you);
      expect(participantsSent.every(({ participants }) => participants[1].isConnected)).toBe(true);
    });
  });

  describe('a peek', () => {
    it('shows the participants, takes no seat, then lets the same connection say hello', async () => {
      const { state, session, adam } = await startWithGuest();
      const sentToAdam = adam.sent.length;
      const writes = state.storage.writes.length;
      const { socket } = await connect(session);

      await say({ session, socket, message: { type: 'peek' } });

      expect(socket.sent).toEqual([
        {
          type: 'preview',
          participants: [
            expect.objectContaining({ name: 'Adam', color: 'ink', isHost: true }),
            expect.objectContaining({ name: 'Sarah', color: 'peer-1', isConnected: true })
          ]
        }
      ]);
      expect(socket.closedWith).toBeNull();
      expect(adam.sent.length).toBe(sentToAdam);
      expect(state.storage.writes.length).toBe(writes);

      await say({
        session,
        socket,
        message: { type: 'hello', intent: 'join', secret: SECRETS.leo, name: 'Léo' }
      });

      expect(socket.last).toMatchObject({ type: 'welcome' });
    });

    it('tells a browser that no session runs at the link, and closes it', async () => {
      const session = await startSession();
      const { socket } = await connect(session);

      await say({ session, socket, message: { type: 'peek' } });

      expect(socket.sent).toEqual([{ type: 'closed', reason: 'unknown' }]);
      expect(socket.closedWith).toEqual({ code: 1000, reason: 'Session closed' });
    });

    it('tells a browser that the session ended, with the first name of its host', async () => {
      const { session, adam } = await startWithGuest();

      await say({ session, socket: adam, message: { type: 'end' } });
      const { socket } = await connect(session);
      await say({ session, socket, message: { type: 'peek' } });

      expect(socket.sent).toEqual([{ type: 'closed', reason: 'ended', hostName: 'Adam' }]);
    });

    it('closes a connection that peeks after its hello', async () => {
      const { session, sarah } = await startWithGuest();

      await say({ session, socket: sarah, message: { type: 'peek' } });

      expect(sarah.closedWith?.code).toBe(1008);
    });
  });

  describe('a message that the session does not accept', () => {
    it.each([
      ['invalid JSON', '{"type":'],
      ['an unknown type', JSON.stringify({ type: 'state' })],
      ['a key that does not exist', JSON.stringify({ type: 'key', key: 'digit-12' })],
      ['binary data', new ArrayBuffer(4)]
    ])('closes the connection on %s, and the others see the seat wait', async (_, data) => {
      const { session, adam, sarah } = await startWithGuest();

      await session.webSocketMessage(sarah as unknown as WebSocket, data);

      expect(sarah.closedWith).toEqual({ code: 1008, reason: 'Invalid message' });
      expect(adam.last).toMatchObject({
        type: 'participants',
        participants: [{}, { name: 'Sarah', isConnected: false }]
      });
    });

    it('closes a connection that sends a command before its hello', async () => {
      const session = await startSession();
      const { socket } = await connect(session);

      await say({ session, socket, message: { type: 'key', key: 'digit-1' } });

      expect(socket.closedWith?.code).toBe(1008);
      expect(socket.sent).toEqual([]);
    });

    it('closes a connection that says hello twice', async () => {
      const { session, sarah } = await startWithGuest();

      await say({
        session,
        socket: sarah,
        message: { type: 'hello', intent: 'join', secret: SECRETS.leo, name: 'Léo' }
      });

      expect(sarah.closedWith?.code).toBe(1008);
    });
  });

  describe('a command', () => {
    it('applies a key and sends the state to everyone, then keeps it', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      await say({ session, socket: sarah, message: { type: 'key', key: 'digit-7' } });

      const expected = { type: 'state', key: 'digit-7', by: welcomeOf(sarah)?.you };

      expect(adam.last).toMatchObject(expected);
      expect(sarah.last).toMatchObject(expected);
      expect(state.storage.values.get(SESSION_STORAGE_KEY)).toMatchObject({
        calculator: { engine: { entry: '7' } }
      });
    });

    it('relays a cursor to the others, and writes nothing for it', async () => {
      const { state, session, adam, sarah } = await startWithGuest();
      const writes = state.storage.writes.length;
      const sentToSarah = sarah.sent.length;

      await say({
        session,
        socket: sarah,
        message: { type: 'cursor', position: { x: 0.5, y: 0.5 } }
      });

      expect(adam.last).toEqual({
        type: 'cursor',
        participantId: welcomeOf(sarah)?.you,
        position: { x: 0.5, y: 0.5 }
      });
      expect(sarah.sent).toHaveLength(sentToSarah);
      expect(state.storage.writes).toHaveLength(writes);
    });

    it('keeps sending to the others when a connection breaks', async () => {
      const { session, adam, sarah } = await startWithGuest();

      sarah.isBroken = true;
      await say({ session, socket: adam, message: { type: 'key', key: 'digit-1' } });

      expect(adam.last).toMatchObject({ type: 'state', key: 'digit-1' });
      expect(console.error).toHaveBeenCalledWith(
        'A message of the session could not be sent.',
        expect.any(Error)
      );
    });

    it('closes a removed guest, who cannot come back', async () => {
      const { session, adam, sarah } = await startWithGuest();

      await say({
        session,
        socket: adam,
        message: { type: 'remove', participantId: welcomeOf(sarah)?.you ?? '' }
      });
      const again = await enter({ session, secret: SECRETS.sarah, name: 'Sarah' });

      expect(sarah.last).toEqual({ type: 'closed', reason: 'removed', hostName: 'Adam' });
      expect(sarah.closedWith?.code).toBe(1000);
      expect(again.sent).toEqual([{ type: 'closed', reason: 'removed', hostName: 'Adam' }]);
    });

    it('ends the session for everyone, and tells a guest who comes later', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      await say({ session, socket: adam, message: { type: 'end' } });
      const late = await enter({ session, secret: SECRETS.leo, name: 'Léo' });

      for (const socket of [adam, sarah, late]) {
        expect(socket.last).toEqual({ type: 'closed', reason: 'ended', hostName: 'Adam' });
        expect(socket.closedWith?.code).toBe(1000);
      }

      expect(state.storage.values.get(SESSION_STORAGE_KEY)).toEqual({
        status: 'closed',
        reason: 'ended',
        hostName: 'Adam',
        closedAt: START
      });
      // The alarm set for inactivity rings first, finds nothing due and sets the next one.
      expect(state.storage.alarm).toBe(START + INACTIVITY_CLOSE_MS);
      advance(INACTIVITY_CLOSE_MS);
      await session.alarm();
      expect(state.storage.alarm).toBe(START + CLOSED_SESSION_KEPT_MS);
    });

    it('closes a connection whose session ended meanwhile', async () => {
      const { state, sarah } = await startWithGuest();

      state.storage.values.set(SESSION_STORAGE_KEY, {
        status: 'closed',
        reason: 'ended',
        hostName: 'Adam',
        closedAt: START
      });
      const restarted = await startSession(state);

      await say({ session: restarted, socket: sarah, message: { type: 'key', key: 'digit-1' } });

      expect(sarah.last).toEqual({ type: 'closed', reason: 'ended', hostName: 'Adam' });
      expect(sarah.closedWith?.code).toBe(1000);
    });

    it('closes a connection whose session was deleted meanwhile, as unknown', async () => {
      const { state, sarah } = await startWithGuest();

      state.storage.values.clear();
      const restarted = await startSession(state);

      await say({ session: restarted, socket: sarah, message: { type: 'cursor', position: null } });

      expect(sarah.last).toEqual({ type: 'closed', reason: 'unknown' });
    });
  });

  describe('a message that cannot be handled', () => {
    it('closes every connection as unavailable until 00:00 UTC past the free daily rows', async () => {
      const { state, session, adam, sarah } = await startWithGuest();
      const failure = new Error('Daily rows written of the Durable Objects free tier used up');

      state.storage.failure = failure;
      await say({ session, socket: sarah, message: { type: 'key', key: 'digit-8' } });

      for (const socket of [adam, sarah]) {
        expect(socket.last).toEqual({
          type: 'closed',
          reason: 'unavailable',
          retryAt: Date.UTC(2026, 11, 9)
        });
        expect(socket.closedWith).toEqual({ code: 1000, reason: 'Session closed' });
      }

      expect(console.error).toHaveBeenCalledWith(
        'A message of the session could not be handled.',
        failure
      );
    });

    it('says no time for another failure, and comes back with the last state it kept', async () => {
      const { state, session, adam } = await startWithGuest();

      await say({ session, socket: adam, message: { type: 'key', key: 'digit-7' } });
      state.storage.failure = new Error('Network connection lost.');
      await say({ session, socket: adam, message: { type: 'key', key: 'digit-8' } });
      state.storage.failure = null;
      const again = await enter({ session, secret: SECRETS.adam, name: 'Adam', intent: 'resume' });

      expect(adam.last).toEqual({ type: 'closed', reason: 'unavailable' });
      expect(welcomeOf(again)?.calculator).toMatchObject({ engine: { entry: '7' } });
      expect(welcomeOf(again)?.you).toBe(welcomeOf(adam)?.you);
    });
  });

  describe('a dropped connection', () => {
    it('keeps the seat 60 seconds, then frees it', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      advance(1_000);
      await drop({ session, socket: sarah });

      expect(adam.last).toMatchObject({
        participants: [{}, { name: 'Sarah', isConnected: false }]
      });
      expect(state.storage.alarm).toBe(START + 1_000 + SEAT_KEPT_MS);

      advance(SEAT_KEPT_MS);
      await session.alarm();

      expect(adam.last).toMatchObject({ type: 'participants', participants: [{ name: 'Adam' }] });
      expect((adam.last as { participants: unknown[] }).participants).toHaveLength(1);
    });

    it('gives the seat back with its color within 60 seconds', async () => {
      const { session, sarah } = await startWithGuest();

      sarah.readyState = SOCKET_CLOSED;
      await session.webSocketError(sarah as unknown as WebSocket);
      advance(SEAT_KEPT_MS - 1);
      const back = await enter({ session, secret: SECRETS.sarah, name: 'Sarah', intent: 'resume' });

      expect(welcomeOf(back)).toMatchObject({
        you: welcomeOf(sarah)?.you,
        participants: [{}, { name: 'Sarah', color: 'peer-1', isConnected: true }]
      });
    });

    it('refuses to resume a seat that was freed', async () => {
      const { session, sarah } = await startWithGuest();

      await drop({ session, socket: sarah });
      advance(SEAT_KEPT_MS);
      await session.alarm();
      const back = await enter({ session, secret: SECRETS.sarah, name: 'Sarah', intent: 'resume' });

      expect(back.sent).toEqual([{ type: 'closed', reason: 'disconnected' }]);
    });
  });

  describe('the alarm', () => {
    it('closes the session 30 minutes after its last activity, then forgets it a day later', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      advance(INACTIVITY_CLOSE_MS);
      await session.alarm();

      for (const socket of [adam, sarah]) {
        expect(socket.last).toEqual({ type: 'closed', reason: 'inactive', hostName: 'Adam' });
      }

      expect(state.storage.alarm).toBe(Date.now() + CLOSED_SESSION_KEPT_MS);

      advance(CLOSED_SESSION_KEPT_MS);
      await session.alarm();
      const late = await enter({ session, secret: SECRETS.leo, name: 'Léo' });

      expect(state.storage.values.size).toBe(0);
      expect(state.storage.alarm).toBeNull();
      expect(late.sent).toEqual([{ type: 'closed', reason: 'unknown' }]);
    });

    it('waits 30 minutes from the last cursor, and sets itself again when it rings early', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      advance(INACTIVITY_CLOSE_MS - 60_000);
      await say({ session, socket: sarah, message: { type: 'cursor', position: { x: 0, y: 0 } } });
      const lastActivityAt = Date.now();
      advance(60_000);
      await session.alarm();

      expect(adam.closedWith).toBeNull();
      expect(state.storage.alarm).toBe(lastActivityAt + INACTIVITY_CLOSE_MS);
    });

    it('writes the time of the activity at most once a minute', async () => {
      const { state, session, sarah } = await startWithGuest();
      const countActivityWrites = () =>
        state.storage.writes.filter(key => key === ACTIVITY_STORAGE_KEY).length;
      const writesBefore = countActivityWrites();

      advance(ACTIVITY_WRITE_INTERVAL_MS);

      for (let index = 0; index < 50; index += 1) {
        advance(100);
        await say({
          session,
          socket: sarah,
          message: { type: 'cursor', position: { x: 0.1, y: 0.1 } }
        });
      }

      expect(countActivityWrites() - writesBefore).toBe(1);
    });
  });

  describe('a restart', () => {
    it('finds the session and its participants again', async () => {
      const { state, adam, sarah } = await startWithGuest();
      const restarted = await startSession(state);

      await say({ session: restarted, socket: adam, message: { type: 'key', key: 'digit-9' } });

      expect(sarah.last).toMatchObject({ type: 'state', key: 'digit-9', by: welcomeOf(adam)?.you });
    });

    it('finds the time of an activity that only the connections kept', async () => {
      const { state, session, adam, sarah } = await startWithGuest();

      advance(ACTIVITY_WRITE_INTERVAL_MS / 2);
      await say({ session, socket: sarah, message: { type: 'cursor', position: null } });
      const lastActivityAt = Date.now();
      const restarted = await startSession(state);

      vi.setSystemTime(START + INACTIVITY_CLOSE_MS);
      await restarted.alarm();

      expect(adam.closedWith).toBeNull();
      expect(state.storage.alarm).toBe(lastActivityAt + INACTIVITY_CLOSE_MS);

      vi.setSystemTime(lastActivityAt + INACTIVITY_CLOSE_MS);
      await restarted.alarm();

      expect(adam.last).toMatchObject({ type: 'closed', reason: 'inactive' });
    });

    it('marks the seats whose connection vanished in the restart as waiting', async () => {
      const { state, adam, sarah } = await startWithGuest();

      state.sockets.splice(state.sockets.indexOf(sarah), 1);
      const restarted = await startSession(state);

      await say({ session: restarted, socket: adam, message: { type: 'cursor', position: null } });

      expect(adam.sent.at(-1)).toMatchObject({
        type: 'participants',
        participants: [{}, { name: 'Sarah', isConnected: false }]
      });
    });
  });
});
