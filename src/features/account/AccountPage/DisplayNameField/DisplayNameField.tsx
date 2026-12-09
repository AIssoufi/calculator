import { useId, useState, type FormEvent } from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { displayNameSubmitted } from '../../actions';
import { ACCOUNT_PAGE_TEXTS, DISPLAY_NAME_MAX_LENGTH } from '../constants';
import { getDisplayNameChange } from '../utils';

/** Props of {@link DisplayNameField}. */
interface DisplayNameFieldProps {
  /** The first name the Worker keeps now. @default '' */
  displayName?: string;
}

/**
 * Renders « Prénom affiché dans les sessions » (Account mockup), the first name that the shared
 * sessions show to the others. The field sends a new first name to the Worker, cleaned, once it is
 * left or Enter is pressed, and shows the current one again when it is emptied. Must be rendered
 * inside a react-redux `<Provider>`.
 */
export function DisplayNameField({ displayName = '' }: DisplayNameFieldProps) {
  const dispatch = useAppDispatch();
  const [typed, setTyped] = useState(displayName);
  const [shownDisplayName, setShownDisplayName] = useState(displayName);
  const inputId = useId();

  // A first name kept by the Worker after this field was rendered takes the place of what it
  // shows, as React advises over an effect.
  if (displayName !== shownDisplayName) {
    setShownDisplayName(displayName);
    setTyped(displayName);
  }

  const save = () => {
    const change = getDisplayNameChange({ typed, current: displayName });

    if (change === null) {
      setTyped(displayName);

      return;
    }

    setTyped(change);
    dispatch(displayNameSubmitted(change));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save();
  };

  return (
    <form className="e-field" noValidate onSubmit={submit}>
      <label htmlFor={inputId}>{ACCOUNT_PAGE_TEXTS.displayNameLabel}</label>
      <input
        id={inputId}
        className="e-input account__input"
        type="text"
        autoComplete="given-name"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        value={typed}
        onChange={event => setTyped(event.target.value)}
        onBlur={save}
      />
    </form>
  );
}
