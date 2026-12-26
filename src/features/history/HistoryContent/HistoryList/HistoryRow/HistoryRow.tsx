import { Fragment, useEffect, useRef, type MouseEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../../app/hooks';
import { Icon } from '../../../../../components/Icon';
import { formatTerms } from '../../../../calculator/expression';
import { formatCopiedNumber, formatDisplayNumber } from '../../../../calculator/format';
import { copyText } from '../../../../clipboard/actions';
import { CLIPBOARD_TEXTS } from '../../../../clipboard/texts';
import { chooseTexts, getTexts } from '../../../../language/language';
import { reuseHistoryEntry } from '../../../actions';
import { NOTE_ICON_SYMBOL } from '../../../constants';
import {
  deleteHistoryEntry,
  pinHistoryEntry,
  saveHistoryNote,
  selectSessionAuthorNames
} from '../../../historySlice';
import type { HistoryEntry } from '../../../types';
import { formatTime } from '../../../utils/days';
import { closeNoteEditor, editHistoryNote } from '../../../viewSlice';
import { SHARE_ICON_SYMBOL, SHARE_OPENER_CLASS } from '../../../../share/constants';
import { openShareDialog } from '../../../../share/shareSlice';
import { ROW_SUMMARY_CLASS } from '../constants';
import { getFocusAfterRemoval } from '../utils';
import {
  COPY_ICON_PATH,
  PIN_ICON_PATH,
  RESULT_PREFIX,
  REUSE_ICON_PATH,
  TRASH_ICON_PATH
} from './constants';
import { NoteEditor } from './NoteEditor';
import { RowAuthor } from './RowAuthor';
import { HISTORY_ROW_TEXTS } from './texts';
import {
  getExpressionClassName,
  getPinButtonClassName,
  getResultGroups,
  getRowClassName,
  getSessionAuthorName
} from './utils';
import './HistoryRow.css';

/** Props of {@link HistoryRow}. */
interface HistoryRowProps {
  /** Calculation of the row; without one, the row renders nothing. */
  entry?: HistoryEntry;
  /** Whether the row is selected, which shows its actions. @default false */
  isSelected?: boolean;
  /**
   * Whether a press of the pointer elsewhere in the list keeps the actions shown.
   * @default false
   */
  isHeld?: boolean;
  /**
   * Whether the note of the row is typed in its field, which hides its note and actions.
   * @default false
   */
  isEditing?: boolean;
  /** Whether the browser can copy a text, which shows « Copier ». @default false */
  canCopy?: boolean;
  /**
   * Whether the server has not received the last change of the row yet, which dims it.
   * @default false
   */
  isPending?: boolean;
  /** Called with the identifier of the row when it is pressed, to select it or not. */
  onSelect?: (id: string) => void;
  /** Called with the identifier of the row once it is pinned or unpinned, to keep its focus. */
  onPin?: (id: string) => void;
}

/**
 * Renders a row of the history (`HistoryItem` guideline, mockup `HistRow`): the expression, the
 * time and the result, in a button that selects the row, then its note, then its actions, which
 * show while the row is selected and on a focus of the keyboard, not on hover: « Réutiliser »,
 * « Copier », « Note », « Partager », which opens the Share dialog, « Épingler » and, apart on the
 * right, « Supprimer ». « Note » opens the field of the note in place of the note and the actions,
 * then takes the focus back once the field closes. Must be rendered inside a react-redux
 * `<Provider>`, in a list.
 */
export function HistoryRow({
  entry,
  isSelected = false,
  isHeld = false,
  isEditing = false,
  canCopy = false,
  isPending = false,
  onSelect,
  onPin
}: HistoryRowProps) {
  const dispatch = useAppDispatch();
  const sessionAuthorNames = useAppSelector(selectSessionAuthorNames);
  const noteButtonRef = useRef<HTMLButtonElement>(null);
  const shouldFocusNoteRef = useRef(false);

  // Once the field closes, « Note » takes the focus back, the row being selected (`HistRow`).
  useEffect(() => {
    if (!isEditing && shouldFocusNoteRef.current) {
      shouldFocusNoteRef.current = false;
      noteButtonRef.current?.focus();
    }
  }, [isEditing]);

  if (!entry) {
    return null;
  }

  const actionTexts = chooseTexts(HISTORY_ROW_TEXTS);
  const resultGroups = getResultGroups(formatDisplayNumber(entry.result));
  const isOpen = isSelected && !isEditing;
  const pinLabels = entry.pinned ? actionTexts.unpin : actionTexts.pin;

  const reuse = () => {
    const { id, resultFullValue, isResultRounded } = entry;

    dispatch(reuseHistoryEntry({ id, result: entry.result, resultFullValue, isResultRounded }));
  };

  // The row shows the result with its thousands apart, and copies it as a spreadsheet reads it back.
  const copy = () => {
    const message = getTexts(CLIPBOARD_TEXTS).copiedToast;

    dispatch(copyText({ text: formatCopiedNumber(entry.result), message }));
  };

  const editNote = () => {
    dispatch(editHistoryNote(entry.id));
  };

  const saveNote = (note: string) => {
    shouldFocusNoteRef.current = true;
    dispatch(saveHistoryNote({ id: entry.id, note }));
  };

  const cancelNote = () => {
    shouldFocusNoteRef.current = true;
    dispatch(closeNoteEditor());
  };

  const share = () => {
    dispatch(openShareDialog(entry.id));
  };

  const togglePin = () => {
    dispatch(pinHistoryEntry({ id: entry.id, pinned: !entry.pinned }));
    onPin?.(entry.id);
  };

  const remove = (event: MouseEvent<HTMLButtonElement>) => {
    const nextFocus = getFocusAfterRemoval(event.currentTarget);

    dispatch(deleteHistoryEntry(entry.id));
    nextFocus?.focus();
  };

  return (
    <li
      className={getRowClassName({ isSelected: isOpen, isHeld, isPending })}
      data-entry-id={entry.id}
    >
      <button
        type="button"
        className={ROW_SUMMARY_CLASS}
        aria-expanded={isOpen}
        onClick={() => onSelect?.(entry.id)}
      >
        <span className={getExpressionClassName(entry.author)}>
          <RowAuthor
            author={entry.author}
            name={getSessionAuthorName({ names: sessionAuthorNames, id: entry.id })}
          />
          {formatTerms(entry.expression)}
        </span>
        <span className="e-hist-item__time">{formatTime(entry.createdAt)}</span>
        <span className="e-hist-item__result">
          {RESULT_PREFIX}
          {resultGroups.map((group, index) => (
            // Two groups may be the same, and their order never changes: the index names them best.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <Fragment key={index}>
              {index > 0 && <wbr aria-hidden="true" />}
              {group}
            </Fragment>
          ))}
        </span>
      </button>
      {entry.note && !isEditing && (
        <div className="e-hist-item__note">
          <Icon symbol={NOTE_ICON_SYMBOL} />
          {entry.note}
        </div>
      )}
      {isEditing && <NoteEditor note={entry.note} onSave={saveNote} onCancel={cancelNote} />}
      {!isEditing && (
        <div className="e-hist-item__actions">
          <button
            type="button"
            className="e-iconbtn e-iconbtn--ghost"
            aria-label={actionTexts.reuse.name}
            title={actionTexts.reuse.title}
            onClick={reuse}
          >
            <Icon path={REUSE_ICON_PATH} />
          </button>
          {canCopy && (
            <button
              type="button"
              className="e-iconbtn e-iconbtn--ghost"
              aria-label={actionTexts.copy.name}
              title={actionTexts.copy.title}
              onClick={copy}
            >
              <Icon path={COPY_ICON_PATH} />
            </button>
          )}
          <button
            ref={noteButtonRef}
            type="button"
            className="e-iconbtn e-iconbtn--ghost"
            aria-label={actionTexts.note.name}
            title={actionTexts.note.title}
            onClick={editNote}
          >
            <Icon symbol={NOTE_ICON_SYMBOL} />
          </button>
          <button
            type="button"
            className={`e-iconbtn e-iconbtn--ghost ${SHARE_OPENER_CLASS}`}
            aria-label={actionTexts.share.name}
            title={actionTexts.share.title}
            onClick={share}
          >
            <Icon symbol={SHARE_ICON_SYMBOL} />
          </button>
          <button
            type="button"
            className={getPinButtonClassName(entry.pinned)}
            aria-label={pinLabels.name}
            title={pinLabels.title}
            onClick={togglePin}
          >
            <Icon path={PIN_ICON_PATH} />
          </button>
          <button
            type="button"
            className="e-iconbtn e-iconbtn--ghost history-row__delete"
            aria-label={actionTexts.delete.name}
            title={actionTexts.delete.title}
            onClick={remove}
          >
            <Icon path={TRASH_ICON_PATH} />
          </button>
        </div>
      )}
    </li>
  );
}
