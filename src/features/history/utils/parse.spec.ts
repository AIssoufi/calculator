import { MAX_NOTE_LENGTH } from '../constants';
import { createOldTestEntry, createTestEntry, TEST_AUTHOR, TEST_NOW } from '../testUtils';
import type { HistoryTerm } from '../types';
import { createDeletionMark } from './entries';
import { toHistoryEntry } from './parse';

describe('toHistoryEntry', () => {
  it('reads an entry written by the app', () => {
    const entry = createTestEntry({ note: 'TVA', pinned: true });

    expect(toHistoryEntry(JSON.parse(JSON.stringify(entry)))).toEqual(entry);
  });

  it('reads a deletion mark with its identifier and its dates only, whatever else it holds', () => {
    const entry = createTestEntry({ note: 'TVA', pinned: true, deletedAt: TEST_NOW });
    const { id, createdAt } = entry;
    const mark = createDeletionMark({ id, createdAt, deletedAt: TEST_NOW });

    expect(toHistoryEntry(entry)).toEqual(mark);
    expect(toHistoryEntry({ ...entry, result: 'Erreur', expression: 'x', note: 1 })).toEqual(mark);
    expect(toHistoryEntry(mark)).toEqual(mark);
  });

  it('reads who pressed `=` in a shared session', () => {
    const entry = createTestEntry({ author: TEST_AUTHOR });

    expect(toHistoryEntry(JSON.parse(JSON.stringify(entry)))).toEqual(entry);
  });

  it.each([
    ['a color no participant has', { ...TEST_AUTHOR, color: 'red' }],
    ['a first name instead of an initial', { ...TEST_AUTHOR, initial: 'Sarah' }],
    ['a text', 'S']
  ])('keeps the calculation and leaves out an author with %s', (_case, author) => {
    const entry = createTestEntry();

    expect(toHistoryEntry({ ...entry, author })).toEqual(entry);
  });

  it('keeps no author in a deletion mark', () => {
    const entry = createTestEntry({ author: TEST_AUTHOR, deletedAt: TEST_NOW });

    expect(toHistoryEntry(entry)).not.toHaveProperty('author');
  });

  it('reads every kind of term, a negative number and an exponent included', () => {
    const expression = [
      { type: 'number', value: '-1.52415787502e+16' },
      { type: 'operator', operator: '/' },
      { type: 'percent', value: '0.5' }
    ];

    expect(toHistoryEntry({ ...createTestEntry(), expression })?.expression).toEqual(expression);
  });

  it('reads the full value and mark of a number taken from a rounded result (Q59, #182)', () => {
    const expression = [
      {
        type: 'number',
        value: '0.333333333333',
        fullValue: '0.3333333333333333',
        isRounded: true
      },
      { type: 'operator', operator: '*' },
      {
        type: 'percent',
        value: '1.52415787502e+16',
        fullValue: '15241578750190520',
        isRounded: true
      },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '100000000', isRounded: true }
    ];
    const entry = createTestEntry({
      expression: expression as HistoryTerm[],
      result: '0.333333333333',
      resultFullValue: '0.3333333333333333',
      isResultRounded: true
    });

    expect(toHistoryEntry(JSON.parse(JSON.stringify(entry)))).toEqual(entry);
  });

  it('reads the numbers of an entry stored since #182 without a mark as exact', () => {
    const expression = [
      { type: 'number', value: '1234567890123456' },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '1' }
    ];
    const entry = createTestEntry({
      expression: expression as HistoryTerm[],
      result: '1234567890123457'
    });

    expect(toHistoryEntry(JSON.parse(JSON.stringify(entry)))).toEqual(entry);
  });

  it.each([
    ['false', false],
    ['a text', 'true'],
    ['a number', 1],
    ['null', null]
  ])('keeps no mark that is %s on a number', (_case, isRounded) => {
    const expression = [
      { type: 'number', value: '100000000', isRounded },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '1000' }
    ];

    expect(toHistoryEntry({ ...createTestEntry(), expression })?.expression[0]).toEqual({
      type: 'number',
      value: '100000000'
    });
  });

  it.each([
    ['null', null],
    ['a number, not a text', 1 / 3],
    ['written with a decimal comma', '0,3333333333333333'],
    ['shown otherwise by the screen', '0.5'],
    ['the result itself', '0.333333333333']
  ])('keeps the result without a full value that is %s', (_case, resultFullValue) => {
    const stored = {
      ...createTestEntry({ result: '0.333333333333', isResultRounded: true }),
      resultFullValue
    };
    const entry = toHistoryEntry(stored);

    expect(entry).toMatchObject({ result: '0.333333333333', isResultRounded: true });
    expect(entry).not.toHaveProperty('resultFullValue');
  });

  describe('an entry stored before #182, without the mark of its result', () => {
    it('gives its numbers the mark their link read them with, and its result none', () => {
      const stored = createOldTestEntry({
        expression: [
          { type: 'number', value: '0.333333333333', fullValue: '0.3333333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '1.23456789013e+11' },
          { type: 'operator', operator: '+' },
          { type: 'number', value: '1234567890123456' },
          { type: 'operator', operator: '-' },
          { type: 'number', value: '100000000' }
        ],
        result: '1.23456789013e+11'
      });
      const entry = toHistoryEntry(JSON.parse(JSON.stringify(stored)));

      expect(entry?.expression).toEqual([
        {
          type: 'number',
          value: '0.333333333333',
          fullValue: '0.3333333333333333',
          isRounded: true
        },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '1.23456789013e+11', isRounded: true },
        { type: 'operator', operator: '+' },
        { type: 'number', value: '1234567890123456', isRounded: true },
        { type: 'operator', operator: '-' },
        { type: 'number', value: '100000000' }
      ]);
      expect(entry).not.toHaveProperty('isResultRounded');
      expect(entry).not.toHaveProperty('resultFullValue');
    });

    it('reads the same entry again with the same marks', () => {
      const stored = createOldTestEntry({
        expression: [
          { type: 'number', value: '1.23456789013e+11' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '3.70370367039e+11'
      });
      const once = toHistoryEntry(JSON.parse(JSON.stringify(stored)));

      expect(toHistoryEntry(JSON.parse(JSON.stringify(once)))).toEqual(once);
    });

    it.each([
      ['a text', 'false'],
      ['null', null]
    ])('reads an entry whose result mark is %s as one stored before #182', (_case, mark) => {
      const stored = {
        ...createOldTestEntry({
          expression: [
            { type: 'number', value: '1.23456789013e+11' },
            { type: 'operator', operator: '*' },
            { type: 'number', value: '3' }
          ]
        }),
        isResultRounded: mark
      };
      const entry = toHistoryEntry(stored);

      expect(entry?.expression[0]).toEqual({
        type: 'number',
        value: '1.23456789013e+11',
        isRounded: true
      });
      expect(entry).not.toHaveProperty('isResultRounded');
    });
  });

  it('reads an entry stored before #149, whose numbers have no full value', () => {
    const stored = {
      ...createOldTestEntry(),
      expression: [
        { type: 'number', value: '0.333333333333' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' }
      ],
      result: '1'
    };

    expect(toHistoryEntry(stored)?.expression).toEqual(stored.expression);
    expect(toHistoryEntry(stored)?.expression[0]).not.toHaveProperty('fullValue');
  });

  it.each([
    ['null', null],
    ['a number, not a text', 1 / 3],
    ['an empty text', ''],
    ['written with a decimal comma', '0,3333333333333333'],
    ['not finite', '1e+400'],
    ['shown otherwise by the screen', '0.5'],
    ['an object', { value: '0.3333333333333333' }]
  ])('keeps the term without a full value that is %s', (_case, fullValue) => {
    const expression = [
      { type: 'number', value: '0.333333333333', fullValue },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '3' }
    ];
    const entry = toHistoryEntry({ ...createTestEntry(), expression, result: '1' });

    expect(entry?.expression[0]).toStrictEqual({ type: 'number', value: '0.333333333333' });
  });

  it('cuts a note longer than 60 characters, as one altered by hand', () => {
    const entry = toHistoryEntry({ ...createTestEntry(), note: 'a'.repeat(MAX_NOTE_LENGTH + 1) });

    expect(entry?.note).toHaveLength(MAX_NOTE_LENGTH);
  });

  it.each([
    ['a missing identifier', { id: undefined }],
    ['an empty identifier', { id: '' }],
    ['a result that is not a number', { result: 'Erreur' }],
    ['a result as a number', { result: 150 }],
    ['a missing note', { note: undefined }],
    ['a pin that is not a boolean', { pinned: 'true' }],
    ['a creation date that is not a number', { createdAt: '2026-12-07' }],
    ['a creation date that is not finite', { createdAt: Number.NaN }],
    ['a missing update date', { updatedAt: undefined }],
    ['a missing deletion mark', { deletedAt: undefined }],
    ['a deletion mark that is not a date', { deletedAt: '2026-12-07' }],
    ['a deletion mark that is not finite', { deletedAt: Number.POSITIVE_INFINITY }],
    ['a deletion mark without identifier', { deletedAt: TEST_NOW, id: undefined }],
    ['an empty expression', { expression: [] }],
    ['an expression that is not a list', { expression: '1250 × 12 %' }],
    ['an = in the expression', { expression: [{ type: 'equals' }] }],
    ['an unknown operator', { expression: [{ type: 'operator', operator: '^' }] }],
    ['a term with text', { expression: [{ type: 'number', value: 'douze' }] }],
    ['an unknown term', { expression: [{ type: 'root', value: '4' }] }],
    ['a term that is not an object', { expression: ['1250'] }]
  ])('refuses an entry with %s', (_name, change) => {
    expect(toHistoryEntry({ ...createTestEntry(), ...change })).toBeNull();
  });

  it.each([[null], [undefined], ['entry'], [42], [[createTestEntry()]]])('refuses %j', value => {
    expect(toHistoryEntry(value)).toBeNull();
  });
});
