import type { LiveConnection } from '../../client/types';
import { OFFLINE_LABEL, RECONNECTING_LABEL } from './constants';

/** Props of {@link ConnectionPill}. */
interface ConnectionPillProps {
  /** State of the connection of the session. @default 'online' */
  connection?: LiveConnection;
}

/**
 * Renders the pill of the ConnectionLost mockup after the logo while the connection of a session
 * is down: « Hors ligne » in red, then « Reconnexion… » in cyan during an attempt. Nothing while
 * the connection is up: the pill « En direct » comes with the presence of the participants.
 */
export function ConnectionPill({ connection = 'online' }: ConnectionPillProps) {
  if (connection === 'online') {
    return null;
  }

  return connection === 'lost' ? (
    <span className="e-pill e-pill--offline">{OFFLINE_LABEL}</span>
  ) : (
    <span className="e-pill e-pill--sync">{RECONNECTING_LABEL}</span>
  );
}
