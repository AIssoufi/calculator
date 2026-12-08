import { type FormEvent, useId, useState } from 'react';

import { MAX_NAME_LENGTH } from '../../constants';
import { normalizeName } from '../../protocol';
import type { Participant } from '../../types';
import { findHostName } from '../../utils';
import { Avatar } from '../../../../components/Avatar';
import { useFocusOnMount } from '../hooks/useFocusOnMount';
import { JOIN_FOOTNOTE, JOIN_LABEL, NAME_HELP, NAME_LABEL, NAME_PLACEHOLDER } from './constants';
import { describeParticipants, getInvitationTitle } from './utils';
import './JoinScreen.css';

/** Props of {@link JoinScreen}. */
interface JoinScreenProps {
  /** The participants already in the session, the host first. None by default. */
  participants?: readonly Participant[];
  /** Enters the session with the first name typed, once it is valid. */
  onJoin?: (name: string) => void;
}

/**
 * Renders the page « Rejoindre » of the Join mockup: the avatars of the participants already in
 * the session, the invitation of the host, who is there, the field of the first name and the
 * button that enters the session. The button stays disabled, and says so to assistive
 * technologies, while the first name is empty once cleaned. The heading takes the focus. The
 * button « Me connecter d'abord » of the mockup comes with the accounts.
 */
export function JoinScreen({ participants = [], onJoin }: JoinScreenProps) {
  const [name, setName] = useState('');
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
          onChange={event => setName(event.target.value)}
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
      <button type="submit" className="e-btn e-btn--primary" aria-disabled={!isNameValid}>
        {JOIN_LABEL}
      </button>
      <p className="session-join__footnote">{JOIN_FOOTNOTE}</p>
    </form>
  );
}
