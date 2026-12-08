import { HOST, OWN, buildParticipant } from './testUtils';
import { findConnectedIds, findDeparted, getDepartureToast, getRemovalToast } from './utils';

const SARAH = buildParticipant();
const LEO = buildParticipant({ id: 'leo-id', name: 'Léo', color: 'peer-3' });

describe('findDeparted', () => {
  it('finds the participants missing from the new list, in their order', () => {
    expect(findDeparted({ before: [HOST, SARAH, OWN, LEO], after: [HOST, OWN] })).toEqual([
      SARAH,
      LEO
    ]);
  });

  it('finds nobody when the list only grows, changes a name or a connection, or stays', () => {
    expect(findDeparted({ before: [HOST], after: [HOST, SARAH] })).toEqual([]);
    expect(
      findDeparted({
        before: [HOST, SARAH],
        after: [
          { ...HOST, name: 'Adèle' },
          { ...SARAH, isConnected: false }
        ]
      })
    ).toEqual([]);
    expect(findDeparted({ before: [HOST, SARAH], after: [HOST, SARAH] })).toEqual([]);
  });

  it('leaves out the participants it is told to ignore', () => {
    expect(
      findDeparted({ before: [HOST, SARAH, LEO], after: [HOST], ignoredIds: new Set([SARAH.id]) })
    ).toEqual([LEO]);
  });

  it('finds nobody in empty lists, and everyone when the new list is empty', () => {
    expect(findDeparted({ before: [], after: [] })).toEqual([]);
    expect(findDeparted({ before: [], after: [HOST] })).toEqual([]);
    expect(findDeparted({ before: [HOST, SARAH], after: [] })).toEqual([HOST, SARAH]);
  });
});

describe('getDepartureToast', () => {
  it('names the participant who left', () => {
    expect(getDepartureToast('Sarah')).toBe('Sarah a quitté la session');
  });

  it('keeps a first name of several words as it is', () => {
    expect(getDepartureToast('Anne Marie')).toBe('Anne Marie a quitté la session');
  });
});

describe('getRemovalToast', () => {
  it('names the guest removed, in words that agree with any first name', () => {
    expect(getRemovalToast('Sarah')).toBe('Vous avez retiré Sarah de la session');
    expect(getRemovalToast('Léo')).toBe('Vous avez retiré Léo de la session');
  });
});

describe('findConnectedIds', () => {
  it('gives the participants whose browser is connected', () => {
    const away = buildParticipant({ id: 'away-id', isConnected: false });

    expect(findConnectedIds([HOST, away, SARAH])).toEqual(new Set([HOST.id, SARAH.id]));
  });

  it('gives an empty set for no participant, or when nobody is connected', () => {
    expect(findConnectedIds([])).toEqual(new Set());
    expect(findConnectedIds([{ ...SARAH, isConnected: false }])).toEqual(new Set());
  });
});
