import { type FormEvent, useId, useState } from 'react';

import { MAX_NAME_LENGTH } from '../../constants';
import { normalizeName } from '../../protocol';
import type { Participant } from '../../types';
import { findHostName } from '../../utils';
import { SIGN_IN_ICON_SYMBOL } from '../../../account/constants';
import { Avatar } from '../../../../components/Avatar';
import { Icon } from '../../../../components/Icon';
import { useFocusOnMount } from '../hooks/useFocusOnMount';
import {
  JOIN_FOOTNOTE,
  JOIN_LABEL,
  NAME_HELP,
  NAME_LABEL,
  NAME_PLACEHOLDER,
  SIGN_IN_FIRST_LABEL
} from './constants';
import { describeParticipants, getInvitationTitle, proposeAccountName } from './utils';
import './JoinScreen.css';

/** Props of {@link JoinScreen}. */
interface JoinScreenProps {
  /** The participants already in the session, the host first. None by default. */
  participants?: readonly Participant[];
  /**
   * The first name of the signed-in account, which the field proposes until the person types in
   * it, even when the account comes once the page shows. None by default, for a visitor.
   */
  accountName?: string;
  /**
   * Whether « Me connecter d'abord » shows under « Rejoindre la session », for a visitor: not once
   * signed in, nor while the app asks whether the person is. @default false
   */
  canSignIn?: boolean;
  /** Opens the sign-in dialog, from « Me connecter d'abord ». */
  onSignIn?: () => void;
  /** Enters the session with the first name typed, once it is valid. */
  onJoin?: (name: string) => void;
}

/**
 * Renders the page « Rejoindre » of the Join mockup: the avatars of the participants already in
 * the session, the invitation of the host, who is there, the field of the first name, the button
 * that enters the session and, for a visitor, « Me connecter d'abord », which opens the sign-in
 * dialog. The button that enters stays disabled, and says so to assistive technologies, while the
 * first name is empty once cleaned. Once signed in, the field proposes the first name of the
 * account, which the person may change. The heading takes the focus.
 */
export function JoinScreen({
  participants = [],
  accountName,
  canSignIn = false,
  onSignIn,
  onJoin
}: JoinScreenProps) {
  // `null` until the person types, so that the first name of an account that comes later fills
  // the field, while a field emptied by the person stays empty.
  const [typedName, setTypedName] = useState<string | null>(null);
  const name = typedName ?? proposeAccountName(accountName);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const inputId = useId();
  const helpId = useId();
  const isNameValid = normalizeName(name) !== null;
  const description = describeParticipants(participants);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isNameValid) {
      onJoin?.(name);
    }
  };

  return (
    <form className="session-join" onSubmit={handleSubmit} noValidate>
      <div className="session-join__invitation">
        {participants.length > 0 && (
          <div className="e-presence" aria-hidden="true">
            {participants.map(participant => (
              <Avatar
                key={participant.id}
                name={participant.name}
                color={participant.color}
                size="lg"
              />
            ))}
          </div>
        )}
        <h1 ref={headingRef} className="session-join__title" tabIndex={-1}>
          {getInvitationTitle(findHostName(participants))}
        </h1>
        {description && <p className="session-join__text">{description}</p>}
      </div>
      <div className="e-field">
        <label className="e-field__label" htmlFor={inputId}>
          {NAME_LABEL}
        </label>
        <input
          id={inputId}
          className="e-input session-join__input"
          name="name"
          value={name}
          onChange={event => setTypedName(event.target.value)}
          placeholder={NAME_PLACEHOLDER}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="given-name"
          enterKeyHint="go"
          aria-describedby={helpId}
        />
        <span id={helpId} className="e-field__help">
          {NAME_HELP}
        </span>
      </div>
      <div className="session-join__actions">
        <button type="submit" className="e-btn e-btn--primary" aria-disabled={!isNameValid}>
          {JOIN_LABEL}
        </button>
        {canSignIn && (
          <button type="button" className="e-btn" aria-haspopup="dialog" onClick={onSignIn}>
            <Icon symbol={SIGN_IN_ICON_SYMBOL} />
            {SIGN_IN_FIRST_LABEL}
          </button>
        )}
      </div>
      <p className="session-join__footnote">{JOIN_FOOTNOTE}</p>
    </form>
  );
}
