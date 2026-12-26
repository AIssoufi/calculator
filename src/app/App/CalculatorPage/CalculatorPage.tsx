import type { ReactNode } from 'react';

import { LazyChunk } from '../../../components/LazyChunk';
import { SignInDialogHost } from '../../../features/account/SignInDialogHost';
import Calculator from '../../../features/calculator/Calculator';
import { Effects } from '../../../features/effects';
import { LazyExplanationButton } from '../../../features/explanation/lazy';
import { History } from '../../../features/history/History';
import { ImportDialogHost } from '../../../features/history/sync/ImportDialogHost';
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
   * Tools of the header before the shortcuts, the settings and the history, such as « Calculer à
   * plusieurs » on the solo calculator, or the participants, « Inviter » and « Quitter la session »
   * in a shared session. Nothing by default.
   */
  tools?: ReactNode;
  /**
   * Tools of a phone in portrait, in the footer, such as « Quitter » and « Inviter quelqu'un
   * d'autre » of a shared session, whose header has no room for them there. Nothing by default.
   */
  footerTools?: ReactNode;
  /**
   * Whether « Réglages » stays off the header of a phone and of the landscape layout, as in a
   * shared session (CollabMobile mockup). @default false
   */
  hidesSettingsOnPhone?: boolean;
  /**
   * Dialog of the page over the calculator, such as Inviter in a shared session. Nothing by
   * default.
   */
  dialog?: ReactNode;
  /**
   * Banner under the header, such as « Connexion perdue » in a shared session (`StatusBanner`
   * guideline). Nothing by default.
   */
  banner?: ReactNode;
  /**
   * Whether the result of the screen is a polite live region, which screen readers announce at
   * each change. A shared session turns it off and announces its results and errors itself, so that
   * the keys of the others are not read one by one.
   * @default true
   */
  isResultLive?: boolean;
  /**
   * Whether the keys of the calculator do nothing and show it, for a guest who may only watch a
   * shared session. The shortcuts of the page that calculate nothing still work.
   * @default false
   */
  areKeysInactive?: boolean;
  /**
   * Drawn over the body of the calculator, such as the cursors of the others in a shared session.
   * Nothing by default.
   */
  calculatorOverlay?: ReactNode;
  /**
   * Shown in the top left corner of the screen of the calculator, such as who pressed the last key
   * of a shared session. The button that explains the order of the operations by default (#413).
   */
  screenCorner?: ReactNode;
  /**
   * Shown in place of the history panel of the desktop, while it is open, such as « Historique de
   * la session » of a shared session; the sheet of a narrow screen stays the history. The history
   * panel by default.
   */
  historyPanel?: ReactNode;
}

/**
 * Renders the page of the calculator: the canvases of the particles, then the header, the
 * calculator, the history where the layout puts it and the footer, in the layout of the width and
 * height of the screen (design system README, « Largeurs d'écran »), the Share dialog while a
 * calculation is shared, the Settings panel and the sign-in dialog while they are open, the dialog
 * it is given, the toast of the page, and the listener of its keyboard shortcuts. A shared session
 * renders it too, with the state of its connection, its tools, Inviter, the cursors of the others
 * over the calculator, who pressed the last key on its screen and the panel of its history. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function CalculatorPage({
  status,
  tools,
  footerTools,
  hidesSettingsOnPhone = false,
  dialog,
  banner,
  isResultLive = true,
  areKeysInactive = false,
  calculatorOverlay,
  screenCorner = <LazyChunk chunk={LazyExplanationButton} />,
  historyPanel
}: CalculatorPageProps) {
  return (
    <div className="app">
      <Effects />
      <Header status={status} tools={tools} hidesSettingsOnPhone={hidesSettingsOnPhone} />
      {banner}
      <Calculator
        isResultLive={isResultLive}
        areKeysInactive={areKeysInactive}
        overlay={calculatorOverlay}
        screenCorner={screenCorner}
      />
      <History panel={historyPanel} />
      <Footer tools={footerTools} />
      <ShareDialogHost />
      <SettingsPanelHost />
      <SignInDialogHost />
      <ImportDialogHost />
      {dialog}
      <Toast />
      <PageShortcuts />
    </div>
  );
}
