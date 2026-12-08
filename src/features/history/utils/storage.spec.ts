import {
  DELETION_MARK_LIFETIME_MS,
  HISTORY_PANEL_STORAGE_KEY,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_VERSION,
  MAX_HISTORY_ENTRIES,
  MAX_NOTE_LENGTH
} from '../constants';
import {
  createMemoryStorage,
  createOldTestEntry,
  createTestEntries,
  createTestEntry,
  TEST_AUTHOR,
  TEST_NOW
} from '../testUtils';
import type { HistoryEntry, HistoryTerm } from '../types';
import {
  getLocalStorage,
  isNewerHistoryFormat,
  parseHistory,
  readHistory,
  readHistoryText,
  readPanelOpen,
  toHistoryEntry,
  writeHistory,
  writePanelOpen
} from './storage';
import { createDeletionMark } from './entries';

/** Writes entries as the storage holds them. */
const toStoredText = (entries: unknown[], version: unknown = HISTORY_STORAGE_VERSION) =>
  JSON.stringify({ version, entries });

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

describe('parseHistory', () => {
  it('reads the entries written by the app, newest first', () => {
    const [newest, oldest] = createTestEntries(2);

    expect(parseHistory({ text: toStoredText([oldest, newest]), now: TEST_NOW })).toEqual([
      newest,
      oldest
    ]);
  });

  it('reads a history stored before #149, in the same version of the format', () => {
    const text = JSON.stringify({
      version: 1,
      entries: [
        {
          id: '0b9f3c1e-2d4a-4f6b-8c7d-9e0f1a2b3c4d',
          expression: [
            { type: 'number', value: '0.333333333333' },
            { type: 'operator', operator: '*' },
            { type: 'number', value: '3' }
          ],
          result: '1',
          note: 'Tiers',
          pinned: true,
          createdAt: TEST_NOW,
          updatedAt: TEST_NOW,
          deletedAt: null
        }
      ]
    });

    expect(parseHistory({ text, now: TEST_NOW })).toEqual([
      {
        id: '0b9f3c1e-2d4a-4f6b-8c7d-9e0f1a2b3c4d',
        expression: [
          { type: 'number', value: '0.333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1',
        note: 'Tiers',
        pinned: true,
        createdAt: TEST_NOW,
        updatedAt: TEST_NOW,
        deletedAt: null
      }
    ]);
  });

  it('keeps the valid entries and drops the invalid ones', () => {
    const entry = createTestEntry();
    const text = toStoredText([null, { ...createTestEntry(), result: 'NaN' }, entry, 'x']);

    expect(parseHistory({ text, now: TEST_NOW })).toEqual([entry]);
  });

  it('keeps the first of two entries with the same identifier', () => {
    const [first, second] = createTestEntries(2);

    expect(
      parseHistory({ text: toStoredText([first, { ...second, id: first.id }]), now: TEST_NOW })
    ).toEqual([first]);
  });

  it('purges the deletion marks older than 30 days', () => {
    const shown = createTestEntry();
    const oldMark = createTestEntry({ deletedAt: TEST_NOW - DELETION_MARK_LIFETIME_MS - 1 });

    expect(parseHistory({ text: toStoredText([shown, oldMark]), now: TEST_NOW })).toEqual([shown]);
  });

  it('caps the history to 500 shown entries, as one altered by hand', () => {
    const entries = createTestEntries(MAX_HISTORY_ENTRIES + 1);

    expect(parseHistory({ text: toStoredText(entries), now: TEST_NOW })).toEqual(
      entries.slice(0, MAX_HISTORY_ENTRIES)
    );
  });

  it.each([
    ['no text', null],
    ['an empty text', ''],
    ['text that is not JSON', '{"version":1,'],
    ['JSON of another shape', '[]'],
    ['JSON without entries', '{"version":1}'],
    ['entries that are not a list', '{"version":1,"entries":{}}'],
    ['another version', toStoredText([createTestEntry()], HISTORY_STORAGE_VERSION + 1)],
    ['no version', JSON.stringify({ entries: [createTestEntry()] })],
    ['a value that is not text', 42]
  ])('gives no entry for %s', (_name, text) => {
    expect(parseHistory({ text, now: TEST_NOW })).toEqual([]);
  });
});

describe('readHistory', () => {
  it('reads the history from the storage, under its key', () => {
    const entry = createTestEntry();
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: toStoredText([entry]) });

    expect(readHistory({ storage, now: TEST_NOW })).toEqual([entry]);
  });

  it('gives an empty history for an empty storage, or without storage', () => {
    expect(readHistory({ storage: createMemoryStorage(), now: TEST_NOW })).toEqual([]);
    expect(readHistory({ storage: null, now: TEST_NOW })).toEqual([]);
  });

  it('gives an empty history when the browser refuses the reading', () => {
    const storage = {
      getItem: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
      setItem: () => undefined
    };

    expect(readHistory({ storage, now: TEST_NOW })).toEqual([]);
  });
});

describe('readHistoryText', () => {
  it('reads the text of the history, under its key', () => {
    const text = toStoredText([createTestEntry()]);

    expect(readHistoryText(createMemoryStorage({ [HISTORY_STORAGE_KEY]: text }))).toBe(text);
  });

  it('gives null for an empty storage, without storage, or when the browser refuses it', () => {
    const refusedStorage = {
      getItem: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
      setItem: () => undefined
    };

    expect(readHistoryText(createMemoryStorage())).toBeNull();
    expect(readHistoryText(null)).toBeNull();
    expect(readHistoryText(refusedStorage)).toBeNull();
  });
});

describe('isNewerHistoryFormat', () => {
  it('tells a history stored in a newer format', () => {
    const text = toStoredText([createTestEntry()], HISTORY_STORAGE_VERSION + 1);

    expect(isNewerHistoryFormat(text)).toBe(true);
  });

  it.each([
    ['the format of this version', toStoredText([createTestEntry()])],
    ['an older format', toStoredText([], HISTORY_STORAGE_VERSION - 1)],
    ['a version that is not a number', toStoredText([], '2')],
    ['no version', JSON.stringify({ entries: [] })],
    ['text that is not JSON', '{"version":2,'],
    ['JSON of another shape', '[2]'],
    ['no text', null]
  ])('does not take %s for a newer format', (_name, text) => {
    expect(isNewerHistoryFormat(text)).toBe(false);
  });
});

describe('writeHistory', () => {
  it('writes the entries under the key of the history, with the version of the format', () => {
    const storage = createMemoryStorage();
    const entries = createTestEntries(2);

    const text = writeHistory({ storage, entries });

    expect(text).toBe(storage.items.get(HISTORY_STORAGE_KEY));
    expect(JSON.parse(text ?? '')).toEqual({ version: HISTORY_STORAGE_VERSION, entries });
  });

  it('writes what readHistory reads back', () => {
    const storage = createMemoryStorage();
    const entries: HistoryEntry[] = [
      createTestEntry({ note: 'Loyer partagé', pinned: true }),
      createDeletionMark({ id: 'deleted', createdAt: TEST_NOW - 1, deletedAt: TEST_NOW })
    ];

    writeHistory({ storage, entries });

    expect(readHistory({ storage, now: TEST_NOW })).toEqual(entries);
  });

  it('gives null and keeps what the storage held when it is full', () => {
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: 'before' });
    storage.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };

    expect(writeHistory({ storage, entries: createTestEntries(1) })).toBeNull();
    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe('before');
  });

  it('gives null without storage', () => {
    expect(writeHistory({ storage: null, entries: createTestEntries(1) })).toBeNull();
  });
});

describe('getLocalStorage', () => {
  it('gives the local storage of the page', () => {
    expect(getLocalStorage()).toBe(window.localStorage);
  });

  it('gives the storage of the scope given, or null when it has none', () => {
    const storage = createMemoryStorage();

    expect(getLocalStorage({ localStorage: storage })).toBe(storage);
    expect(getLocalStorage({})).toBeNull();
  });

  it('gives null when the browser refuses the storage of sites', () => {
    const scope = {
      get localStorage(): Storage {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      }
    };

    expect(getLocalStorage(scope)).toBeNull();
  });
});

describe('readPanelOpen', () => {
  it('opens the panel unless the user closed it (J14)', () => {
    expect(readPanelOpen(createMemoryStorage())).toBe(true);
    expect(readPanelOpen(createMemoryStorage({ [HISTORY_PANEL_STORAGE_KEY]: 'open' }))).toBe(true);
    expect(readPanelOpen(createMemoryStorage({ [HISTORY_PANEL_STORAGE_KEY]: 'closed' }))).toBe(
      false
    );
  });

  it('opens the panel for an unknown value, without storage or when the storage refuses', () => {
    const refusing = createMemoryStorage();
    refusing.getItem = () => {
      throw new DOMException('The storage is disabled.', 'SecurityError');
    };

    expect(readPanelOpen(createMemoryStorage({ [HISTORY_PANEL_STORAGE_KEY]: 'shut' }))).toBe(true);
    expect(readPanelOpen(null)).toBe(true);
    expect(readPanelOpen(refusing)).toBe(true);
  });
});

describe('writePanelOpen', () => {
  it('keeps whether the panel is open', () => {
    const storage = createMemoryStorage();

    expect(writePanelOpen({ storage, isOpen: false })).toBe(true);
    expect(storage.items.get(HISTORY_PANEL_STORAGE_KEY)).toBe('closed');
    expect(writePanelOpen({ storage, isOpen: true })).toBe(true);
    expect(storage.items.get(HISTORY_PANEL_STORAGE_KEY)).toBe('open');
  });

  it('writes nothing without storage or when the storage is full, without failing', () => {
    const full = createMemoryStorage();
    full.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };

    expect(writePanelOpen({ storage: null, isOpen: false })).toBe(false);
    expect(writePanelOpen({ storage: full, isOpen: false })).toBe(false);
  });
});
