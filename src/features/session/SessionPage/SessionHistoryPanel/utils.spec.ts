import { createTestEntry, TEST_NOW } from '../../../history/testUtils';
import { buildParticipant, HOST, OWN, PEER_ID } from '../../client/testUtils';
import { listGuestNames, listSessionEntries, toSessionHistoryNote } from './utils';

/** Sarah, who pressed `=` for a calculation of a session. */
const SARAH = { initial: 'S', color: 'peer-1', isSelf: false } as const;

describe('listSessionEntries', () => {
  it('keeps the calculations of the session made from the arrival on, in their order', () => {
    const atArrival = createTestEntry({ author: SARAH, createdAt: TEST_NOW });
    const later = createTestEntry({ author: { ...SARAH, isSelf: true }, createdAt: TEST_NOW + 1 });

    expect(listSessionEntries({ entries: [later, atArrival], since: TEST_NOW })).toEqual([
      later,
      atArrival
    ]);
  });

  it('leaves out a calculation of the session made a moment before the arrival', () => {
    const before = createTestEntry({ author: SARAH, createdAt: TEST_NOW - 1 });

    expect(listSessionEntries({ entries: [before], since: TEST_NOW })).toEqual([]);
  });

  it('leaves out a calculation made alone, which keeps no author', () => {
    const alone = createTestEntry({ createdAt: TEST_NOW + 1 });

    expect(listSessionEntries({ entries: [alone], since: TEST_NOW })).toEqual([]);
  });

  it('gives no calculation without a history', () => {
    expect(listSessionEntries({ since: TEST_NOW })).toEqual([]);
    expect(listSessionEntries({ entries: [], since: 0 })).toEqual([]);
  });

  it('keeps nothing from a time that is not a number', () => {
    const entry = createTestEntry({ author: SARAH });

    expect(listSessionEntries({ entries: [entry], since: Number.NaN })).toEqual([]);
  });
});

describe('listGuestNames', () => {
  it('names the guests in order of arrival, the dropped seats included, without the host', () => {
    const sarah = buildParticipant({ id: PEER_ID, name: 'Sarah', isConnected: false });

    expect(listGuestNames([HOST, OWN, sarah])).toEqual(['Karim', 'Sarah']);
  });

  it('names nobody without guests or participants', () => {
    expect(listGuestNames([HOST])).toEqual([]);
    expect(listGuestNames([])).toEqual([]);
    expect(listGuestNames()).toEqual([]);
  });
});

describe('toSessionHistoryNote', () => {
  /** The sentence of the initials, which every reminder starts with. */
  const INITIALS = "Chaque calcul garde l'initiale de la personne qui a tapé =.";

  it.each([
    [
      'calculate',
      `${INITIALS} Sarah peut calculer ; vous pouvez changer ses droits depuis Inviter.`
    ],
    ['watch', `${INITIALS} Sarah peut regarder ; vous pouvez changer ses droits depuis Inviter.`]
  ] as const)('tells the host what their only guest may do when they %s', (guestRole, note) => {
    expect(toSessionHistoryNote({ isHost: true, guestRole, guestNames: ['Sarah'] })).toBe(note);
  });

  it.each([
    [
      'calculate',
      `${INITIALS} Les invités peuvent calculer ; vous pouvez changer leurs droits depuis Inviter.`
    ],
    [
      'watch',
      `${INITIALS} Les invités peuvent regarder ; vous pouvez changer leurs droits depuis Inviter.`
    ]
  ] as const)('tells the host what several guests may do when they %s', (guestRole, note) => {
    expect(
      toSessionHistoryNote({ isHost: true, guestRole, guestNames: ['Sarah', 'Karim', 'Léa'] })
    ).toBe(note);
  });

  it('speaks of the guests to a host alone, for those to come', () => {
    const note =
      `${INITIALS} Les invités peuvent regarder ; ` +
      'vous pouvez changer leurs droits depuis Inviter.';

    expect(toSessionHistoryNote({ isHost: true, guestRole: 'watch' })).toBe(note);
    expect(toSessionHistoryNote({ isHost: true, guestRole: 'watch', guestNames: [] })).toBe(note);
  });

  it('speaks of the guests when the only guest has no first name', () => {
    expect(toSessionHistoryNote({ isHost: true, guestNames: [''] })).toBe(
      `${INITIALS} Les invités peuvent calculer ; vous pouvez changer leurs droits depuis Inviter.`
    );
  });

  it('tells the host that the guests calculate for an unknown role', () => {
    expect(
      toSessionHistoryNote({ isHost: true, guestRole: 'admin' as never, guestNames: ['Sarah'] })
    ).toBe(`${INITIALS} Sarah peut calculer ; vous pouvez changer ses droits depuis Inviter.`);
  });

  it.each([
    ['calculate', 'Adam', `${INITIALS} Adam choisit qui peut calculer.`],
    ['watch', 'Sarah', `${INITIALS} Sarah choisit qui peut calculer.`],
    ['watch', null, `${INITIALS} L'hôte choisit qui peut calculer.`],
    ['calculate', '', `${INITIALS} L'hôte choisit qui peut calculer.`]
  ] as const)('tells a guest, when the guests %s, that %s chooses', (guestRole, hostName, note) => {
    expect(toSessionHistoryNote({ isHost: false, guestRole, hostName })).toBe(note);
  });

  it('tells a guest who chooses whoever the other guests are', () => {
    expect(toSessionHistoryNote({ hostName: 'Adam', guestNames: ['Sarah', 'Karim'] })).toBe(
      `${INITIALS} Adam choisit qui peut calculer.`
    );
  });

  it('speaks to a guest of an unknown host, by default', () => {
    expect(toSessionHistoryNote()).toBe(`${INITIALS} L'hôte choisit qui peut calculer.`);
  });
});
