import type { ReactNode } from 'react';

import { Footer } from '../../../../app/App/Footer';
import { APP_TEXTS } from '../../../../app/App/texts';
import { LogoMark } from '../../../../components/LogoMark';
import { SignInDialogHost } from '../../../account/SignInDialogHost';
import { Effects } from '../../../effects';
import { getTexts } from '../../../language/language';
import { Toast } from '../../../toast/Toast';
import './SessionFrame.css';

/** Props of {@link SessionFrame}. */
interface SessionFrameProps {
  /** The screen: Join, Connecting, or an error of the session. Nothing by default. */
  children?: ReactNode;
}

/**
 * Renders the frame of the pages of a session before its calculator, as the Join, Connecting and
 * ErrorSession mockups draw it: the particles, a header with the logo alone, its sign then its
 * name, which is no heading since each screen gives its own, the screen in the remaining height,
 * and the footer. It holds the sign-in dialog while it is open, from « Me connecter d'abord » of
 * Join or for a sign-in refused back on the invitation, which stays open from Connecting to Join,
 * and the toast of the page, such as « Compte indisponible » when the dialog fails to load. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function SessionFrame({ children }: SessionFrameProps) {
  return (
    <div className="session-frame">
      <Effects />
      <header className="header">
        <div className="e-brand">
          <LogoMark />
          <p className="e-logo">{getTexts(APP_TEXTS).title}</p>
        </div>
      </header>
      <main className="session-frame__main">{children}</main>
      <Footer />
      <SignInDialogHost />
      <Toast />
    </div>
  );
}
