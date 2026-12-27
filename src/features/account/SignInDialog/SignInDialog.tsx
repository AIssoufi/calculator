import { useEffect, useId, useLayoutEffect, useRef, type SyntheticEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { useBackdropClose } from '../../../hooks/useBackdropClose';
import { getFocusReturnTarget } from '../../../utils/focusReturn';
import { getTexts } from '../../language/language';
import { CLOSE_ICON_PATH } from '../../settings/SettingsPanel/constants';
import { ALERT_ICON_SYMBOL } from '../../toast/constants';
import { selectSignIn, signInClosed, signInRequested } from '../accountSlice';
import { SOCIAL_PROVIDERS } from '../constants';
import { ACCOUNT_TEXTS } from '../texts';
import type { SocialProvider } from '../types';
import { LOGO_VIEW_BOX, PRIVACY_PATH, PROVIDER_LOGOS, SIGN_IN_DIALOG_TEXTS } from './constants';
import { describeSignInFailure, getContinueLabel } from './utils';
import '../../../styles/banners.css';
import '../../../styles/buttons.css';
import './SignInDialog.css';

/** Props of {@link ProviderLogo}. */
interface ProviderLogoProps {
  /** The service whose logo to draw. */
  provider: SocialProvider;
}

/** Renders the logo of a service in its button, hidden from assistive technologies. */
function ProviderLogo({ provider }: ProviderLogoProps) {
  return (
    <svg viewBox={LOGO_VIEW_BOX} aria-hidden="true" focusable="false">
      {PROVIDER_LOGOS[provider].map(shape => (
        <path key={shape.d} d={shape.d} fill={shape.fill} />
      ))}
    </svg>
  );
}

/**
 * Renders the sign-in dialog (SignIn mockup): « Se connecter », what an account brings, the banner
 * of a sign-in that the service refused, « Continuer avec Google » and « Continuer avec GitHub »,
 * and the link to the privacy policy. A modal dialog in the middle of the window at every size,
 * which keeps the focus, first on « Fermer ». A button pressed waits, both disabled, while the
 * Worker gives the address of the service, which the page then opens. « Fermer », Escape or a press
 * beside it close it, and the focus goes back to where it was. Must be rendered inside a
 * react-redux `<Provider>`, while the dialog is open.
 */
export function SignInDialog() {
  const dispatch = useAppDispatch();
  const { failedProvider, pendingProvider } = useAppSelector(selectSignIn);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isPending = pendingProvider !== null;

  const close = () => {
    dispatch(signInClosed());
  };

  const backdropHandlers = useBackdropClose({ onClose: close });

  useLayoutEffect(() => {
    openerRef.current ??= document.activeElement;
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }

    return () => {
      getFocusReturnTarget({ opener: openerRef.current, ownerDocument: document })?.focus();
    };
  }, []);

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const signIn = (provider: SocialProvider) => {
    if (isPending) {
      return;
    }

    dispatch(signInRequested(provider));
  };

  return (
    <dialog
      ref={dialogRef}
      className="e-modal sign-in"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={cancel}
      onPointerDown={backdropHandlers.onPointerDown}
      onClick={backdropHandlers.onClick}
    >
      <div className="sign-in__header">
        <h2 id={titleId} className="sign-in__title">
          {getTexts(ACCOUNT_TEXTS).signIn}
        </h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="e-iconbtn e-iconbtn--ghost"
          aria-label={SIGN_IN_DIALOG_TEXTS.close}
          onClick={close}
        >
          <Icon path={CLOSE_ICON_PATH} />
        </button>
      </div>
      <p id={descriptionId} className="sign-in__text">
        {SIGN_IN_DIALOG_TEXTS.description}
      </p>
      {failedProvider !== null && (
        <div className="e-banner e-banner--lost" role="alert">
          <Icon symbol={ALERT_ICON_SYMBOL} />
          <span>{describeSignInFailure(failedProvider)}</span>
        </div>
      )}
      <div className="sign-in__providers">
        {SOCIAL_PROVIDERS.map(provider => (
          <button
            key={provider}
            type="button"
            className="e-btn"
            aria-disabled={isPending}
            aria-busy={pendingProvider === provider}
            onClick={() => signIn(provider)}
          >
            <ProviderLogo provider={provider} />
            {getContinueLabel(provider)}
          </button>
        ))}
      </div>
      <p className="sign-in__terms">
        {SIGN_IN_DIALOG_TEXTS.terms}
        <a href={PRIVACY_PATH}>{SIGN_IN_DIALOG_TEXTS.privacyLink}</a>
        {SIGN_IN_DIALOG_TEXTS.termsEnd}
      </p>
    </dialog>
  );
}
