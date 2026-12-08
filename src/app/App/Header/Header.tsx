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
}

/**
 * Renders the header of the page: the logo, a cyan dot and the title « Calculatrice », the heading
 * of the page, the state of the connection when one is given, then the tools, as the Main mockup
 * orders them: « Raccourcis clavier », hidden on a phone, « Réglages » and « Historique ». The
 * buttons of the features to come (shared sessions, account) join the tools with their tickets, so
 * that none leads to a screen not delivered yet. Must be rendered inside a react-redux
 * `<Provider>`.
 */
export function Header({ status }: HeaderProps) {
  return (
    <header className="header">
      <span className="header__dot" aria-hidden="true" />
      <h1 className="e-logo">{APP_TITLE}</h1>
      {status}
      <nav className="header__tools" aria-label={TOOLS_LABEL}>
        <SettingsButton section="shortcuts" />
        <SettingsButton section="effects" />
        <HistoryButton />
      </nav>
    </header>
  );
}
