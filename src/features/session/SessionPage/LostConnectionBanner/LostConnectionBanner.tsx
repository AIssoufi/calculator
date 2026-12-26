import { Icon } from '../../../../components/Icon';
import type { LiveConnection } from '../../client/types';
import {
  LOST_TEXT,
  LOST_TITLE,
  RECONNECTING_TEXT,
  REFRESH_ICON_PATH,
  RETRY_LABEL,
  WIFI_OFF_ICON_PATH
} from './constants';
import { useSecondsLeft } from './hooks/useSecondsLeft';
import './LostConnectionBanner.css';

/** Props of {@link LostConnectionBanner}. */
interface LostConnectionBannerProps {
  /** State of the connection of the session. @default 'online' */
  connection?: LiveConnection;
  /** When the next attempt starts, in milliseconds since 1970, while the connection is lost. */
  retryAt?: number | null;
  /** Tries to reach the session at once. */
  onRetry?: () => void;
}

/** Props of {@link RetryCountdown}. */
interface RetryCountdownProps {
  /** When the next attempt starts, in milliseconds since 1970. */
  retryAt: number;
}

/**
 * Renders « Nouvelle tentative dans 5 s. », counted down each second. Assistive technologies skip
 * it, so that the alert of the banner is not read again every second.
 */
function RetryCountdown({ retryAt }: RetryCountdownProps) {
  const secondsLeft = useSecondsLeft({ until: retryAt });

  return (
    <span className="session-banner__countdown" aria-hidden="true">
      Nouvelle tentative dans {secondsLeft} s.
    </span>
  );
}

/**
 * Renders the banner of the ConnectionLost mockup under the header of a session whose connection
 * dropped, over the page so that the keys never move: « Connexion perdue », that the calculator
 * goes on here, the countdown to the next attempt and « Réessayer »; then « Reconnexion… » with a
 * spinner during the attempt. Its alert is read once, when the connection drops, and not at each
 * attempt. Narrower than the calculator, the banner is one row: « Connexion perdue. » and
 * « Réessayer », the rest of the alert kept for the screen readers and the countdown not shown
 * (deviation CALC-450). Nothing while the connection is up.
 */
export function LostConnectionBanner({
  connection = 'online',
  retryAt = null,
  onRetry
}: LostConnectionBannerProps) {
  if (connection === 'online') {
    return null;
  }

  const isLost = connection === 'lost';

  return (
    <div className="session-banner">
      <div className={isLost ? 'e-banner e-banner--lost' : 'e-banner'}>
        {isLost ? (
          <Icon path={WIFI_OFF_ICON_PATH} />
        ) : (
          <span className="e-spinner" aria-hidden="true" />
        )}
        <span className="session-banner__text">
          <span role="alert" className={isLost ? undefined : 'visually-hidden'}>
            <strong>{LOST_TITLE}</strong>{' '}
            <span className="session-banner__detail">{LOST_TEXT}</span>
          </span>
          {isLost && retryAt !== null && (
            <>
              {' '}
              <RetryCountdown retryAt={retryAt} />
            </>
          )}
          {!isLost && <span>{RECONNECTING_TEXT}</span>}
        </span>
        {isLost && (
          <button type="button" className="e-chip e-banner__action" onClick={onRetry}>
            <Icon path={REFRESH_ICON_PATH} />
            {RETRY_LABEL}
          </button>
        )}
      </div>
    </div>
  );
}
