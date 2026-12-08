import { calculatorSlice } from '../../../src/features/calculator/calculatorSlice';
import type { ClosedSession, OpenSession } from '../types';
import { createHello, createOpenSession, HOST, LEO, MIA, SARAH, SECRETS } from '../testUtils';
import { joinSession, peekSession } from './join';

const NEW_ID = 'p-new';

/** Lets a browser in, with the identifier its new seat would get. */
const join = (params: Omit<Parameters<typeof joinSession>[0], 'newParticipantId'>) =>
  joinSession({ ...params, newParticipantId: NEW_ID });

/** The session and the deliveries of a hello that let the browser in. */
const expectJoined = (result: ReturnType<typeof joinSession>) => {
  if (result.status !== 'joined') {
    throw new Error(`The hello was refused: ${JSON.stringify(result.refusal)}`);
  }

  return { ...result, session: result.outcome.session as OpenSession };
};

describe('joinSession', () => {
  describe('at a link where no session runs', () => {
    it('creates the session with the browser as its host, in ink, and a calculator at rest', () => {
      const result = expectJoined(
        join({
          session: null,
          hello: createHello({ intent: 'create', secret: SECRETS.adam, name: 'Adam' })
        })
      );

      expect(result.participantId).toBe(NEW_ID);
      expect(result.session).toEqual({
        status: 'open',
        calculator: calculatorSlice.getInitialState(),
        seats: [
          {
            id: NEW_ID,
            secret: SECRETS.adam,
            name: 'Adam',
            color: 'ink',
            isHost: true,
            disconnectedAt: null
          }
        ],
        guestRole: 'calculate',
        removedSecrets: []
      });
      expect(result.outcome.deliveries).toEqual([
        {
          to: [NEW_ID],
          message: {
            type: 'welcome',
            you: NEW_ID,
            calculator: calculatorSlice.getInitialState(),
            participants: [
              { id: NEW_ID, name: 'Adam', color: 'ink', isHost: true, isConnected: true }
            ],
            guestRole: 'calculate'
          }
        }
      ]);
      expect(result.outcome.closing).toEqual([]);
    });

    it.each(['join', 'resume'] as const)('refuses %s as an unknown session', intent => {
      expect(join({ session: null, hello: createHello({ intent }) })).toEqual({
        status: 'refused',
        refusal: { type: 'closed', reason: 'unknown' }
      });
    });
  });

  describe('a session that closed', () => {
    it.each(['ended', 'inactive'] as const)('refuses every browser with the reason %s', reason => {
      const session: ClosedSession = { status: 'closed', reason, hostName: 'Adam', closedAt: 1 };

      for (const intent of ['create', 'join', 'resume'] as const) {
        expect(join({ session, hello: createHello({ intent, secret: SECRETS.adam }) })).toEqual({
          status: 'refused',
          refusal: { type: 'closed', reason, hostName: 'Adam' }
        });
      }
    });
  });

  describe('a session that runs', () => {
    it('gives a new guest the first guest color, and shows them to the others', () => {
      const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }] });

      const result = expectJoined(join({ session, hello: createHello() }));

      expect(result.session.seats.at(-1)).toEqual({
        id: NEW_ID,
        secret: SECRETS.zoe,
        name: 'Zoé',
        color: 'peer-2',
        isHost: false,
        disconnectedAt: null
      });
      expect(result.outcome.deliveries).toHaveLength(2);
      expect(result.outcome.deliveries[0]).toMatchObject({
        to: [NEW_ID],
        message: { type: 'welcome', you: NEW_ID, guestRole: 'calculate' }
      });
      expect(result.outcome.deliveries[1]).toEqual({
        to: [HOST.id],
        message: {
          type: 'participants',
          participants: [
            { id: HOST.id, name: 'Adam', color: 'ink', isHost: true, isConnected: true },
            { id: SARAH.id, name: 'Sarah', color: 'peer-1', isHost: false, isConnected: false },
            { id: NEW_ID, name: 'Zoé', color: 'peer-2', isHost: false, isConnected: true }
          ],
          guestRole: 'calculate'
        }
      });
    });

    it('gives the shared calculator and the role of the guests in the welcome', () => {
      const calculator = calculatorSlice.reducer(
        undefined,
        calculatorSlice.actions.pressDigit('7')
      );
      const session = createOpenSession({ calculator, guestRole: 'watch' });

      const result = expectJoined(join({ session, hello: createHello() }));

      expect(result.outcome.deliveries[0].message).toMatchObject({
        calculator,
        guestRole: 'watch'
      });
    });

    it('gives a free color back to the next guest', () => {
      const session = createOpenSession({ seats: [HOST, LEO] });

      const result = expectJoined(join({ session, hello: createHello() }));

      expect(result.session.seats.at(-1)?.color).toBe('peer-1');
    });

    it.each(['join', 'resume', 'create'] as const)(
      'gives a guest their own seat back with the intent %s, with its color, but keeps its name',
      intent => {
        const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }, LEO] });

        const result = expectJoined(
          join({ session, hello: createHello({ intent, secret: SECRETS.sarah, name: 'Sarah B' }) })
        );

        expect(result.participantId).toBe(SARAH.id);
        expect(result.session.seats).toEqual([HOST, SARAH, LEO]);
        expect(result.outcome.deliveries[1].to).toEqual([HOST.id, LEO.id]);
      }
    );

    it('gives the host their seat back, however long they were away', () => {
      const session = createOpenSession({ seats: [{ ...HOST, disconnectedAt: 1 }, SARAH] });

      const result = expectJoined(
        join({ session, hello: createHello({ intent: 'resume', secret: SECRETS.adam }) })
      );

      expect(result.participantId).toBe(HOST.id);
      expect(result.session.seats[0]).toEqual(HOST);
    });

    it('takes a hello with the intent create as a guest who joins', () => {
      const result = expectJoined(
        join({ session: createOpenSession(), hello: createHello({ intent: 'create' }) })
      );

      expect(result.session.seats.at(-1)).toMatchObject({
        id: NEW_ID,
        isHost: false,
        color: 'peer-1'
      });
    });

    it('refuses a fifth participant as a full session', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO, MIA] });

      expect(join({ session, hello: createHello() })).toEqual({
        status: 'refused',
        refusal: { type: 'closed', reason: 'full' }
      });
    });

    it('counts a seat that waits for its guest among the four', () => {
      const session = createOpenSession({
        seats: [HOST, SARAH, LEO, { ...MIA, disconnectedAt: 5 }]
      });

      expect(join({ session, hello: createHello() })).toMatchObject({
        refusal: { reason: 'full' }
      });
    });

    it('lets a fourth participant in, the last free seat', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO] });

      const result = expectJoined(join({ session, hello: createHello() }));

      expect(result.session.seats).toHaveLength(4);
      expect(result.session.seats.at(-1)?.color).toBe('peer-3');
    });

    it('refuses a removed browser, with the first name of the host', () => {
      const session = createOpenSession({ removedSecrets: [SECRETS.zoe] });

      expect(join({ session, hello: createHello() })).toEqual({
        status: 'refused',
        refusal: { type: 'closed', reason: 'removed', hostName: 'Adam' }
      });
    });

    it('refuses to resume a seat that was given up', () => {
      expect(
        join({ session: createOpenSession(), hello: createHello({ intent: 'resume' }) })
      ).toEqual({
        status: 'refused',
        refusal: { type: 'closed', reason: 'disconnected' }
      });
    });

    it('refuses a resume without a seat as disconnected, even in a full session', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO, MIA] });

      expect(join({ session, hello: createHello({ intent: 'resume' }) })).toMatchObject({
        refusal: { reason: 'disconnected' }
      });
    });
  });
});

describe('peekSession', () => {
  it('tells a browser that no session runs at the link', () => {
    expect(peekSession(null)).toEqual({ type: 'closed', reason: 'unknown' });
  });

  it.each(['ended', 'inactive'] as const)(
    'tells why a session closed (%s), with the first name of its host',
    reason => {
      const session: ClosedSession = { status: 'closed', reason, hostName: 'Adam', closedAt: 1 };

      expect(peekSession(session)).toEqual({ type: 'closed', reason, hostName: 'Adam' });
    }
  );

  it('shows the participants of a running session, without their secrets', () => {
    const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }] });

    expect(peekSession(session)).toEqual({
      type: 'preview',
      participants: [
        { id: HOST.id, name: 'Adam', color: 'ink', isHost: true, isConnected: true },
        { id: SARAH.id, name: 'Sarah', color: 'peer-1', isHost: false, isConnected: false }
      ]
    });
  });

  it('shows the four participants of a full session, and changes nothing', () => {
    const session = createOpenSession({ seats: [HOST, SARAH, LEO, MIA] });
    const before = structuredClone(session);

    const preview = peekSession(session);

    expect(preview).toMatchObject({ type: 'preview' });
    expect(preview.type === 'preview' && preview.participants).toHaveLength(4);
    expect(session).toEqual(before);
  });
});
