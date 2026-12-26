import { Avatar } from '../../../../../../components/Avatar';
import { HISTORY_LIST_TEXTS } from '../../../../../history/HistoryContent/HistoryList/texts';
import { chooseTexts } from '../../../../../language/language';
import { SESSION_HISTORY_LABEL } from '../../../SessionHistoryPanel/constants';
import type { DemoHistoryEntry } from '../../types';
import '../../../../../history/HistoryPanel/HistoryPanel.css';
import '../../../../../history/HistoryContent/HistoryList/HistoryRow/HistoryRow.css';
import './DemoHistory.css';

/** Props of {@link DemoHistory}. */
interface DemoHistoryProps {
  /** The calculations made so far, the newest first. Empty by default, which a text says. */
  entries?: readonly DemoHistoryEntry[];
  /**
   * Whether it is the panel beside the calculator of a wide window, rather than the block that
   * takes the place of the keys of a phone. @default false
   */
  isPanel?: boolean;
  /** Whether its rows are outlined in cyan, as the last moment is about them. @default false */
  isHighlighted?: boolean;
}

/** An empty list, always the same, so that the default of a prop never changes. */
const NO_ENTRIES: readonly DemoHistoryEntry[] = [];

/**
 * Renders « Historique de la session » in the picture of the demonstration: who made each
 * calculation, its expression, its time and its result, drawn as the rows of a real session. The
 * rows have no action, since nothing of the picture answers a press.
 */
export function DemoHistory({
  entries = NO_ENTRIES,
  isPanel = false,
  isHighlighted = false
}: DemoHistoryProps) {
  const layoutClass = isPanel ? 'history-panel' : 'demo-history--inline';
  const highlightClass = isHighlighted ? ' is-highlighted' : '';

  return (
    <div className={`demo-history ${layoutClass}${highlightClass}`}>
      <p className="demo-history__title">{SESSION_HISTORY_LABEL}</p>
      {entries.length === 0 ? (
        <p className="demo-history__empty">{chooseTexts(HISTORY_LIST_TEXTS).empty}</p>
      ) : (
        <ul className="demo-history__list">
          {entries.map(({ author, expression, result, time }) => (
            <li key={expression} className="e-hist-item">
              <span className="e-hist-item__expr demo-history__expr">
                <Avatar name={author.name} color={author.color} size="sm" />
                {expression}
              </span>
              <span className="e-hist-item__time">{time}</span>
              <span className="e-hist-item__result">= {result}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
