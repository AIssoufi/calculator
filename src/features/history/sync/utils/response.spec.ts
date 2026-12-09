import { describe, expect, it } from 'vitest';

import { createTestEntry, TEST_NOW } from '../../testUtils';
import { createDeletionMark } from '../../utils/entries';
import { parseChangesResponse, parseWriteResponse } from './response';

describe('parseChangesResponse', () => {
  it('reads the entries, the cursor and the mark of the whole history', () => {
    const entry = createTestEntry({ note: 'TVA' });
    const mark = createDeletionMark({ ...createTestEntry(), deletedAt: TEST_NOW });

    expect(
      parseChangesResponse({ entries: [entry, mark], cursor: TEST_NOW, isFullHistory: false })
    ).toEqual({ entries: [entry, mark], cursor: TEST_NOW, isFullHistory: false });
  });

  it('reads an empty history at the cursor 0', () => {
    expect(parseChangesResponse({ entries: [], cursor: 0, isFullHistory: true })).toEqual({
      entries: [],
      cursor: 0,
      isFullHistory: true
    });
  });

  it('leaves out the entries that do not read', () => {
    const entry = createTestEntry();

    expect(
      parseChangesResponse({
        entries: [null, 'entry', { id: 'no-fields' }, { ...entry, id: '' }, entry],
        cursor: 1,
        isFullHistory: false
      })
    ).toEqual({ entries: [entry], cursor: 1, isFullHistory: false });
  });

  it('keeps the last version of an identifier given twice, at its place', () => {
    const entry = createTestEntry();
    const other = createTestEntry();
    const later = { ...entry, note: 'Plus tard' };

    expect(
      parseChangesResponse({ entries: [entry, other, later], cursor: 1, isFullHistory: false })
        ?.entries
    ).toEqual([other, later]);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['a list', []],
    ['a text', 'entries'],
    ['no entries', { cursor: 0, isFullHistory: true }],
    ['entries that are no list', { entries: {}, cursor: 0, isFullHistory: true }],
    ['no cursor', { entries: [], isFullHistory: true }],
    ['a negative cursor', { entries: [], cursor: -1, isFullHistory: true }],
    ['a decimal cursor', { entries: [], cursor: 1.5, isFullHistory: true }],
    ['a cursor as text', { entries: [], cursor: '12', isFullHistory: true }],
    ['a cursor past the safe integers', { entries: [], cursor: 2 ** 53, isFullHistory: true }],
    ['NaN as cursor', { entries: [], cursor: Number.NaN, isFullHistory: true }],
    ['no mark of the whole history', { entries: [], cursor: 0 }],
    ['a mark as text', { entries: [], cursor: 0, isFullHistory: 'true' }]
  ])('gives null for %s', (_name, body) => {
    expect(parseChangesResponse(body)).toBeNull();
  });
});

describe('parseWriteResponse', () => {
  it('reads how many changes the server kept, 0 included', () => {
    expect(parseWriteResponse({ written: 3 })).toBe(3);
    expect(parseWriteResponse({ written: 0 })).toBe(0);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['a number alone', 3],
    ['no count', {}],
    ['a negative count', { written: -1 }],
    ['a decimal count', { written: 1.5 }],
    ['a count as text', { written: '3' }],
    ['NaN', { written: Number.NaN }]
  ])('gives null for %s', (_name, body) => {
    expect(parseWriteResponse(body)).toBeNull();
  });
});
