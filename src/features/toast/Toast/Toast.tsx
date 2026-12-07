import { type FocusEvent, useRef } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { ALERT_ICON_PATH, CHECK_ICON_PATH, UNDO_LABEL } from '../constants';
import { hideToast, selectShownToast } from '../toastSlice';
import { getFocusOrigin, getRegionClassName, getToastClassName, restoreFocus } from './utils';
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
 * Renders the toast of the page at the bottom of the screen, in a polite live region that screen
 * readers announce: its icon, `check` in `neon-lime` or `alert` in `neon-red` for a failure, its
 * text and, for a removal, « Annuler », which puts back what was removed and gives the focus back
 * to where it came from. Must be rendered inside a react-redux `<Provider>`.
 */
export function Toast({ inSheet = false }: ToastProps) {
  const toast = useAppSelector(selectShownToast);
  const dispatch = useAppDispatch();

  const focusOriginRef = useRef<HTMLElement | null>(null);

  const isFailure = toast?.tone === 'error';
  const iconPath = isFailure ? ALERT_ICON_PATH : CHECK_ICON_PATH;

  const rememberFocusOrigin = (event: FocusEvent<HTMLDivElement>) => {
    const { relatedTarget, currentTarget } = event;
    const isMoveInside = relatedTarget instanceof Node && currentTarget.contains(relatedTarget);

    if (!isMoveInside) {
      focusOriginRef.current = getFocusOrigin({ previous: relatedTarget, region: currentTarget });
    }
  };

  const undo = () => {
    if (!toast?.undo) {
      return;
    }

    dispatch(toast.undo);
    dispatch(hideToast(toast.id));
    restoreFocus(focusOriginRef.current);
  };

  return (
    <div
      className={getRegionClassName(inSheet)}
      aria-live="polite"
      aria-atomic="true"
      onFocus={rememberFocusOrigin}
    >
      {toast && (
        <div className={getToastClassName(isFailure)}>
          <Icon path={iconPath} />
          {toast.message}
          {toast.undo && (
            <button type="button" className="e-chip toast__undo" onClick={undo}>
              {UNDO_LABEL}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
