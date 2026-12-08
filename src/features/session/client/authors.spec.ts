import { describe, expect, it } from 'vitest';

import { findAuthor } from './authors';
import { buildParticipant, HOST, HOST_ID, OWN, OWN_ID, PEER_ID } from './testUtils';

/** The guest Sarah, in the session with the host and this browser. */
const SARAH = buildParticipant();

/** The participants of the session of the tests. */
const PARTICIPANTS = [HOST, OWN, SARAH];

describe('findAuthor', () => {
  it('gives the initial and the color of who pressed =, and their first name apart', () => {
    expect(findAuthor({ participants: PARTICIPANTS, participantId: PEER_ID, you: OWN_ID })).toEqual(
      { author: { initial: 'S', color: 'peer-1', isSelf: false }, name: 'Sarah' }
    );
  });

  it('gives the host in white', () => {
    expect(
      findAuthor({ participants: PARTICIPANTS, participantId: HOST_ID, you: OWN_ID })?.author
    ).toEqual({ initial: 'A', color: 'ink', isSelf: false });
  });

  it('marks the participant of this browser', () => {
    expect(findAuthor({ participants: PARTICIPANTS, participantId: OWN_ID, you: OWN_ID })).toEqual({
      author: { initial: 'K', color: 'peer-2', isSelf: true },
      name: 'Karim'
    });
  });

  it('keeps an accent or an emoji at the start of a first name whole in the initial', () => {
    const participants = [
      buildParticipant({ id: 'elodie-id', name: 'élodie' }),
      buildParticipant({ id: 'emoji-id', name: '😀 Karim' })
    ];

    expect(
      findAuthor({ participants, participantId: 'elodie-id', you: OWN_ID })?.author
    ).toMatchObject({ initial: 'É' });
    expect(
      findAuthor({ participants, participantId: 'emoji-id', you: OWN_ID })?.author
    ).toMatchObject({ initial: '😀' });
  });

  it('marks nobody before the welcome', () => {
    expect(
      findAuthor({ participants: PARTICIPANTS, participantId: OWN_ID, you: null })?.author.isSelf
    ).toBe(false);
  });

  it.each([
    ['an identifier no participant has', 'gone-id', PARTICIPANTS],
    ['no identifier', null, PARTICIPANTS],
    ['an empty identifier', '', PARTICIPANTS],
    ['no participants', PEER_ID, []]
  ])('gives null for %s', (_case, participantId, participants) => {
    expect(findAuthor({ participants, participantId, you: OWN_ID })).toBeNull();
  });
});
