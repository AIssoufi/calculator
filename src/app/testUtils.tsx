import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';

import type { AccountPage } from '../features/account/listeners';
import { HISTORY_STORAGE_KEY, HISTORY_STORAGE_VERSION } from '../features/history/constants';
import { createMemoryStorage } from '../features/history/testUtils';
import type { SyncStartModule } from '../features/history/sync/trigger';
import type { HistoryEntry } from '../features/history/types';
import { readTokenProperty } from '../features/effects/testUtils';
import { setupStore } from './store';

/** Parameters of {@link renderWithStore}. */
interface RenderWithStoreParams {
  /** Element to render. */
  ui: ReactElement;
  /** Entries the storage holds when the store is created. @default [] */
  entries?: HistoryEntry[];
  /** Clipboard the store copies to. @default null */
  clipboard?: Pick<Clipboard, 'writeText'> | null;
  /** Reloads the page, which jsdom cannot do. @default a function that does nothing */
  reload?: () => void;
  /**
   * The page of the account, whose `assign` jsdom cannot follow.
   * @default the calculator at `http://localhost:3000/`, whose `assign` is a mock
   */
  page?: AccountPage;
  /**
   * Loads the sync of the account history once a user signed in.
   * @default a sync that does nothing, so that a test of the account sends no request of the history
   */
  loadHistorySync?: () => Promise<SyncStartModule>;
}

/** The address of the page of the tests, that of jsdom. */
const TEST_PAGE_ADDRESS = 'http://localhost:3000/';

/**
 * Creates the page of the tests: the calculator, whose navigation a mock records.
 *
 * @param pathname - The path of the page. @default '/'
 * @returns The page.
 */
export const createTestPage = (pathname = '/'): AccountPage => ({
  href: new URL(pathname, TEST_PAGE_ADDRESS).href,
  pathname,
  assign: vi.fn()
});

/** Reload of the tests, which jsdom cannot do: it does nothing. */
const ignoreReload = () => {};

/** A sync of the account history and of its settings that does nothing, the default of the tests. */
const loadIdleHistorySync = (): Promise<SyncStartModule> =>
  Promise.resolve({
    startHistorySync: () => undefined,
    startSettingsSync: () => Promise.resolve()
  });

/**
 * Renders an element with a store of its own, whose history starts from a storage in memory and
 * whose toasts last as long as the tokens say.
 *
 * @returns The result of `render`, the store, the storage, a user of user-event and the page.
 */
export const renderWithStore = ({
  ui,
  entries = [],
  clipboard = null,
  reload = ignoreReload,
  page = createTestPage(),
  loadHistorySync = loadIdleHistorySync
}: RenderWithStoreParams) => {
  const storage = createMemoryStorage({
    [HISTORY_STORAGE_KEY]: JSON.stringify({ version: HISTORY_STORAGE_VERSION, entries })
  });
  const store = setupStore({
    storage,
    clipboard,
    readProperty: readTokenProperty,
    reload,
    page,
    loadHistorySync
  });
  const user = userEvent.setup();

  return { ...render(<Provider store={store}>{ui}</Provider>), store, storage, user, page };
};
