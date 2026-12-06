import { APP_TITLE } from './constants';
import './Header.css';

/**
 * Renders the header of the page: the logo, a cyan dot and the title « Calculatrice », the heading
 * of the page. The buttons of the features to come (history, settings, shared sessions, account)
 * join it with their tickets, so that none leads to a screen not delivered yet.
 */
export function Header() {
  return (
    <header className="header">
      <span className="header__dot" aria-hidden="true" />
      <h1 className="e-logo">{APP_TITLE}</h1>
    </header>
  );
}
