import type { MouseEvent } from 'react';

import { useAppDispatch } from '../../../../../app/hooks';
import { Icon } from '../../../../../components/Icon';
import { formatTerms } from '../../../../calculator/expression';
import { formatFrenchNumber } from '../../../../calculator/format';
import { copyHistoryResult, reuseHistoryEntry } from '../../../actions';
import { deleteHistoryEntry, pinHistoryEntry } from '../../../historySlice';
import type { HistoryEntry } from '../../../types';
import { formatTime } from '../../../utils/days';
import { ROW_SUMMARY_CLASS } from '../constants';
import { getFocusAfterRemoval } from '../utils';
import {
  COPY_ICON_PATH,
  NOTE_ICON_PATH,
  PIN_ICON_PATH,
  RESULT_PREFIX,
  REUSE_ICON_PATH,
  ROW_ACTION_LABELS,
  TRASH_ICON_PATH
} from './constants';
import { getPinButtonClassName, getRowClassName } from './utils';
import './HistoryRow.css';

/** Props of {@link HistoryRow}. */
interface HistoryRowProps {
  /** Calculation of the row; without one, the row renders nothing. */
  entry?: HistoryEntry;
  /** Whether the row is selected, which shows its actions. @default false */
  isSelected?: boolean;
  /**
   * Whether a press of the pointer elsewhere in the list keeps the actions shown (J82).
   * @default false
   */
  isHeld?: boolean;
  /** Whether the browser can copy a text, which shows « Copier ». @default false */
  canCopy?: boolean;
  /** Called with the identifier of the row when it is pressed, to select it or not. */
  onSelect?: (id: string) => void;
  /** Called with the identifier of the row once it is pinned or unpinned, to keep its focus. */
  onPin?: (id: string) => void;
}

/**
 * Renders a row of the history (`HistoryItem` guideline, mockup `HistRow`): the expression, the
 * time and the result, in a button that selects the row, then its note, then its actions, which
 * show on hover, on focus and while the row is selected (M5): « Réutiliser », « Copier »,
 * « Épingler » and, apart on the right, « Supprimer ». Must be rendered inside a react-redux `<Provider>`, in a list.
 */
export function HistoryRow({
  entry,
  isSelected = false,
  isHeld = false,
  canCopy = false,
  onSelect,
  onPin
}: HistoryRowProps) {
  const dispatch = useAppDispatch();

  if (!entry) {
    return null;
  }

  const result = formatFrenchNumber(entry.result);
  const pinLabels = entry.pinned ? ROW_ACTION_LABELS.unpin : ROW_ACTION_LABELS.pin;

  const reuse = () => {
    dispatch(reuseHistoryEntry({ id: entry.id, result: entry.result }));
  };

  const copy = () => {
    dispatch(copyHistoryResult(result));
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
    <li className={getRowClassName({ isSelected, isHeld })} data-entry-id={entry.id}>
      <button
        type="button"
        className={ROW_SUMMARY_CLASS}
        aria-expanded={isSelected}
        onClick={() => onSelect?.(entry.id)}
      >
        <span className="e-hist-item__expr">{formatTerms(entry.expression)}</span>
        <span className="e-hist-item__time">{formatTime(entry.createdAt)}</span>
        <span className="e-hist-item__result">
          {RESULT_PREFIX}
          {result}
        </span>
      </button>
      {entry.note && (
        <div className="e-hist-item__note">
          <Icon path={NOTE_ICON_PATH} />
          {entry.note}
        </div>
      )}
      <div className="e-hist-item__actions">
        <button
          type="button"
          className="e-iconbtn e-iconbtn--ghost"
          aria-label={ROW_ACTION_LABELS.reuse.name}
          title={ROW_ACTION_LABELS.reuse.title}
          onClick={reuse}
        >
          <Icon path={REUSE_ICON_PATH} />
        </button>
        {canCopy && (
          <button
            type="button"
            className="e-iconbtn e-iconbtn--ghost"
            aria-label={ROW_ACTION_LABELS.copy.name}
            title={ROW_ACTION_LABELS.copy.title}
            onClick={copy}
          >
            <Icon path={COPY_ICON_PATH} />
          </button>
        )}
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
          aria-label={ROW_ACTION_LABELS.delete.name}
          title={ROW_ACTION_LABELS.delete.title}
          onClick={remove}
        >
          <Icon path={TRASH_ICON_PATH} />
        </button>
      </div>
    </li>
  );
}
