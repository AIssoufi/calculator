import { useEffect, useMemo, useRef, useState } from 'react';

import { useAppSelector } from '../../../../app/hooks';
import { chooseTexts } from '../../../language/language';
import { ENTRY_ROW_SELECTOR, HISTORY_LIST_CLASS } from '../../constants';
import { HISTORY_GROUP_TEXTS } from '../../lazyTexts';
import type { HistoryEntry } from '../../types';
import { groupEntries } from '../../utils/days';
import { selectEditingNoteId } from '../../viewSlice';
import { useCurrentTime } from './hooks/useCurrentTime';
import { useHeldRow } from './hooks/useHeldRow';
import { NO_ENTRIES, NO_PENDING_IDS, PIN_BUTTON_SELECTOR } from './constants';
import { HistoryRow } from './HistoryRow';
import { HISTORY_LIST_TEXTS } from './texts';
import { canCopyText, listInOneGroup } from './utils';
import './HistoryList.css';

/** Props of {@link HistoryList}. */
interface HistoryListProps {
  /** Calculations to list, those the search finds, newest first. @default [] */
  entries?: readonly HistoryEntry[];
  /** Text searched, which the text of an empty search quotes. @default '' */
  query?: string;
  /** Whether the history holds a calculation, found by the search or not. @default false */
  hasHistory?: boolean;
  /**
   * Whether the calculations go in groups under headings, « Épinglés » then a group per day, rather
   * than in one list without a heading, as « Historique de la session » shows them. @default true
   */
  isGroupedByDay?: boolean;
  /**
   * Identifiers of the calculations whose last change the server has not received yet, whose rows
   * are dimmed. @default none
   */
  pendingIds?: ReadonlySet<string>;
}

/**
 * Renders the list of the history, which scrolls: « Épinglés » first, then a group per day, each
 * under its heading, or all in one list without a heading, or the text of an empty history or of a
 * search that finds nothing. A single row is selected at a time; a row pinned or unpinned moves to
 * its group, selected, and keeps the focus on « Épingler ». A press of the pointer keeps the row
 * open by a focus of the keyboard until it ends. Must be rendered inside a react-redux
 * `<Provider>`, in the history.
 */
export function HistoryList({
  entries = NO_ENTRIES,
  query = '',
  hasHistory = false,
  isGroupedByDay = true,
  pendingIds = NO_PENDING_IDS
}: HistoryListProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pinnedIdRef = useRef<string | null>(null);
  const now = useCurrentTime();
  const { heldId, holdFocusedRow } = useHeldRow();
  const editingNoteId = useAppSelector(selectEditingNoteId);
  // `null` at first, so that a list that opens on the field of a note selects its row too.
  const [lastEditingNoteId, setLastEditingNoteId] = useState<string | null>(null);
  // The headings change with the language of the page, so the texts are part of what groups depend on.
  const groupTexts = chooseTexts(HISTORY_GROUP_TEXTS);
  const groups = useMemo(
    () =>
      isGroupedByDay ? groupEntries({ entries, now, texts: groupTexts }) : listInOneGroup(entries),
    [entries, now, isGroupedByDay, groupTexts]
  );
  const canCopy = canCopyText(globalThis.navigator?.clipboard);
  const { empty, formatNoMatch } = chooseTexts(HISTORY_LIST_TEXTS);

  // The row whose note the field opens on is selected, so that « Note » shows and takes the focus
  // back once the field closes.
  if (editingNoteId !== lastEditingNoteId) {
    setLastEditingNoteId(editingNoteId);

    if (editingNoteId !== null) {
      setSelectedId(editingNoteId);
    }
  }

  useEffect(() => {
    const pinnedId = pinnedIdRef.current;

    if (!pinnedId) {
      return;
    }

    pinnedIdRef.current = null;
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>(ENTRY_ROW_SELECTOR) ?? [])];
    const pinnedRow = rows.find(row => row.dataset.entryId === pinnedId);

    pinnedRow?.querySelector<HTMLElement>(PIN_BUTTON_SELECTOR)?.focus();
  });

  const select = (id: string) => {
    setSelectedId(currentId => (currentId === id ? null : id));
  };

  // The moved row is selected, so that its actions, « Épingler » included, show and take the focus.
  const keepPinFocus = (id: string) => {
    pinnedIdRef.current = id;
    setSelectedId(id);
  };

  return (
    <div ref={listRef} className={HISTORY_LIST_CLASS} onPointerDown={holdFocusedRow}>
      {groups.map(group => (
        <div key={group.id} className="history__group">
          {group.label && <h3 className="e-caption">{group.label}</h3>}
          <ul className="history__rows">
            {group.entries.map(entry => (
              <HistoryRow
                key={entry.id}
                entry={entry}
                isSelected={entry.id === selectedId}
                isHeld={entry.id === heldId}
                isEditing={entry.id === editingNoteId}
                canCopy={canCopy}
                isPending={pendingIds.has(entry.id)}
                onSelect={select}
                onPin={keepPinFocus}
              />
            ))}
          </ul>
        </div>
      ))}
      {groups.length === 0 && (
        <p className="history__empty">{hasHistory ? formatNoMatch(query) : empty}</p>
      )}
    </div>
  );
}
