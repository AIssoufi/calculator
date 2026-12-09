import { describe, expect, it } from 'vitest';

import { HOST, PEER_ID, buildParticipant } from '../../client/testUtils';
import { toShownCursors } from './utils';

const SARAH = buildParticipant();
const POSITION = { x: 0.25, y: 0.75 };

describe('toShownCursors', () => {
  it('names each cursor with the first name and the color of its participant', () => {
    expect(
      toShownCursors({
        cursors: [{ participantId: PEER_ID, position: POSITION, isAway: false }],
        participants: [HOST, SARAH]
      })
    ).toEqual([
      { participantId: PEER_ID, name: 'Sarah', color: 'peer-1', position: POSITION, isAway: false }
    ]);
  });

  it('keeps the first name alone for a cursor that stays still, which the label follows', () => {
    const [cursor] = toShownCursors({
      cursors: [{ participantId: HOST.id, position: POSITION, isAway: true }],
      participants: [HOST, SARAH]
    });

    expect(cursor).toMatchObject({ name: 'Adam', color: 'ink', isAway: true });
  });

  it('keeps a first name of 30 characters whole, which the label cuts', () => {
    const longName = 'Maximilienne-Alexandrine Dupon';
    const [cursor] = toShownCursors({
      cursors: [{ participantId: PEER_ID, position: POSITION, isAway: true }],
      participants: [{ ...SARAH, name: longName }]
    });

    expect(cursor?.name).toBe(longName);
  });

  it('keeps the order of the cursors', () => {
    const cursors = toShownCursors({
      cursors: [
        { participantId: PEER_ID, position: POSITION, isAway: false },
        { participantId: HOST.id, position: POSITION, isAway: false }
      ],
      participants: [HOST, SARAH]
    });

    expect(cursors.map(cursor => cursor.name)).toEqual(['Sarah', 'Adam']);
  });

  it('leaves out the cursor of a participant it does not know', () => {
    expect(
      toShownCursors({
        cursors: [{ participantId: 'stranger', position: POSITION, isAway: false }],
        participants: [HOST, SARAH]
      })
    ).toEqual([]);
  });

  it('gives nothing without cursors or without participants', () => {
    expect(toShownCursors({ cursors: [], participants: [HOST] })).toEqual([]);
    expect(
      toShownCursors({
        cursors: [{ participantId: PEER_ID, position: POSITION, isAway: false }],
        participants: []
      })
    ).toEqual([]);
  });
});
