import { createTestEntry, TEST_NOW } from '../../../history/testUtils';
import { listSessionEntries, toSessionHistoryNote } from './utils';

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

describe('toSessionHistoryNote', () => {
  /** The sentence of the initials, which every reminder starts with. */
  const INITIALS = "Chaque calcul garde l'initiale de la personne qui a tapé =.";

  it.each([
    [
      'calculate',
      `${INITIALS} Les invités peuvent calculer ; ` +
        'vous pouvez les passer en lecture seule depuis Inviter.'
    ],
    [
      'watch',
      `${INITIALS} Les invités peuvent regarder ; vous pouvez les laisser calculer depuis Inviter.`
    ]
  ] as const)('tells the host what Inviter changes when the guests %s', (guestRole, note) => {
    expect(toSessionHistoryNote({ isHost: true, guestRole, hostName: 'Adam' })).toBe(note);
  });

  it.each([
    ['calculate', 'Adam', `${INITIALS} Les invités peuvent calculer, au choix d'Adam.`],
    ['watch', 'Sarah', `${INITIALS} Les invités peuvent regarder, au choix de Sarah.`],
    ['watch', null, `${INITIALS} Les invités peuvent regarder, au choix de l'hôte.`],
    ['calculate', '', `${INITIALS} Les invités peuvent calculer, au choix de l'hôte.`]
  ] as const)('tells a guest when the guests %s, as %s chose', (guestRole, hostName, note) => {
    expect(toSessionHistoryNote({ isHost: false, guestRole, hostName })).toBe(note);
  });

  it('speaks to a guest who calculates, by default', () => {
    expect(toSessionHistoryNote()).toBe(
      `${INITIALS} Les invités peuvent calculer, au choix de l'hôte.`
    );
  });
});
