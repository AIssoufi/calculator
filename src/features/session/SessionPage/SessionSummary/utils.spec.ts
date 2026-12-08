import { getSessionSummary } from './utils';

describe('getSessionSummary', () => {
  it('gives the host the line of the Collab mockup', () => {
    expect(getSessionSummary({ isHost: true, hostName: 'Adam', count: 2 })).toBe(
      'Votre session · 2 participants'
    );
  });

  it('writes one participant in the singular', () => {
    expect(getSessionSummary({ isHost: true, hostName: 'Adam', count: 1 })).toBe(
      'Votre session · 1 participant'
    );
  });

  it('names the host for a guest, eliding « de » before a vowel', () => {
    expect(getSessionSummary({ isHost: false, hostName: 'Adam', count: 4 })).toBe(
      "Session d'Adam · 4 participants"
    );
    expect(getSessionSummary({ isHost: false, hostName: 'Sarah', count: 3 })).toBe(
      'Session de Sarah · 3 participants'
    );
  });

  it('speaks of a shared session when the page does not know the host', () => {
    expect(getSessionSummary({ isHost: false, hostName: null, count: 2 })).toBe(
      'Session partagée · 2 participants'
    );
  });

  it('counts no one below zero', () => {
    expect(getSessionSummary({ isHost: true, hostName: 'Adam', count: -1 })).toBe(
      'Votre session · 0 participants'
    );
  });
});
