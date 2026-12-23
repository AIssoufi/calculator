import { useEffect } from 'react';

import { useAppDispatch } from '../../../../../../app/hooks';
import type { AppDispatch, RootState } from '../../../../../../app/types';
import { hideToast, selectShownToast, showToast } from '../../../../../toast/toastSlice';
import { DEMO_HINT } from '../../constants';

/** Hides the toast of the demonstration if it is the one that shows, and no other. */
const hideDemoHint = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const toast = selectShownToast(getState());

  if (toast?.message === DEMO_HINT) {
    dispatch(hideToast(toast.id));
  }
};

/**
 * Answers a press on the picture of the demonstration with a toast, since nothing in it acts, and
 * takes the toast away with the demonstration, so that it does not follow the visitor back to
 * their calculator.
 *
 * @returns The answer to a press.
 */
export const useDemoHint = (): (() => void) => {
  const dispatch = useAppDispatch();

  useEffect(
    () => () => {
      dispatch(hideDemoHint());
    },
    [dispatch]
  );

  return () => {
    dispatch(showToast({ message: DEMO_HINT, tone: 'neutral' }));
  };
};
