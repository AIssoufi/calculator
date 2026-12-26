import { useAppSelector } from '../../../../app/hooks';
import { useRightsAnnouncement } from './hooks/useRightsAnnouncement';
import { selectAnnouncement } from './utils';

/** Props of {@link SessionAnnouncer}. */
interface SessionAnnouncerProps {
  /** Whether the connection of the session holds. @default true */
  isOnline?: boolean;
  /** Whether this browser may only watch the session at this moment. @default false */
  isReadOnly?: boolean;
}

/**
 * Renders the live region of a shared session, hidden from sight: it says what a guest may do, as
 * they join a session they may only watch and when that changes (#419), then each result and each
 * error of the calculator, whoever typed it, and not the numbers typed, which the screen of a
 * session keeps out of its own live region. An empty text between two results lets the same result
 * be said again. The region is not atomic: only the sentence that changes is said, so that neither
 * repeats nor erases the other. Must be rendered inside a react-redux `<Provider>`.
 */
export function SessionAnnouncer({ isOnline = true, isReadOnly = false }: SessionAnnouncerProps) {
  const result = useAppSelector(selectAnnouncement);
  const rights = useRightsAnnouncement({ isOnline, isReadOnly });
  const saysRights = rights.isReady && rights.announcement !== '';
  const saysResult = rights.isReady && result !== '';

  return (
    <div className="visually-hidden" role="status" aria-atomic="false">
      {saysRights && <p>{rights.announcement}</p>}
      {saysResult && <p>{result}</p>}
    </div>
  );
}
