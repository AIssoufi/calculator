import { useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { AccountNote } from '../../account/AccountNote';
import { HISTORY_LABEL } from '../constants';
import { clearHistory, selectShownEntries } from '../historySlice';
import { filterEntries } from '../utils/search';
import { closeNoteEditor, selectEditingNoteId } from '../viewSlice';
import {
  CLEAR_ALL_LABEL,
  CLOSE_ICON_PATH,
  CLOSE_LABEL,
  LOCAL_HISTORY_TEXT,
  SEARCH_LABEL,
  SEARCH_PLACEHOLDER
} from './constants';
import { HistoryList } from './HistoryList';
import { isEntryHidden } from './utils';
import './HistoryContent.css';

/** Props of {@link HistoryContent}. */
export interface HistoryContentProps {
  /** Closes the sheet the history shows in, from the button « Fermer »; the panel has none. */
  onClose?: () => void;
}

/**
 * Renders the history, in the panel of the desktop or in the sheet (Main and MobileHistory
 * mockups): its heading with the count of calculations, « Tout effacer », the search, the list and
 * the reminder that the calculations stay on the device, with « Se connecter » for a visitor and
 * the avatar of a user signed in on a phone (M12). The page loads it on demand, the first
 * time the history shows. Must be rendered inside a react-redux `<Provider>`.
 */
export default function HistoryContent({ onClose }: HistoryContentProps) {
  const entries = useAppSelector(selectShownEntries);
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState('');
  const searchFieldRef = useRef<HTMLInputElement>(null);
  const foundEntries = filterEntries({ entries, query });
  const hasHistory = entries.length > 0;
  const editingNoteId = useAppSelector(selectEditingNoteId);
  const [lastEditingNoteId, setLastEditingNoteId] = useState(editingNoteId);

  // When the field of a note opens, from the chip « Ajouter une note », a search that hides its
  // row gives way to it (journal J92).
  if (editingNoteId !== lastEditingNoteId) {
    setLastEditingNoteId(editingNoteId);

    if (isEntryHidden({ foundEntries, id: editingNoteId })) {
      setQuery('');
    }
  }

  // What is typed in the search afterwards stays: a search that hides the row closes its field,
  // which would otherwise take the focus when the row shows again.
  const search = (nextQuery: string) => {
    setQuery(nextQuery);
    const nextFoundEntries = filterEntries({ entries, query: nextQuery });

    if (isEntryHidden({ foundEntries: nextFoundEntries, id: editingNoteId })) {
      dispatch(closeNoteEditor());
    }
  };

  // « Tout effacer » hides with the rows (J78): the focus moves to the search field.
  const clearAll = () => {
    dispatch(clearHistory());
    searchFieldRef.current?.focus();
  };

  return (
    <div className="history">
      <div className="history__header">
        <h2 className="history__title">
          {HISTORY_LABEL} <span className="history__count">{entries.length}</span>
        </h2>
        <div className="history__tools">
          {hasHistory && (
            <button type="button" className="e-chip" onClick={clearAll}>
              {CLEAR_ALL_LABEL}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="e-iconbtn history__close"
              aria-label={CLOSE_LABEL}
              title={CLOSE_LABEL}
              onClick={onClose}
            >
              <Icon path={CLOSE_ICON_PATH} />
            </button>
          )}
        </div>
      </div>
      <label className="history__search">
        <span className="visually-hidden">{SEARCH_LABEL}</span>
        <input
          ref={searchFieldRef}
          type="search"
          className="e-input"
          placeholder={SEARCH_PLACEHOLDER}
          value={query}
          onChange={event => search(event.target.value)}
        />
      </label>
      <HistoryList entries={foundEntries} query={query.trim()} hasHistory={hasHistory} />
      <AccountNote className="history__footer" text={LOCAL_HISTORY_TEXT} />
    </div>
  );
}
