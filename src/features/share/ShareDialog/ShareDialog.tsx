import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type SyntheticEvent
} from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { DISPLAY_EQUALS_SIGN } from '../../calculator/constants';
import { formatTerms } from '../../calculator/expression';
import { formatFrenchNumber } from '../../calculator/format';
import { copyText } from '../../clipboard/actions';
import { selectShownEntries } from '../../history/historySlice';
import { Toast } from '../../toast/Toast';
import { showToast } from '../../toast/toastSlice';
import { SHARE_ICON_PATH } from '../constants';
import { closeShareDialog, selectSharedEntryId } from '../shareSlice';
import { LINK_ICON_PATH } from '../utils/constants';
import { cleanSharedNote, createSharedLink } from '../utils/link';
import { readShareCardTokens } from '../utils/shareCard';
import { formatShareText, getImageFileName } from '../utils/shareText';
import {
  CLOSE_ICON_PATH,
  CLOSE_LABEL,
  DOWNLOAD_FAILED_TOAST,
  IMAGE_ICON_PATH,
  INCLUDE_NOTE_LABEL,
  LINK_FIELD_LABEL,
  SHARE_ACTIONS,
  SHARE_DIALOG_TITLE,
  SYSTEM_SHARE_TITLE,
  TEXT_ICON_PATH
} from './constants';
import { ShareCardPreview } from './ShareCardPreview';
import {
  canWriteText,
  createShareImage,
  downloadFile,
  getFocusReturnTarget,
  getPrivacyLineClassName,
  getPrivacyLines,
  isBackdropPoint,
  isShareFailure,
  loadShareCardFonts
} from './utils';
import './ShareDialog.css';

/**
 * Renders the Share dialog (Share mockup) of the calculation of the history it was opened on: the
 * card drawn on a canvas, « Inclure la note » when the calculation has a note, the link with
 * « Copier le lien », then « Copier en texte », « Télécharger l’image » and « Partager… », shown
 * only where the browser offers the share menu of the system. A modal dialog that keeps the focus,
 * first on « Fermer »: « Fermer », Escape or a press that starts and ends beside it close it, and
 * the focus goes back to the button that opened it, or to « Partager le calcul » of its row. It
 * closes too when its calculation leaves the history. Must be rendered inside a react-redux
 * `<Provider>`.
 */
export function ShareDialog() {
  const dispatch = useAppDispatch();
  const entryId = useAppSelector(selectSharedEntryId);
  const entry = useAppSelector(state => selectShownEntries(state).find(({ id }) => id === entryId));
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);
  const isBackdropPressRef = useRef(false);
  const [includesNote, setIncludesNote] = useState(true);
  const titleId = useId();
  const noteSwitchLabelId = useId();
  const hasEntry = entry !== undefined;

  useLayoutEffect(() => {
    openerRef.current ??= document.activeElement;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }

    return () => {
      getFocusReturnTarget({
        opener: openerRef.current,
        ownerDocument: document,
        entryId: entryId ?? ''
      })?.focus();
    };
  }, [entryId, hasEntry]);

  useEffect(() => {
    if (!hasEntry) {
      dispatch(closeShareDialog());
    }
  }, [dispatch, hasEntry]);

  if (!entry) {
    return null;
  }

  const entryNote = cleanSharedNote(entry.note);
  const note = includesNote ? entryNote : '';
  const link = createSharedLink({
    terms: entry.expression,
    result: entry.result,
    note,
    origin: window.location.origin
  });
  const text = formatShareText({ terms: entry.expression, result: entry.result, note });
  const content = {
    expression: `${formatTerms(entry.expression)} ${DISPLAY_EQUALS_SIGN}`,
    result: formatFrenchNumber(entry.result),
    note,
    host: window.location.host
  };
  const canCopy = canWriteText(navigator.clipboard);
  const canShare = typeof navigator.share === 'function';

  const close = () => {
    dispatch(closeShareDialog());
  };

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const isOnBackdrop = (event: MouseEvent<HTMLDialogElement>) =>
    isBackdropPoint({
      dialog: event.currentTarget,
      target: event.target,
      clientX: event.clientX,
      clientY: event.clientY
    });

  // A press that starts in the dialog, such as a selection of the link, and ends beside it, closes
  // nothing: only a press that starts and ends on the backdrop does.
  const startPress = (event: MouseEvent<HTMLDialogElement>) => {
    isBackdropPressRef.current = isOnBackdrop(event);
  };

  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    const isBackdropPress = isBackdropPressRef.current && isOnBackdrop(event);

    isBackdropPressRef.current = false;

    if (isBackdropPress) {
      close();
    }
  };

  const copyLink = () => {
    dispatch(copyText({ text: link, message: SHARE_ACTIONS.copyLink.toast }));
  };

  const copyAsText = () => {
    dispatch(copyText({ text, message: SHARE_ACTIONS.copyText.toast }));
  };

  const download = async () => {
    const tokens = readShareCardTokens(getComputedStyle(document.documentElement));

    try {
      await loadShareCardFonts({ fontSet: document.fonts, tokens });
      const url = createShareImage({ ownerDocument: document, content, tokens });

      if (!url) {
        throw new Error('The browser drew no image.');
      }

      downloadFile({ ownerDocument: document, url, fileName: getImageFileName(entry.result) });
      dispatch(showToast({ message: SHARE_ACTIONS.download.toast }));
    } catch {
      dispatch(showToast({ message: DOWNLOAD_FAILED_TOAST, tone: 'error' }));
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: SYSTEM_SHARE_TITLE, text, ...(link ? { url: link } : {}) });
    } catch (error) {
      if (isShareFailure(error)) {
        dispatch(showToast({ message: SHARE_ACTIONS.share.failedToast, tone: 'error' }));
      }
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="e-modal e-share"
      aria-labelledby={titleId}
      onCancel={cancel}
      onPointerDown={startPress}
      onClick={closeOnBackdrop}
    >
      <div className="e-share__header">
        <h2 id={titleId} className="e-share__title">
          {SHARE_DIALOG_TITLE}
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="e-iconbtn e-iconbtn--ghost"
          aria-label={CLOSE_LABEL}
          onClick={close}
        >
          <Icon path={CLOSE_ICON_PATH} />
        </button>
      </div>
      <ShareCardPreview content={content} label={text} />
      {entryNote && (
        <label id={noteSwitchLabelId} className="e-share__option">
          {INCLUDE_NOTE_LABEL}
          <button
            type="button"
            role="switch"
            className="e-switch"
            aria-checked={includesNote}
            aria-labelledby={noteSwitchLabelId}
            onClick={() => setIncludesNote(isIncluded => !isIncluded)}
          />
        </label>
      )}
      {link && (
        <div className="e-share__link">
          <label className="e-share__link-field">
            <span className="visually-hidden">{LINK_FIELD_LABEL}</span>
            <input className="e-input" readOnly value={link} />
          </label>
          {canCopy && (
            <button type="button" className="e-chip" onClick={copyLink}>
              <Icon path={LINK_ICON_PATH} />
              {SHARE_ACTIONS.copyLink.label}
            </button>
          )}
        </div>
      )}
      <div className="e-share__actions">
        {canCopy && (
          <button type="button" className="e-chip" onClick={copyAsText}>
            <Icon path={TEXT_ICON_PATH} />
            {SHARE_ACTIONS.copyText.label}
          </button>
        )}
        <button type="button" className="e-chip" onClick={() => void download()}>
          <Icon path={IMAGE_ICON_PATH} />
          {SHARE_ACTIONS.download.label}
        </button>
        {canShare && (
          <button
            type="button"
            className="e-chip e-chip--primary e-share__system"
            onClick={() => void share()}
          >
            <Icon path={SHARE_ICON_PATH} />
            {SHARE_ACTIONS.share.label}
          </button>
        )}
      </div>
      {link && (
        <p className="e-share__privacy">
          {getPrivacyLines({ hasNote: entryNote !== '', includesNote }).map(({ text, isShown }) => (
            <span
              key={text}
              className={getPrivacyLineClassName(isShown)}
              aria-hidden={isShown ? undefined : true}
            >
              {text}
            </span>
          ))}
        </p>
      )}
      <Toast inSheet />
    </dialog>
  );
}
