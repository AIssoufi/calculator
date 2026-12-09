import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { type Mock, vi } from 'vitest';

import accountReducer from '../../account/accountSlice';
import historyReducer, { createHistoryState } from '../historySlice';
import { createMemoryStorage, TEST_NOW } from '../testUtils';
import type { HistoryEntry } from '../types';
import viewReducer from '../viewSlice';
import type { Fetch } from './api';
import type { SyncListenerState, SyncStartListening } from './engine';

/** A stamp of the server, after the time of the tests. */
export const STAMP = TEST_NOW + 1000;

/** The headers of an answer of the Worker. */
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * An answer of the Worker that went through, as JSON.
 *
 * @param body - What it holds.
 * @returns The answer, with the status 200.
 */
export const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: JSON_HEADERS });

/**
 * An answer of the Worker with an empty JSON body, such as a refusal.
 *
 * @param status - Its HTTP status.
 * @returns The answer.
 */
export const statusAnswer = (status: number) =>
  new Response('{}', { status, headers: JSON_HEADERS });

/** A Worker of the tests, which keeps what it receives. */
export interface TestWorker {
  /** The changes of each `POST`. */
  received: HistoryEntry[][];
  /** How many `GET` it answered. */
  reads: number;
  /** The changes it gives to a `GET`. */
  changes: HistoryEntry[];
  /** Whether the network fails. */
  isOffline: boolean;
  /** The status of its answers. */
  status: number;
  /** The `fetch` the sync calls. */
  fetch: Mock<Fetch>;
}

/** A Worker that keeps what it receives and answers with the changes of the account. */
export const createWorker = (): TestWorker => {
  const worker: TestWorker = {
    received: [],
    reads: 0,
    changes: [],
    isOffline: false,
    status: 200,
    fetch: vi.fn<Fetch>(async (_input, init) => {
      if (worker.isOffline) {
        throw new TypeError('Failed to fetch');
      }

      if (worker.status !== 200) {
        return statusAnswer(worker.status);
      }

      if (init?.method === 'POST') {
        const { changes } = JSON.parse(String(init.body)) as { changes: HistoryEntry[] };

        worker.received.push(changes);
        return json({ written: changes.length });
      }

      worker.reads += 1;
      return json({ entries: worker.changes, cursor: STAMP, isFullHistory: false });
    })
  };

  return worker;
};

/**
 * A storage with `removeItem`, as the local storage of a browser.
 *
 * @param initial - Its items at first, by key. @default {}
 * @returns The storage.
 */
export const createBrowserStorage = (initial: Record<string, string> = {}) => {
  const storage = createMemoryStorage(initial);

  return {
    ...storage,
    removeItem: (key: string) => {
      storage.items.delete(key);
    }
  };
};

/**
 * Creates a store with the history, the account and the view of the history, and the listener
 * middleware the sync listens with.
 *
 * @param entries - The entries of the history. @default []
 * @returns The store and its `startListening`.
 */
export const createSyncStore = (entries: HistoryEntry[] = []) => {
  const listenerMiddleware = createListenerMiddleware<SyncListenerState>();
  const store = configureStore({
    reducer: { history: historyReducer, account: accountReducer, historyView: viewReducer },
    preloadedState: { history: createHistoryState(entries) },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, startListening: listenerMiddleware.startListening as SyncStartListening };
};
