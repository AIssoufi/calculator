import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';

import { HISTORY_STORAGE_KEY, HISTORY_STORAGE_VERSION } from '../features/history/constants';
import { createMemoryStorage } from '../features/history/testUtils';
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
}

/** Reload of the tests, which jsdom cannot do: it does nothing. */
const ignoreReload = () => {};

/**
 * Renders an element with a store of its own, whose history starts from a storage in memory and
 * whose toasts last as long as the tokens say.
 *
 * @returns The result of `render`, the store, the storage and a user of user-event.
 */
export const renderWithStore = ({
  ui,
  entries = [],
  clipboard = null,
  reload = ignoreReload
}: RenderWithStoreParams) => {
  const storage = createMemoryStorage({
    [HISTORY_STORAGE_KEY]: JSON.stringify({ version: HISTORY_STORAGE_VERSION, entries })
  });
  const store = setupStore({ storage, clipboard, readProperty: readTokenProperty, reload });
  const user = userEvent.setup();

  return { ...render(<Provider store={store}>{ui}</Provider>), store, storage, user };
};
