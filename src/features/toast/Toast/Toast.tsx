import { type FocusEvent, useRef } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { ALERT_ICON_SYMBOL, CHECK_ICON_SYMBOL } from '../constants';
import { hideToast, selectShownToast } from '../toastSlice';
import { getFocusOrigin, getRegionClassName, getToastClassName, isInsideRegion } from './utils';
import './Toast.css';

/** Props of {@link Toast}. */
interface ToastProps {
  /**
   * Whether the toast shows in an open sheet, which the rest of the page cannot cover: the toast of
   * the page then hides, and this one shows above the sheet (`Sheet` guideline). @default false
   */
  inSheet?: boolean;
}

/**
 * Renders the toast of the page where the Toast guideline places it for each window (Toast.css),
 * in a polite live region that screen readers announce: its icon, `check` in `neon-lime` or
 * `circle-alert` in `neon-red` for a failure, or none for a neutral word, its text, on one line
 * unless it is wider than the window, and its action, if any: « Annuler » after a removal, which
 * puts back what was removed and gives the focus back to where it came from, or « Recharger » when
 * the history does not load. A toast that is not in the language of the page declares its own.
 * Must be rendered inside a react-redux `<Provider>`.
 */
export function Toast({ inSheet = false }: ToastProps) {
  const toast = useAppSelector(selectShownToast);
  const dispatch = useAppDispatch();

  const focusOriginRef = useRef<HTMLElement | null>(null);

  const isFailure = toast?.tone === 'error';
  const hasIcon = toast?.tone !== 'neutral';
  const iconSymbol = isFailure ? ALERT_ICON_SYMBOL : CHECK_ICON_SYMBOL;

  const rememberFocusOrigin = (event: FocusEvent<HTMLDivElement>) => {
    const { relatedTarget, currentTarget } = event;

    if (!isInsideRegion({ target: relatedTarget, region: currentTarget })) {
      focusOriginRef.current = getFocusOrigin({ previous: relatedTarget, region: currentTarget });
    }
  };

  // A focus that leaves the toast forgets where it came from, as does a press that gives none, as
  // in Safari, where a click does not focus a button.
  const forgetFocusOrigin = (event: FocusEvent<HTMLDivElement>) => {
    const { relatedTarget, currentTarget } = event;

    if (!isInsideRegion({ target: relatedTarget, region: currentTarget })) {
      focusOriginRef.current = null;
    }
  };

  const runAction = () => {
    if (!toast?.action) {
      return;
    }

    dispatch(toast.action.dispatched);
    dispatch(hideToast(toast.id));

    const origin = focusOriginRef.current;
    focusOriginRef.current = null;

    if (origin?.isConnected) {
      origin.focus();
    }
  };

  return (
    <div
      className={getRegionClassName(inSheet)}
      aria-live="polite"
      aria-atomic="true"
      onFocus={rememberFocusOrigin}
      onBlur={forgetFocusOrigin}
    >
      {toast && (
        <div className={getToastClassName(isFailure)}>
          {hasIcon && <Icon symbol={iconSymbol} />}
          <span className="toast__message" lang={toast.lang}>
            {toast.message}
          </span>
          {toast.action && (
            <button
              type="button"
              className="e-chip toast__action"
              lang={toast.lang}
              onClick={runAction}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
