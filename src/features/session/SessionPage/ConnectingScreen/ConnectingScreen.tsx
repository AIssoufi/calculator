import { type MouseEvent, useRef } from 'react';

import { SOLO_PATH } from '../../client/constants';
import { readDocumentProperty } from '../utils';
import {
  CANCEL_LABEL,
  ICON_VIEW_BOX,
  SIGNAL_HIGH_ICON_PATH,
  SIGNAL_LOW_ICON_PATH,
  SLOW_TEXT,
  SOLO_WHILE_WAITING_LABEL
} from './constants';
import { useConnectingPulse } from './hooks/useConnectingPulse';
import { getConnectingTitle } from './utils';
import './ConnectingScreen.css';

/** Props of {@link ConnectingScreen}. */
interface ConnectingScreenProps {
  /** First name of the host, once known. None by default. */
  hostName?: string | null;
  /** Whether the attempt takes longer than `dur-slow-network`. @default false */
  isSlow?: boolean;
  /** Gives the attempt up for the solo calculator. */
  onSolo?: () => void;
  /** Gives the attempt up, back to the page « Rejoindre » or to the solo calculator. */
  onCancel?: () => void;
}

/**
 * Renders the page Connecting of the mockup while the browser reaches a session: the spinner in
 * its glowing core, which rings of particles leave, and the title, in a status that assistive
 * technologies read when it changes. Once the attempt is slow, a banner says so above the button « Calculer seul
 * en attendant ». « Annuler » closes the page, as a link of the mockup.
 */
export function ConnectingScreen({
  hostName = null,
  isSlow = false,
  onSolo,
  onCancel
}: ConnectingScreenProps) {
  const coreRef = useRef<HTMLDivElement>(null);

  useConnectingPulse({ ref: coreRef, readProperty: readDocumentProperty });

  const handleSolo = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onSolo?.();
  };

  return (
    <div className="session-connecting">
      <div className="session-connecting__body">
        <div ref={coreRef} className="session-connecting__core">
          <span className="e-spinner session-connecting__spinner" aria-hidden="true" />
        </div>
        <div role="status">
          <h1 className="session-connecting__title">{getConnectingTitle(hostName)}</h1>
        </div>
        {isSlow && (
          <div className="session-connecting__slow">
            <div className="e-banner" role="status">
              <svg
                viewBox={ICON_VIEW_BOX}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d={SIGNAL_LOW_ICON_PATH} />
                <path className="session-connecting__faded" d={SIGNAL_HIGH_ICON_PATH} />
              </svg>
              <span>{SLOW_TEXT}</span>
            </div>
            <a className="e-btn" href={SOLO_PATH} onClick={handleSolo}>
              {SOLO_WHILE_WAITING_LABEL}
            </a>
          </div>
        )}
      </div>
      <button type="button" className="session-connecting__cancel" onClick={onCancel}>
        {CANCEL_LABEL}
      </button>
    </div>
  );
}
