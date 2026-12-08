import { createOpenSession, HOST, LEO, MIA, SARAH } from '../testUtils';
import {
  deliverParticipants,
  findSeat,
  getConnectedIds,
  getHostName,
  pickGuestColor,
  toParticipants
} from './participants';

describe('toParticipants', () => {
  it('gives each seat without its secret, connected or not, in order of arrival', () => {
    expect(toParticipants([HOST, { ...SARAH, disconnectedAt: 5 }])).toEqual([
      { id: HOST.id, name: 'Adam', color: 'ink', isHost: true, isConnected: true },
      { id: SARAH.id, name: 'Sarah', color: 'peer-1', isHost: false, isConnected: false }
    ]);
  });

  it('gives no participant for no seat', () => {
    expect(toParticipants([])).toEqual([]);
  });
});

describe('getConnectedIds', () => {
  const session = createOpenSession({ seats: [HOST, { ...SARAH, disconnectedAt: 5 }, LEO] });

  it('gives the connected participants', () => {
    expect(getConnectedIds({ session })).toEqual([HOST.id, LEO.id]);
  });

  it('leaves one out', () => {
    expect(getConnectedIds({ session, except: LEO.id })).toEqual([HOST.id]);
  });

  it('leaves out no one for an unknown participant', () => {
    expect(getConnectedIds({ session, except: 'p-nobody' })).toEqual([HOST.id, LEO.id]);
  });
});

describe('findSeat', () => {
  it('finds the seat of a participant, and none for an unknown one', () => {
    const session = createOpenSession({ seats: [HOST, SARAH] });

    expect(findSeat({ session, participantId: SARAH.id })).toBe(SARAH);
    expect(findSeat({ session, participantId: 'p-nobody' })).toBeUndefined();
    expect(findSeat({ session, participantId: '' })).toBeUndefined();
  });
});

describe('getHostName', () => {
  it('gives the first name of the host, wherever their seat is', () => {
    expect(getHostName(createOpenSession({ seats: [SARAH, HOST] }))).toBe('Adam');
  });

  it('gives an empty name to a session without a host', () => {
    expect(getHostName(createOpenSession({ seats: [SARAH] }))).toBe('');
  });
});

describe('pickGuestColor', () => {
  it('gives peer-1 to the first guest', () => {
    expect(pickGuestColor([HOST])).toBe('peer-1');
  });

  it('gives the first color that no seat holds', () => {
    expect(pickGuestColor([HOST, LEO])).toBe('peer-1');
    expect(pickGuestColor([HOST, SARAH, MIA])).toBe('peer-2');
  });

  it('gives none once every guest color is taken', () => {
    expect(pickGuestColor([HOST, SARAH, LEO, MIA])).toBeNull();
  });
});

describe('deliverParticipants', () => {
  it('sends the participants and the role of the guests to those connected', () => {
    const session = createOpenSession({ seats: [HOST, SARAH], guestRole: 'watch' });

    expect(deliverParticipants({ session, except: HOST.id })).toEqual([
      {
        to: [SARAH.id],
        message: {
          type: 'participants',
          participants: toParticipants(session.seats),
          guestRole: 'watch'
        }
      }
    ]);
  });

  it('sends nothing when no one else is connected', () => {
    expect(deliverParticipants({ session: createOpenSession(), except: HOST.id })).toEqual([]);
  });
});
