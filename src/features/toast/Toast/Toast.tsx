import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { ALERT_ICON_PATH, CHECK_ICON_PATH, UNDO_LABEL } from '../constants';
import { hideToast, selectShownToast } from '../toastSlice';
import './Toast.css';

/** Props of {@link Toast}. */
interface ToastProps {
  /**
   * Whether the toast shows in an open sheet, which the rest of the page cannot cover: the toast of
   * the page then hides, and this one shows above the sheet (fiche Sheet). @default false
   */
  inSheet?: boolean;
}

/**
 * Renders the toast of the page at the bottom of the screen, in a polite live region that screen
 * readers announce: its icon, `check` in `neon-lime` or `alert` in `neon-red` for a failure, its
 * text and, for a removal, « Annuler », which puts back what was removed. Must be rendered inside a
 * react-redux `<Provider>`.
 */
export function Toast({ inSheet = false }: ToastProps) {
  const toast = useAppSelector(selectShownToast);
  const dispatch = useAppDispatch();

  const isFailure = toast?.tone === 'error';

  const undo = () => {
    if (!toast?.undo) {
      return;
    }

    dispatch(toast.undo);
    dispatch(hideToast(toast.id));
  };

  return (
    <div
      className={inSheet ? 'toast-region' : 'toast-region toast-region--page'}
      aria-live="polite"
      aria-atomic="true"
    >
      {toast && (
        <div className={isFailure ? 'e-toast e-toast--error' : 'e-toast'}>
          <Icon path={isFailure ? ALERT_ICON_PATH : CHECK_ICON_PATH} />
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
