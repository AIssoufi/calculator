import { useEffect, useRef, useState } from 'react';

import { ASK_END_LABEL, CONFIRM_END_LABEL, KEEP_LABEL } from './constants';
import { getEndWarning } from './utils';
import './EndSession.css';

/** Props of {@link EndSession}. */
interface EndSessionProps {
  /** First names of the guests, whom the warning names. None by default. */
  guestNames?: readonly string[];
  /** Whether the buttons do nothing for now, as while the connection is lost. @default false */
  isDisabled?: boolean;
  /** Ends the session for everyone. */
  onEnd?: () => void;
}

/**
 * Renders the end of the session in Inviter, in the second step that a destructive action asks for
 * (design system README, « Navigation et actions sensibles »): « Terminer la session pour tout le
 * monde », then, in its place, the warning as an alert, with « Garder la session », which takes the
 * focus, and « Terminer ». « Garder la session » gives the focus back to the first button.
 */
export function EndSession({ guestNames = [], isDisabled = false, onEnd }: EndSessionProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const askRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const hasToggledRef = useRef(false);

  useEffect(() => {
    if (!hasToggledRef.current) {
      return;
    }

    const target = isConfirming ? keepRef.current : askRef.current;

    target?.focus();
  }, [isConfirming]);

  const ask = () => {
    if (!isDisabled) {
      hasToggledRef.current = true;
      setIsConfirming(true);
    }
  };

  const keep = () => {
    hasToggledRef.current = true;
    setIsConfirming(false);
  };

  const end = () => {
    if (!isDisabled) {
      onEnd?.();
    }
  };

  if (!isConfirming) {
    return (
      <button
        ref={askRef}
        type="button"
        className="e-btn e-btn--danger"
        aria-disabled={isDisabled || undefined}
        onClick={ask}
      >
        {ASK_END_LABEL}
      </button>
    );
  }

  return (
    <div className="end-session">
      <div className="e-banner e-banner--lost" role="alert">
        <span>{getEndWarning(guestNames)}</span>
      </div>
      <div className="end-session__choices">
        <button ref={keepRef} type="button" className="e-btn" onClick={keep}>
          {KEEP_LABEL}
        </button>
        <button
          type="button"
          className="e-btn e-btn--danger"
          aria-disabled={isDisabled || undefined}
          onClick={end}
        >
          {CONFIRM_END_LABEL}
        </button>
      </div>
    </div>
  );
}
