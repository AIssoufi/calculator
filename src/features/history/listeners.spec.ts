import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer, {
  pressDigit,
  pressEquals,
  pressOperator
} from '../calculator/calculatorSlice';
import { OPERATORS } from '../calculator/constants';
import { HISTORY_STORAGE_KEY, HISTORY_STORAGE_VERSION } from './constants';
import historyReducer, {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  saveHistoryNote,
  pinHistoryEntry,
  setSessionRecording,
  undoHistoryRemoval
} from './historySlice';
import { addHistoryListeners, type HistoryListenerState } from './listeners';
import { createMemoryStorage, createTestEntry, TEST_AUTHOR } from './testUtils';
import type { HistoryEntry, HistoryStorage } from './types';
import { createDeletionMark } from './utils/entries';

/** Creates a store whose listeners record the calculations and write them to the storage. */
const setup = (storage: HistoryStorage | null = createMemoryStorage()) => {
  const listenerMiddleware = createListenerMiddleware<HistoryListenerState>();
  const removeListeners = addHistoryListeners({
    startListening: listenerMiddleware.startListening,
    storage
  });
  const store = configureStore({
    reducer: { calculator: calculatorReducer, history: historyReducer },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

/** Types `12 + 3 =` on the calculator of a store. */
const computeTwelvePlusThree = (store: ReturnType<typeof setup>['store']) => {
  store.dispatch(pressDigit('1'));
  store.dispatch(pressDigit('2'));
  store.dispatch(pressOperator(OPERATORS.ADD));
  store.dispatch(pressDigit('3'));
  store.dispatch(pressEquals());
};

/** Writes entries as the storage holds them, as another tab would. */
const toStoredText = (entries: unknown[], version = HISTORY_STORAGE_VERSION) =>
  JSON.stringify({ version, entries });

/** Reads the entries written to a storage in memory. */
const readStored = (storage: ReturnType<typeof createMemoryStorage>) =>
  JSON.parse(storage.items.get(HISTORY_STORAGE_KEY) ?? 'null')?.entries;

describe('addHistoryListeners', () => {
  it('adds the calculation of each = that applies an operator', () => {
    const { store } = setup();

    computeTwelvePlusThree(store);
    store.dispatch(pressEquals());

    expect(store.getState().history.entries).toMatchObject([
      { result: '18', expression: [{ value: '15' }, { operator: '+' }, { value: '3' }] },
      { result: '15', expression: [{ value: '12' }, { operator: '+' }, { value: '3' }] }
    ]);
  });

  it('adds nothing for 5 =, nor for a division by zero', () => {
    const { store } = setup();

    store.dispatch(pressDigit('5'));
    store.dispatch(pressEquals());
    store.dispatch(pressOperator(OPERATORS.DIVIDE));
    store.dispatch(pressDigit('0'));
    store.dispatch(pressEquals());

    expect(store.getState().history.entries).toEqual([]);
  });

  describe('in a shared session', () => {
    const self = { ...TEST_AUTHOR, isSelf: true };

    it('records nothing while the session is online, which sends its results itself', () => {
      const storage = createMemoryStorage();
      const { store } = setup(storage);

      store.dispatch(setSessionRecording({ author: self, isOnline: true }));
      computeTwelvePlusThree(store);

      expect(store.getState().history.entries).toEqual([]);
      expect(storage.items.has(HISTORY_STORAGE_KEY)).toBe(false);
    });

    it('records the calculations made here as this browser once the connection is lost', () => {
      const storage = createMemoryStorage();
      const { store } = setup(storage);

      store.dispatch(setSessionRecording({ author: self, isOnline: false }));
      computeTwelvePlusThree(store);

      expect(store.getState().history.entries).toMatchObject([{ result: '15', author: self }]);
      expect(readStored(storage)).toMatchObject([{ result: '15', author: self }]);
    });

    it('writes the initial of the author to the storage, never their first name', () => {
      const storage = createMemoryStorage();
      const { store } = setup(storage);

      store.dispatch(
        addHistoryEntry({
          expression: [{ type: 'number', value: '15' }],
          result: '15',
          author: TEST_AUTHOR,
          authorName: 'Sarah'
        })
      );

      expect(readStored(storage)).toMatchObject([{ author: TEST_AUTHOR }]);
      expect(storage.items.get(HISTORY_STORAGE_KEY)).not.toContain('Sarah');
    });

    it('records without author again once the session ends', () => {
      const { store } = setup();

      store.dispatch(setSessionRecording({ author: self, isOnline: true }));
      store.dispatch(setSessionRecording(null));
      computeTwelvePlusThree(store);

      expect(store.getState().history.entries).toHaveLength(1);
      expect(store.getState().history.entries[0]).not.toHaveProperty('author');
    });
  });

  it('writes the history to the storage after each change', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);

    computeTwelvePlusThree(store);
    const [entry] = store.getState().history.entries;

    expect(readStored(storage)).toEqual([entry]);

    const changes = [
      saveHistoryNote({ id: entry.id, note: 'Courses' }),
      pinHistoryEntry({ id: entry.id, pinned: true }),
      deleteHistoryEntry(entry.id),
      undoHistoryRemoval(),
      clearHistory()
    ];

    for (const change of changes) {
      store.dispatch(change);
      expect(readStored(storage)).toEqual(store.getState().history.entries);
    }
  });

  it('writes nothing for a key that changes no entry', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);

    store.dispatch(pressDigit('7'));

    expect(storage.items.has(HISTORY_STORAGE_KEY)).toBe(false);
  });

  it('keeps recording in memory when the storage is full', () => {
    const storage = createMemoryStorage();
    storage.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
    const { store } = setup(storage);

    computeTwelvePlusThree(store);

    expect(store.getState().history.entries).toHaveLength(1);
    expect(store.getState().calculator.engine.entry).toBe('15');
  });

  it('keeps every calculation of the visit while the storage refuses them', () => {
    const storedEntry = createTestEntry();
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: toStoredText([storedEntry]) });
    storage.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
    const { store } = setup(storage);

    computeTwelvePlusThree(store);
    computeTwelvePlusThree(store);

    expect(store.getState().history.entries).toHaveLength(2);
    expect(store.getState().history.entries).not.toContainEqual(storedEntry);
  });

  it('applies a change to the history another tab stored meanwhile, erasing none of it', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);
    computeTwelvePlusThree(store);
    const [ownEntry] = store.getState().history.entries;
    const otherEntry = createTestEntry({ note: 'Autre onglet' });

    storage.items.set(HISTORY_STORAGE_KEY, toStoredText([ownEntry, otherEntry]));
    computeTwelvePlusThree(store);

    const stored = readStored(storage);

    expect(stored).toHaveLength(3);
    expect(stored).toContainEqual(ownEntry);
    expect(stored).toContainEqual(otherEntry);
    expect(store.getState().history.entries).toEqual(stored);
  });

  it('puts back exactly what this tab removed, after another tab wrote', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);
    computeTwelvePlusThree(store);
    const [ownEntry] = store.getState().history.entries;
    store.dispatch(deleteHistoryEntry(ownEntry.id));
    const otherEntry = createTestEntry({ note: 'Autre onglet' });

    storage.items.set(HISTORY_STORAGE_KEY, toStoredText([...readStored(storage), otherEntry]));
    store.dispatch(undoHistoryRemoval());

    const stored = readStored(storage);

    expect(stored).toContainEqual(ownEntry);
    expect(stored).toContainEqual(otherEntry);
    expect(store.getState().history.lastRemoved).toBeNull();
  });

  it('puts back what this tab removed, even when another tab had removed it first', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);
    computeTwelvePlusThree(store);
    computeTwelvePlusThree(store);
    const [newest, oldest] = store.getState().history.entries;
    store.dispatch(deleteHistoryEntry(oldest.id));
    const deletedElsewhere = createDeletionMark({ ...newest, deletedAt: Date.now() });

    storage.items.set(
      HISTORY_STORAGE_KEY,
      toStoredText([deletedElsewhere, ...readStored(storage).slice(1)])
    );
    store.dispatch(deleteHistoryEntry(newest.id));
    store.dispatch(undoHistoryRemoval());

    const shownIds = readStored(storage)
      .filter((entry: HistoryEntry) => entry.deletedAt === null)
      .map((entry: HistoryEntry) => entry.id);

    expect(shownIds).toEqual([newest.id]);
  });

  it('gives the pin chosen, even when another tab gave it first', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);
    computeTwelvePlusThree(store);
    const [entry] = store.getState().history.entries;

    storage.items.set(HISTORY_STORAGE_KEY, toStoredText([{ ...entry, pinned: true }]));
    store.dispatch(pinHistoryEntry({ id: entry.id, pinned: true }));

    expect(readStored(storage)).toMatchObject([{ id: entry.id, pinned: true }]);
    expect(store.getState().history.entries).toMatchObject([{ id: entry.id, pinned: true }]);
  });

  it('never writes over a history stored in a newer format', () => {
    const newerText = toStoredText([], HISTORY_STORAGE_VERSION + 1);
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: newerText });
    const { store } = setup(storage);

    computeTwelvePlusThree(store);

    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(newerText);
    expect(store.getState().history.entries).toHaveLength(1);
  });

  it('records in memory only without storage', () => {
    const { store } = setup(null);

    computeTwelvePlusThree(store);

    expect(store.getState().history.entries).toHaveLength(1);
  });

  it('records nothing once the listeners are removed', () => {
    const { store, removeListeners } = setup();

    removeListeners();
    computeTwelvePlusThree(store);

    expect(store.getState().history.entries).toEqual([]);
  });
});
