import { calculatorSlice } from '../../../src/features/calculator/calculatorSlice';
import type { KeyId } from '../../../src/features/calculator/types';
import type { OpenSession } from '../types';
import { createOpenSession, HOST, LEO, SARAH, SECRETS } from '../testUtils';
import { applyCommand, type Command } from './commands';

const NOW = 1_000_000;

const { pressDigit, pressOperator, pressEquals } = calculatorSlice.actions;

/** Parameters of {@link run}. */
interface RunParams {
  /** The session. */
  session: OpenSession;
  /** Who sends the command. */
  participantId: string;
  /** The command. */
  command: Command;
}

/** Applies a command at {@link NOW}. */
const run = ({ session, participantId, command }: RunParams) =>
  applyCommand({ session, participantId, command, now: NOW });

/** Parameters of {@link pressKeys}. */
interface PressKeysParams extends Omit<RunParams, 'command'> {
  /** The keys, in order. */
  keys: KeyId[];
}

/** Presses keys one after the other, each by the participant given. */
const pressKeys = ({ session, participantId, keys }: PressKeysParams) =>
  keys.reduce(
    (current, key) =>
      run({ session: current, participantId, command: { type: 'key', key } })
        .session as OpenSession,
    session
  );

describe('applyCommand', () => {
  describe('a key', () => {
    it('applies the key with the reducer of the calculator and sends the state to everyone', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, { ...LEO, disconnectedAt: 1 }] });

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'key', key: 'digit-7' }
      });
      const calculator = calculatorSlice.reducer(session.calculator, pressDigit('7'));

      expect(outcome.session).toEqual({ ...session, calculator });
      expect(outcome.deliveries).toEqual([
        {
          to: [HOST.id, SARAH.id],
          message: { type: 'state', calculator, key: 'digit-7', by: SARAH.id }
        }
      ]);
      expect(outcome.closing).toEqual([]);
    });

    it('applies the keys of several participants in the order received, on one state', () => {
      let session = createOpenSession({ seats: [HOST, SARAH] });

      session = pressKeys({ session, participantId: HOST.id, keys: ['digit-4', 'digit-8'] });
      session = pressKeys({ session, participantId: SARAH.id, keys: ['operator-*', 'digit-3'] });

      const expected = [
        pressDigit('4'),
        pressDigit('8'),
        pressOperator('*'),
        pressDigit('3')
      ].reduce(calculatorSlice.reducer, calculatorSlice.getInitialState());

      expect(session.calculator).toEqual(expected);
    });

    it('sends the calculation that = completes as a result, after the state', () => {
      const session = pressKeys({
        session: createOpenSession({ seats: [HOST, SARAH] }),
        participantId: HOST.id,
        keys: ['digit-4', 'digit-8', 'operator-*', 'digit-3']
      });

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'key', key: 'equals' }
      });

      expect(outcome.deliveries).toHaveLength(2);
      expect(outcome.deliveries[0].message).toMatchObject({
        type: 'state',
        key: 'equals',
        by: SARAH.id
      });
      expect(outcome.deliveries[1]).toEqual({
        to: [HOST.id, SARAH.id],
        message: {
          type: 'result',
          calculation: {
            expression: [
              { type: 'number', value: '48' },
              { type: 'operator', operator: '*' },
              { type: 'number', value: '3' }
            ],
            result: '144',
            isResultRounded: false
          },
          by: SARAH.id
        }
      });
    });

    it('sends no result for = alone, nor for a division by zero', () => {
      const alone = run({
        session: pressKeys({
          session: createOpenSession(),
          participantId: HOST.id,
          keys: ['digit-5']
        }),
        participantId: HOST.id,
        command: { type: 'key', key: 'equals' }
      });
      const byZero = run({
        session: pressKeys({
          session: createOpenSession(),
          participantId: HOST.id,
          keys: ['digit-5', 'operator-/', 'digit-0']
        }),
        participantId: HOST.id,
        command: { type: 'key', key: 'equals' }
      });

      expect(alone.deliveries.map(({ message }) => message.type)).toEqual(['state']);
      expect(byZero.deliveries.map(({ message }) => message.type)).toEqual(['state']);
      expect((byZero.session as OpenSession).calculator.engine.hasError).toBe(true);
    });

    it('clears the entry with the clear key while there is one, then everything', () => {
      const typed = pressKeys({
        session: createOpenSession(),
        participantId: HOST.id,
        keys: ['digit-2', 'operator-+', 'digit-3']
      });

      const cleared = pressKeys({ session: typed, participantId: HOST.id, keys: ['clear'] });
      const allCleared = pressKeys({ session: cleared, participantId: HOST.id, keys: ['clear'] });

      expect(cleared.calculator).toEqual(
        calculatorSlice.reducer(typed.calculator, calculatorSlice.actions.pressClearEntry())
      );
      expect(allCleared.calculator).toEqual(calculatorSlice.getInitialState());
    });

    it('still shows a key the engine ignores as pressed, on the same calculator', () => {
      const session = createOpenSession();

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'key', key: 'operator-+' }
      });
      const ignored = run({
        session: outcome.session as OpenSession,
        participantId: HOST.id,
        command: { type: 'key', key: 'operator-+' }
      });

      expect(ignored.session).toEqual(outcome.session);
      expect(ignored.deliveries[0].message).toMatchObject({ type: 'state', key: 'operator-+' });
    });

    it('refuses the key of a guest who may only watch, to them alone', () => {
      const session = createOpenSession({ seats: [HOST, SARAH], guestRole: 'watch' });

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'key', key: 'digit-7' }
      });

      expect(outcome).toEqual({
        session,
        deliveries: [{ to: [SARAH.id], message: { type: 'refused', key: 'digit-7' } }],
        closing: []
      });
    });

    it('applies the keys of the host while the guests may only watch', () => {
      const session = createOpenSession({ seats: [HOST, SARAH], guestRole: 'watch' });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'key', key: 'digit-7' }
      });

      expect((outcome.session as OpenSession).calculator.engine.entry).toBe('7');
    });
  });

  describe('a cursor', () => {
    it('relays the cursor to the other connected participants, without keeping it', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, { ...LEO, disconnectedAt: 1 }] });
      const position = { x: 0.25, y: 0.75 };

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'cursor', position }
      });

      expect(outcome).toEqual({
        session,
        deliveries: [
          { to: [HOST.id], message: { type: 'cursor', participantId: SARAH.id, position } }
        ],
        closing: []
      });
    });

    it('relays a cursor that left the calculator', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'cursor', position: null }
      });

      expect(outcome.deliveries[0].message).toEqual({
        type: 'cursor',
        participantId: HOST.id,
        position: null
      });
    });

    it('relays the cursor of a guest who may only watch', () => {
      const session = createOpenSession({ seats: [HOST, SARAH], guestRole: 'watch' });

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'cursor', position: { x: 0, y: 0 } }
      });

      expect(outcome.deliveries[0].to).toEqual([HOST.id]);
    });

    it('sends nothing when no one else is connected', () => {
      const outcome = run({
        session: createOpenSession(),
        participantId: HOST.id,
        command: { type: 'cursor', position: { x: 1, y: 1 } }
      });

      expect(outcome.deliveries).toEqual([]);
    });
  });

  describe('the role of the guests', () => {
    it('lets the host choose it, and tells everyone', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'guestRole', role: 'watch' }
      });

      expect(outcome.session).toEqual({ ...session, guestRole: 'watch' });
      expect(outcome.deliveries).toEqual([
        {
          to: [HOST.id, SARAH.id],
          message: {
            type: 'participants',
            participants: expect.any(Array),
            guestRole: 'watch'
          }
        }
      ]);
    });

    it('ignores the same role, and a role chosen by a guest', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      expect(
        run({ session, participantId: HOST.id, command: { type: 'guestRole', role: 'calculate' } })
      ).toEqual({
        session,
        deliveries: [],
        closing: []
      });
      expect(
        run({ session, participantId: SARAH.id, command: { type: 'guestRole', role: 'watch' } })
      ).toEqual({
        session,
        deliveries: [],
        closing: []
      });
    });
  });

  describe('a removal', () => {
    it('removes the guest, tells them who did, closes them out and keeps them out', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO] });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'remove', participantId: SARAH.id }
      });

      expect(outcome.session).toEqual({
        ...session,
        seats: [HOST, LEO],
        removedSecrets: [SECRETS.sarah]
      });
      expect(outcome.deliveries[0]).toEqual({
        to: [SARAH.id],
        message: { type: 'closed', reason: 'removed', hostName: 'Adam' }
      });
      expect(outcome.deliveries[1]).toMatchObject({
        to: [HOST.id, LEO.id],
        message: { type: 'participants' }
      });
      expect(outcome.closing).toEqual([SARAH.id]);
    });

    it('removes a guest whose connection dropped', () => {
      const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 1 }] });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'remove', participantId: SARAH.id }
      });

      expect((outcome.session as OpenSession).seats).toEqual([HOST]);
    });

    it.each([
      ['a guest who removes another', SARAH.id, LEO.id],
      ['the host who removes themselves', HOST.id, HOST.id],
      ['a guest who removes the host', SARAH.id, HOST.id],
      ['an unknown participant', HOST.id, 'p-nobody']
    ])('ignores %s', (_, participantId, target) => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO] });

      expect(
        run({ session, participantId, command: { type: 'remove', participantId: target } })
      ).toEqual({
        session,
        deliveries: [],
        closing: []
      });
    });
  });

  describe('the end of the session', () => {
    it('lets the host end it for everyone connected, and keeps only why it closed', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, { ...LEO, disconnectedAt: 1 }] });

      const outcome = run({ session, participantId: HOST.id, command: { type: 'end' } });

      expect(outcome).toEqual({
        session: { status: 'closed', reason: 'ended', hostName: 'Adam', closedAt: NOW },
        deliveries: [
          {
            to: [HOST.id, SARAH.id],
            message: { type: 'closed', reason: 'ended', hostName: 'Adam' }
          }
        ],
        closing: [HOST.id, SARAH.id]
      });
    });

    it('ignores a guest who ends it', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      expect(run({ session, participantId: SARAH.id, command: { type: 'end' } })).toEqual({
        session,
        deliveries: [],
        closing: []
      });
    });
  });

  describe('a departure', () => {
    it('frees the seat of a guest at once and tells the others', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, LEO] });

      const outcome = run({ session, participantId: SARAH.id, command: { type: 'leave' } });

      expect(outcome.session).toEqual({ ...session, seats: [HOST, LEO] });
      expect(outcome.deliveries).toEqual([
        { to: [HOST.id, LEO.id], message: expect.objectContaining({ type: 'participants' }) }
      ]);
      expect(outcome.closing).toEqual([SARAH.id]);
    });

    it('closes the connection of the host but keeps their seat', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      expect(run({ session, participantId: HOST.id, command: { type: 'leave' } })).toEqual({
        session,
        deliveries: [],
        closing: [HOST.id]
      });
    });
  });

  describe('a new first name', () => {
    it('renames the participant who sends it, and tells everyone connected', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, { ...LEO, disconnectedAt: 1 }] });

      const outcome = run({
        session,
        participantId: HOST.id,
        command: { type: 'rename', name: 'Adèle' }
      });

      expect(outcome.session).toEqual({
        ...session,
        seats: [{ ...HOST, name: 'Adèle' }, SARAH, { ...LEO, disconnectedAt: 1 }]
      });
      expect(outcome.deliveries).toEqual([
        {
          to: [HOST.id, SARAH.id],
          message: {
            type: 'participants',
            participants: expect.arrayContaining([
              expect.objectContaining({ id: HOST.id, name: 'Adèle', isHost: true })
            ]),
            guestRole: session.guestRole
          }
        }
      ]);
      expect(outcome.closing).toEqual([]);
    });

    it('renames a guest too, and no one else', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      const outcome = run({
        session,
        participantId: SARAH.id,
        command: { type: 'rename', name: 'Sara' }
      });

      expect((outcome.session as OpenSession).seats).toEqual([HOST, { ...SARAH, name: 'Sara' }]);
    });

    it('changes nothing and sends nothing for the same first name', () => {
      const session = createOpenSession({ seats: [HOST, SARAH] });

      expect(
        run({ session, participantId: SARAH.id, command: { type: 'rename', name: SARAH.name } })
      ).toEqual({ session, deliveries: [], closing: [] });
    });
  });

  it('ignores any command of a participant who has no seat', () => {
    const session = createOpenSession({ seats: [HOST] });

    for (const command of [
      { type: 'key', key: 'digit-1' },
      { type: 'cursor', position: null },
      { type: 'end' },
      { type: 'leave' },
      { type: 'rename', name: 'Zoé' }
    ] as const) {
      expect(run({ session, participantId: SARAH.id, command })).toEqual({
        session,
        deliveries: [],
        closing: []
      });
    }
  });

  it('keeps the calculator the reducer gives for = even after a result', () => {
    const session = pressKeys({
      session: createOpenSession(),
      participantId: HOST.id,
      keys: ['digit-2', 'operator-+', 'digit-3', 'equals', 'equals']
    });

    expect(session.calculator).toEqual(
      [pressDigit('2'), pressOperator('+'), pressDigit('3'), pressEquals(), pressEquals()].reduce(
        calculatorSlice.reducer,
        calculatorSlice.getInitialState()
      )
    );
    expect(session.calculator.engine.entry).toBe('8');
  });
});
