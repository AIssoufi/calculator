import type { ReactNode } from 'react';

import { HistoryButton } from '../../../features/history/HistoryButton';
import { SettingsButton } from '../../../features/settings/SettingsButton';
import { APP_TITLE, TOOLS_LABEL } from './constants';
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
 * Renders the header of the page: the logo, a cyan dot and the title « Calculatrice », the heading
 * of the page, the state of the connection when one is given, then the tools, as the Main mockup
 * orders them: the tools it is given, such as « Calculer à plusieurs », then « Raccourcis
 * clavier », hidden on a phone, « Réglages », which a shared session hides there too, and
 * « Historique ». The button of the account joins
 * the tools with its ticket, so that none leads to a screen not delivered yet. Must be rendered
 * inside a react-redux `<Provider>`.
 */
export function Header({ status, tools, hidesSettingsOnPhone = false }: HeaderProps) {
  return (
    <header className={hidesSettingsOnPhone ? 'header header--crowded' : 'header'}>
      <span className="header__dot" aria-hidden="true" />
      <h1 className="e-logo">{APP_TITLE}</h1>
      {status}
      <nav className="header__tools" aria-label={TOOLS_LABEL}>
        {tools}
        <SettingsButton section="shortcuts" />
        <SettingsButton section="effects" />
        <HistoryButton />
      </nav>
    </header>
  );
}
