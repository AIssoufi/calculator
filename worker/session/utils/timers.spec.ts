import { INACTIVITY_CLOSE_MS, SEAT_KEPT_MS } from '../../../src/features/session/constants';
import { CLOSED_SESSION_KEPT_MS } from '../constants';
import type { ClosedSession, OpenSession } from '../types';
import { createOpenSession, HOST, LEO, SARAH } from '../testUtils';
import { expireSession, getNextAlarmAt, reconcileConnections } from './timers';

const NOW = 10_000_000;

const CLOSED: ClosedSession = {
  status: 'closed',
  reason: 'ended',
  hostName: 'Adam',
  closedAt: NOW
};

describe('reconcileConnections', () => {
  it('keeps the session as it is when every seat agrees with the connections', () => {
    const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }] });

    expect(reconcileConnections({ session, connectedIds: new Set([HOST.id]), now: NOW })).toEqual({
      session,
      deliveries: [],
      closing: []
    });
  });

  it('marks the seat of a closed connection as waiting from now, and tells the others', () => {
    const session = createOpenSession({ seats: [HOST, SARAH, LEO] });

    const outcome = reconcileConnections({
      session,
      connectedIds: new Set([HOST.id, LEO.id]),
      now: NOW
    });

    expect((outcome.session as OpenSession).seats).toEqual([
      HOST,
      { ...SARAH, disconnectedAt: NOW },
      LEO
    ]);
    expect(outcome.deliveries).toEqual([
      {
        to: [HOST.id, LEO.id],
        message: {
          type: 'participants',
          participants: expect.arrayContaining([
            expect.objectContaining({ id: SARAH.id, isConnected: false })
          ]),
          guestRole: 'calculate'
        }
      }
    ]);
  });

  it('keeps the time a seat started waiting', () => {
    const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }, LEO] });

    const outcome = reconcileConnections({ session, connectedIds: new Set([HOST.id]), now: NOW });

    expect((outcome.session as OpenSession).seats[1].disconnectedAt).toBe(5);
    expect((outcome.session as OpenSession).seats[2].disconnectedAt).toBe(NOW);
  });

  it('marks every seat as waiting after a restart that closed every connection', () => {
    const session = createOpenSession({ seats: [HOST, SARAH] });

    const outcome = reconcileConnections({ session, connectedIds: new Set(), now: NOW });

    expect((outcome.session as OpenSession).seats.map(seat => seat.disconnectedAt)).toEqual([
      NOW,
      NOW
    ]);
    expect(outcome.deliveries).toEqual([]);
  });

  it('takes a waiting seat whose participant is connected again', () => {
    const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }] });

    const outcome = reconcileConnections({
      session,
      connectedIds: new Set([HOST.id, SARAH.id]),
      now: NOW
    });

    expect((outcome.session as OpenSession).seats).toEqual([HOST, SARAH]);
  });

  it('ignores a connection of a participant who has no seat', () => {
    const session = createOpenSession();

    expect(
      reconcileConnections({ session, connectedIds: new Set([HOST.id, 'p-gone']), now: NOW })
        .session
    ).toBe(session);
  });
});

describe('expireSession', () => {
  it('does nothing without a session', () => {
    expect(expireSession({ session: null, lastActivityAt: 0, now: NOW })).toEqual({
      session: null,
      deliveries: [],
      closing: []
    });
  });

  describe('a session that runs', () => {
    it('frees the seat of a guest whose connection dropped 60 seconds ago, and tells the others', () => {
      const session = createOpenSession({
        seats: [HOST, { ...SARAH, disconnectedAt: NOW - SEAT_KEPT_MS }, LEO]
      });

      const outcome = expireSession({ session, lastActivityAt: NOW, now: NOW });

      expect((outcome.session as OpenSession).seats).toEqual([HOST, LEO]);
      expect(outcome.deliveries).toEqual([
        { to: [HOST.id, LEO.id], message: expect.objectContaining({ type: 'participants' }) }
      ]);
      expect(outcome.closing).toEqual([]);
    });

    it('keeps the seat one millisecond before the 60 seconds', () => {
      const session = createOpenSession({
        seats: [HOST, { ...SARAH, disconnectedAt: NOW - SEAT_KEPT_MS + 1 }]
      });

      expect(expireSession({ session, lastActivityAt: NOW, now: NOW }).session).toBe(session);
    });

    it('keeps the seat of the host, however long they are away', () => {
      const session = createOpenSession({
        seats: [{ ...HOST, disconnectedAt: NOW - 10 * SEAT_KEPT_MS }, SARAH]
      });

      expect(expireSession({ session, lastActivityAt: NOW, now: NOW }).session).toBe(session);
    });

    it('closes the session 30 minutes after its last activity, for everyone connected', () => {
      const session = createOpenSession({ seats: [HOST, SARAH, { ...LEO, disconnectedAt: 1 }] });

      const outcome = expireSession({
        session,
        lastActivityAt: NOW - INACTIVITY_CLOSE_MS,
        now: NOW
      });

      expect(outcome).toEqual({
        session: { status: 'closed', reason: 'inactive', hostName: 'Adam', closedAt: NOW },
        deliveries: [
          {
            to: [HOST.id, SARAH.id],
            message: { type: 'closed', reason: 'inactive', hostName: 'Adam' }
          }
        ],
        closing: [HOST.id, SARAH.id]
      });
    });

    it('keeps the session open one millisecond before the 30 minutes', () => {
      const session = createOpenSession();

      expect(
        expireSession({ session, lastActivityAt: NOW - INACTIVITY_CLOSE_MS + 1, now: NOW }).session
      ).toBe(session);
    });

    it('closes a session that no one is connected to, with no message to send', () => {
      const session = createOpenSession({ seats: [{ ...HOST, disconnectedAt: 1 }] });

      const outcome = expireSession({ session, lastActivityAt: 0, now: NOW });

      expect(outcome.session).toMatchObject({ status: 'closed', reason: 'inactive' });
      expect(outcome.deliveries).toEqual([]);
      expect(outcome.closing).toEqual([]);
    });
  });

  describe('a session that closed', () => {
    it('keeps why it closed for a day', () => {
      const now = NOW + CLOSED_SESSION_KEPT_MS - 1;

      expect(expireSession({ session: CLOSED, lastActivityAt: 0, now }).session).toBe(CLOSED);
    });

    it('forgets everything after a day', () => {
      const now = NOW + CLOSED_SESSION_KEPT_MS;

      expect(expireSession({ session: CLOSED, lastActivityAt: 0, now })).toEqual({
        session: null,
        deliveries: [],
        closing: []
      });
    });
  });
});

describe('getNextAlarmAt', () => {
  it('sets no alarm without a session', () => {
    expect(getNextAlarmAt({ session: null, lastActivityAt: NOW })).toBeNull();
  });

  it('rings when a closed session forgets everything', () => {
    expect(getNextAlarmAt({ session: CLOSED, lastActivityAt: 0 })).toBe(
      NOW + CLOSED_SESSION_KEPT_MS
    );
  });

  it('rings 30 minutes after the last activity while every guest is connected', () => {
    const session = createOpenSession({ seats: [HOST, SARAH] });

    expect(getNextAlarmAt({ session, lastActivityAt: NOW })).toBe(NOW + INACTIVITY_CLOSE_MS);
  });

  it('rings when the first waiting guest loses their seat, when that comes sooner', () => {
    const session = createOpenSession({
      seats: [HOST, { ...SARAH, disconnectedAt: NOW + 5 }, { ...LEO, disconnectedAt: NOW }]
    });

    expect(getNextAlarmAt({ session, lastActivityAt: NOW })).toBe(NOW + SEAT_KEPT_MS);
  });

  it('ignores the host who waits, whose seat never expires', () => {
    const session = createOpenSession({ seats: [{ ...HOST, disconnectedAt: NOW }] });

    expect(getNextAlarmAt({ session, lastActivityAt: NOW })).toBe(NOW + INACTIVITY_CLOSE_MS);
  });

  it('rings for inactivity when it comes before a freed seat', () => {
    const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: NOW }] });
    const lastActivityAt = NOW - INACTIVITY_CLOSE_MS + 1;

    expect(getNextAlarmAt({ session, lastActivityAt })).toBe(NOW + 1);
  });
});
