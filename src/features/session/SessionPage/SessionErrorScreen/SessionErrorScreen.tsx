import type { MouseEvent } from 'react';

import { Icon } from '../../../../components/Icon';
import { SOLO_PATH } from '../../client/constants';
import type { SessionClosedReason } from '../../types';
import { DemoLink } from '../DemoLink';
import { useFocusOnMount } from '../hooks/useFocusOnMount';
import { USERS_ICON_PATH } from './constants';
import type { ErrorAction } from './types';
import { getErrorContent } from './utils';
import './SessionErrorScreen.css';

/** Props of {@link SessionErrorScreen}. */
interface SessionErrorScreenProps {
  /** Why the browser is not, or no longer, in the session. @default 'unknown' */
  reason?: SessionClosedReason;
  /** First name of the host, which the page names when known. None by default. */
  hostName?: string | null;
  /** When the sessions run again, for the reason `unavailable`. None by default. */
  retryAt?: number | null;
  /** Opens the solo calculator. */
  onSolo?: () => void;
  /** Opens the solo calculator with its history. */
  onOpenHistory?: () => void;
  /** Tries to enter the session again. */
  onRetry?: () => void;
  /** Opens the demonstration, which the page offers for the reason `unavailable` only. */
  onOpenDemo?: () => void;
}

/** Props of {@link ErrorActionButton}. */
interface ErrorActionButtonProps {
  /** The button. */
  action: ErrorAction;
  /** Whether it is the amber one. @default false */
  isPrimary?: boolean;
  /** Called when it is pressed. */
  onPress?: () => void;
}

/**
 * Renders one button of the page: a link to the solo calculator, which opens it in place without
 * loading the page again, or a button for « Réessayer ».
 */
function ErrorActionButton({ action, isPrimary = false, onPress }: ErrorActionButtonProps) {
  const className = isPrimary ? 'e-btn e-btn--primary' : 'e-btn';

  if (action.kind === 'retry') {
    return (
      <button type="button" className={className} onClick={onPress}>
        {action.label}
      </button>
    );
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onPress?.();
  };

  return (
    <a className={className} href={SOLO_PATH} onClick={handleClick}>
      {action.label}
    </a>
  );
}

/**
 * Renders the page ErrorSession of the mockup for a session the browser cannot enter or left
 * against its will: the tile of the group, the title, which takes the focus, what happened in a
 * few calm words, and two buttons, to the solo calculator, its history, or a new attempt. While the
 * sessions are unavailable, « Voir une démonstration » under them shows what one looks like (#414).
 */
export function SessionErrorScreen({
  reason = 'unknown',
  hostName = null,
  retryAt = null,
  onSolo,
  onOpenHistory,
  onRetry,
  onOpenDemo
}: SessionErrorScreenProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const { title, text, primary, secondary } = getErrorContent({ reason, hostName, retryAt });
  const handlers = { solo: onSolo, history: onOpenHistory, retry: onRetry };

  return (
    <div className="session-error">
      <div className="session-error__icon">
        <Icon path={USERS_ICON_PATH} />
      </div>
      <h1 ref={headingRef} className="session-error__title" tabIndex={-1}>
        {title}
      </h1>
      <p className="session-error__text">{text}</p>
      <div className="session-error__actions">
        <ErrorActionButton action={primary} isPrimary onPress={handlers[primary.kind]} />
        <ErrorActionButton action={secondary} onPress={handlers[secondary.kind]} />
        {reason === 'unavailable' && <DemoLink onOpen={onOpenDemo} />}
      </div>
    </div>
  );
}
