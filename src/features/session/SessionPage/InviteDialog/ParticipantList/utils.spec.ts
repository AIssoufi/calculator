import { HOST, OWN, buildParticipant } from '../../../client/testUtils';
import {
  getFreeSeatsText,
  getParticipantsCaption,
  getRoleText,
  listYouFirst,
  pickFocusAfterRemoval
} from './utils';

const SARAH = buildParticipant();

describe('getParticipantsCaption', () => {
  it.each([
    [1, 'Participants · 1 sur 4'],
    [2, 'Participants · 2 sur 4'],
    [4, 'Participants · 4 sur 4']
  ])('counts %i participants out of four', (count, caption) => {
    expect(getParticipantsCaption(count)).toBe(caption);
  });
});

describe('getFreeSeatsText', () => {
  it('writes one free seat in the singular', () => {
    expect(getFreeSeatsText(1)).toBe('1 place libre');
  });

  it.each([2, 3])('writes %i free seats in the plural', count => {
    expect(getFreeSeatsText(count)).toBe(`${count} places libres`);
  });

  it.each([0, -1, Number.NaN])('writes nothing for %s free seats', count => {
    expect(getFreeSeatsText(count)).toBe('');
  });
});

describe('getRoleText', () => {
  it('calls the host « Hôte », whatever the guests may do', () => {
    expect(getRoleText({ participant: HOST, guestRole: 'calculate' })).toBe('Hôte');
    expect(getRoleText({ participant: HOST, guestRole: 'watch' })).toBe('Hôte');
  });

  it('gives a guest the role the host chose', () => {
    expect(getRoleText({ participant: SARAH, guestRole: 'calculate' })).toBe('Peut calculer');
    expect(getRoleText({ participant: SARAH, guestRole: 'watch' })).toBe('Peut regarder');
  });

  it('gives a guest « Peut calculer » for a role it does not know', () => {
    expect(getRoleText({ participant: SARAH, guestRole: 'admin' as never })).toBe('Peut calculer');
  });
});

describe('listYouFirst', () => {
  it('puts this browser first, the others in order of arrival', () => {
    expect(listYouFirst({ participants: [HOST, SARAH, OWN], you: OWN.id })).toEqual([
      OWN,
      HOST,
      SARAH
    ]);
  });

  it('keeps the order when this browser is already first or not known', () => {
    expect(listYouFirst({ participants: [HOST, SARAH], you: HOST.id })).toEqual([HOST, SARAH]);
    expect(listYouFirst({ participants: [HOST, SARAH], you: null })).toEqual([HOST, SARAH]);
    expect(listYouFirst({ participants: [HOST, SARAH], you: 'nobody' })).toEqual([HOST, SARAH]);
  });

  it('gives an empty list for no participant', () => {
    expect(listYouFirst({ participants: [], you: OWN.id })).toEqual([]);
  });
});

describe('pickFocusAfterRemoval', () => {
  it('gives the focus to the « Retirer » that takes the place of the removed one', () => {
    expect(pickFocusAfterRemoval({ count: 2, removedIndex: 0 })).toBe(0);
    expect(pickFocusAfterRemoval({ count: 2, removedIndex: 1 })).toBe(1);
  });

  it('gives it to the last one when the removed one was last', () => {
    expect(pickFocusAfterRemoval({ count: 2, removedIndex: 2 })).toBe(1);
    expect(pickFocusAfterRemoval({ count: 1, removedIndex: 5 })).toBe(0);
  });

  it('gives it to no « Retirer » when none is left', () => {
    expect(pickFocusAfterRemoval({ count: 0, removedIndex: 0 })).toBeNull();
    expect(pickFocusAfterRemoval({ count: -1, removedIndex: 0 })).toBeNull();
    expect(pickFocusAfterRemoval({ count: Number.NaN, removedIndex: 0 })).toBeNull();
  });

  it('takes the first one for a position that is not one', () => {
    expect(pickFocusAfterRemoval({ count: 3, removedIndex: -1 })).toBe(0);
    expect(pickFocusAfterRemoval({ count: 3, removedIndex: Number.NaN })).toBe(0);
    expect(pickFocusAfterRemoval({ count: 3, removedIndex: 1.5 })).toBe(0);
  });
});
