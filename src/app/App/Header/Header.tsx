import type { ReactNode } from 'react';

import { LogoMark } from '../../../components/LogoMark';
import { AccountEntry } from '../../../features/account/AccountEntry';
import { HistoryButton } from '../../../features/history/HistoryButton';
import { getTexts } from '../../../features/language/language';
import { SettingsButton } from '../../../features/settings/SettingsButton';
import { APP_TEXTS } from '../texts';
import './Header.css';

/** Props of {@link Header}. */
interface HeaderProps {
  /**
   * State of the connection, after the logo, such as the pill « Hors ligne » of a shared session
   * whose connection dropped (ConnectionLost mockup). Nothing by default.
   */
  status?: ReactNode;
  /**
   * Tools before the shortcuts, the settings and the history, such as « Calculer à plusieurs ».
   * Nothing by default.
   */
  tools?: ReactNode;
  /**
   * Whether « Réglages » stays off the header of a phone and of the landscape layout, as in a
   * shared session, whose header holds the participants there (CollabMobile mockup). @default false
   */
  hidesSettingsOnPhone?: boolean;
}

/**
 * Renders the header of the page: the logo, its sign then the title « Calculatrice », the heading of
 * the page, whose text stays the name, the state of the connection when one is given, then the
 * tools, as the Main and MainSignedIn mockups order them: « Se connecter » for a visitor, the tools
 * it is given, such as « Calculer à plusieurs », « Raccourcis clavier », hidden on a phone,
 * « Réglages », which a shared session hides there too, « Historique », then the avatar and its
 * menu once signed in. A phone leaves « Se connecter » and the avatar to the history sheet. Where a
 * phone has no room for the title beside the sign, as in a short landscape window, the sign shows
 * alone and the title stays the heading for a screen reader. Must be rendered inside a react-redux
 * `<Provider>`.
 */
export function Header({ status, tools, hidesSettingsOnPhone = false }: HeaderProps) {
  const texts = getTexts(APP_TEXTS);

  return (
    <header className={hidesSettingsOnPhone ? 'header header--crowded' : 'header'}>
      <div className="e-brand">
        <LogoMark />
        <h1 className="e-logo">{texts.title}</h1>
      </div>
      {status}
      <nav className="header__tools" aria-label={texts.tools}>
        <AccountEntry part="signIn" />
        {tools}
        <SettingsButton section="shortcuts" />
        <SettingsButton section="effects" />
        <HistoryButton />
        <AccountEntry part="avatar" />
      </nav>
    </header>
  );
}
