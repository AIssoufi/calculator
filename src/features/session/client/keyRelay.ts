import { addListener, type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { getKeyId } from '../../calculator/keyIds';
import type { KeyId } from '../../calculator/types';
import { isKeyId } from '../protocol';

/** Parameters of {@link listenToLocalKeys}. */
export interface ListenToLocalKeysParams {
  /**
   * `dispatch` of the store of the app, whose listener middleware takes listeners added on the
   * way, as `addListener` of Redux Toolkit does.
   */
  dispatch: Dispatch;
  /** Called after each key pressed on this page, once the calculator applied it. */
  onKey: (key: KeyId) => void;
}

/** Tells whether an action is the press of a key, whatever the way it was pressed. */
const isKeyPress = (action: UnknownAction): boolean => getKeyId(action) !== null;

/**
 * Follows the keys pressed on this page, by a click, a touch or the keyboard, through a listener
 * added to the store of the app on the way: the solo calculator holds none of the session code,
 * and its keys play their effects and write the history as they do alone (decision 0019).
 *
 * @returns A function that removes the listener.
 */
export const listenToLocalKeys = ({ dispatch, onKey }: ListenToLocalKeysParams): (() => void) => {
  const unsubscribe: unknown = dispatch(
    addListener({
      predicate: isKeyPress,
      effect: action => {
        const key = getKeyId(action);

        if (isKeyId(key)) {
          onKey(key);
        }
      }
    })
  );

  return () => {
    if (typeof unsubscribe === 'function') {
      unsubscribe();
    }
  };
};
