import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { Icon } from '../../../../components/Icon';
import { ALERT_ICON_SYMBOL } from '../../../toast/constants';
import { selectIsDeletionPending } from '../../accountSlice';
import { accountDeletionRequested } from '../../actions';
import { ACCOUNT_PAGE_TEXTS, DELETE_ICON_PATH, DELETION_CONFIRMATION_WORD } from '../constants';
import { isDeletionConfirmed } from '../utils';

/**
 * Renders « Supprimer mon compte » (Account mockup): what a deletion erases, then the button. A
 * first press asks to type « SUPPRIMER », with a banner that says the action is final, and moves
 * the focus to the field; once the word is typed, the button becomes « Supprimer définitivement »,
 * which deletes the account, as Enter in the field does, and waits for the Worker. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function AccountDeletion() {
  const dispatch = useAppDispatch();
  const isPending = useAppSelector(selectIsDeletionPending);
  const [isConfirming, setIsConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const fieldId = useId();
  const isConfirmed = isConfirming && isDeletionConfirmed(typed);
  const isButtonDisabled = (isConfirming && !isConfirmed) || isPending;

  useEffect(() => {
    if (isConfirming) {
      fieldRef.current?.focus();
    }
  }, [isConfirming]);

  const requestDeletion = () => {
    if (!isConfirming) {
      setIsConfirming(true);

      return;
    }

    if (isButtonDisabled) {
      return;
    }

    dispatch(accountDeletionRequested());
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    requestDeletion();
  };

  return (
    <section className="account__deletion" aria-labelledby={titleId}>
      <h2 id={titleId} className="account__deletion-title">
        {ACCOUNT_PAGE_TEXTS.deletionTitle}
      </h2>
      <p className="account__note">{ACCOUNT_PAGE_TEXTS.deletionText}</p>
      <form className="account__deletion-form" noValidate onSubmit={submit}>
        {isConfirming && (
          <>
            <div className="e-banner e-banner--lost" role="alert">
              <Icon symbol={ALERT_ICON_SYMBOL} />
              <span>{ACCOUNT_PAGE_TEXTS.deletionWarning}</span>
            </div>
            <div className="e-field">
              <label htmlFor={fieldId}>{ACCOUNT_PAGE_TEXTS.confirmationLabel}</label>
              <input
                ref={fieldRef}
                id={fieldId}
                className="e-input account__input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={DELETION_CONFIRMATION_WORD}
                value={typed}
                onChange={event => setTyped(event.target.value)}
              />
            </div>
          </>
        )}
        <button
          type="submit"
          className="e-btn e-btn--danger"
          aria-disabled={isButtonDisabled}
          aria-busy={isPending}
        >
          {isConfirmed ? (
            ACCOUNT_PAGE_TEXTS.deleteForever
          ) : (
            <>
              <Icon path={DELETE_ICON_PATH} />
              {ACCOUNT_PAGE_TEXTS.deleteAccount}
            </>
          )}
        </button>
      </form>
    </section>
  );
}
