import type { ReactNode } from 'react';

import Calculator from '../../../features/calculator/Calculator';
import { Effects } from '../../../features/effects';
import { History } from '../../../features/history/History';
import { ShareDialogHost } from '../../../features/share/ShareDialogHost';
import { SettingsPanelHost } from '../../../features/settings/SettingsPanelHost';
import { PageShortcuts } from '../../../features/shortcuts/PageShortcuts';
import { Toast } from '../../../features/toast/Toast';
import { Footer } from '../Footer';
import { Header } from '../Header';
import './CalculatorPage.css';

/** Props of {@link CalculatorPage}. */
interface CalculatorPageProps {
  /**
   * State of the connection, shown in the header after the logo, such as the pill « Hors ligne »
   * of a shared session whose connection dropped. Nothing by default.
   */
  status?: ReactNode;
  /**
   * Banner under the header, such as « Connexion perdue » in a shared session (`StatusBanner`
   * guideline). Nothing by default.
   */
  banner?: ReactNode;
  /**
   * Whether the result of the screen is a polite live region, which screen readers announce at
   * each change. A shared session turns it off and announces its results and errors itself, so
   * that the keys of the others are not read one by one (R16).
   * @default true
   */
  isResultLive?: boolean;
}

/**
 * Renders the page of the calculator: the canvases of the particles, then the header, the
 * calculator, the history where the layout puts it and the footer, in the layout of the width and
 * height of the screen (design system README, « Largeurs d'écran »), the Share dialog while a
 * calculation is shared, the Settings panel while it is open, the toast of the page, and the
 * listener of its keyboard shortcuts. A shared session renders it too, with the state of its
 * connection. Must be rendered inside a react-redux `<Provider>`.
 */
export function CalculatorPage({ status, banner, isResultLive = true }: CalculatorPageProps) {
  return (
    <div className="app">
      <Effects />
      <Header status={status} />
      {banner}
      <Calculator isResultLive={isResultLive} />
      <History />
      <Footer />
      <ShareDialogHost />
      <SettingsPanelHost />
      <Toast />
      <PageShortcuts />
    </div>
  );
}
