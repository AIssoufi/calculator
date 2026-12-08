import type { LiveConnection } from '../../client/types';
import { LIVE_LABEL, OFFLINE_LABEL, RECONNECTING_LABEL } from './constants';

/** Props of {@link ConnectionPill}. */
interface ConnectionPillProps {
  /** State of the connection of the session. @default 'online' */
  connection?: LiveConnection;
}

/**
 * Renders the pill of the state of the connection of a session, after the logo: « En direct » in
 * lime while it is up (Collab mockup), « Hors ligne » in red while it is down, then
 * « Reconnexion… » in cyan during an attempt (ConnectionLost mockup).
 */
export function ConnectionPill({ connection = 'online' }: ConnectionPillProps) {
  switch (connection) {
    case 'lost':
      return <span className="e-pill e-pill--offline">{OFFLINE_LABEL}</span>;
    case 'reconnecting':
      return <span className="e-pill e-pill--sync">{RECONNECTING_LABEL}</span>;
    case 'online':
    default:
      return <span className="e-pill e-pill--live">{LIVE_LABEL}</span>;
  }
}
