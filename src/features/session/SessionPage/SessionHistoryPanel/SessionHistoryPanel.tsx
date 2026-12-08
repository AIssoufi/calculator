import { useMemo } from 'react';

import { useAppSelector } from '../../../../app/hooks';
import { HistoryList } from '../../../history/HistoryContent/HistoryList';
import { selectShownEntries } from '../../../history/historySlice';
import type { LiveConnection } from '../../client/types';
import type { GuestRole, Participant } from '../../types';
import { findHostName } from '../../utils';
import { SESSION_HISTORY_LABEL, SYNC_PILLS } from './constants';
import { listSessionEntries, toSessionHistoryNote } from './utils';
// The panel takes the frame and the parts of the history panel, whose code loads on demand.
import '../../../history/HistoryPanel/HistoryPanel.css';
import '../../../history/HistoryContent/HistoryContent.css';
import './SessionHistoryPanel.css';

/** Props of {@link SessionHistoryPanel}. */
interface SessionHistoryPanelProps {
  /**
   * When this tab entered the session, in milliseconds since the epoch: the panel lists the
   * calculations made since. @default 0, every calculation of a session that the history keeps
   */
  joinedAt?: number;
  /** State of the connection, which the pill tells. @default 'online' */
  connection?: LiveConnection;
  /** Participants, this browser included, to tell the host. @default [] */
  participants?: readonly Participant[];
  /** Identifier of the participant that this browser is. @default '' */
  you?: string;
  /** What the guests may do, which the reminder says. @default 'calculate' */
  guestRole?: GuestRole;
}

/**
 * Renders « Historique de la session » in place of the history panel of the desktop, in a shared
 * session (Collab mockup): its heading and the pill of its sync, the calculations of the session
 * made since this tab entered it, newest first in one list, each row with the initial of who
 * pressed `=` and the actions of the history, then the reminder of the initials and of the role of
 * the guests. The calculations stay in the history of this browser. Must be rendered inside a
 * react-redux `<Provider>`, in the grid of the page.
 */
export function SessionHistoryPanel({
  joinedAt = 0,
  connection = 'online',
  participants = [],
  you = '',
  guestRole = 'calculate'
}: SessionHistoryPanelProps) {
  const entries = useAppSelector(selectShownEntries);
  const sessionEntries = useMemo(
    () => listSessionEntries({ entries, since: joinedAt }),
    [entries, joinedAt]
  );
  const pill = SYNC_PILLS[connection] ?? SYNC_PILLS.online;
  const isHost = participants.some(participant => participant.id === you && participant.isHost);
  const note = toSessionHistoryNote({ isHost, guestRole, hostName: findHostName(participants) });

  return (
    <aside className="history-panel session-history" aria-label={SESSION_HISTORY_LABEL}>
      <div className="history">
        <div className="history__header">
          {/* The heading takes the focus once the last row is deleted, as there is no search. */}
          <h2 className="history__title" tabIndex={-1}>
            {SESSION_HISTORY_LABEL}
          </h2>
          <span className={`e-pill ${pill.className}`}>{pill.label}</span>
        </div>
        <HistoryList entries={sessionEntries} isGroupedByDay={false} />
        <p className="history__footer">{note}</p>
      </div>
    </aside>
  );
}
