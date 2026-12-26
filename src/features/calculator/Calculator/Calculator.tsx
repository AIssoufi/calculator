import type { ReactNode } from 'react';

import { getTexts } from '../../language/language';
import { SharedLink } from '../../share/SharedLink';
import { CALCULATOR_TEXTS } from '../texts';
import { Ghost } from './Ghost';
import { KeyPad } from './KeyPad';
import { Screen } from './Screen';
import './Calculator.css';

/** Props of {@link Calculator}. */
interface CalculatorProps {
  /**
   * Whether the result of the screen is a polite live region, which a shared session turns off.
   * @default true
   */
  isResultLive?: boolean;
  /**
   * Whether the keys do nothing and show it, for a guest who may only watch a shared session.
   * @default false
   */
  areKeysInactive?: boolean;
  /**
   * Drawn over the body, after the keypad, such as the cursors of the others in a shared session.
   * Nothing by default.
   */
  overlay?: ReactNode;
  /**
   * Shown in the top left corner of the screen, such as who pressed the last key of a shared
   * session. Nothing by default.
   */
  screenCorner?: ReactNode;
}

/**
 * Renders the calculator as the main landmark of the page: the card of a calculation received by
 * link, if the address carries one, then its body, a region named « Calculatrice » that holds the
 * screen above the keypad, and what is drawn over the body, and the ghost digit behind it. Must be
 * rendered inside a react-redux `<Provider>`, in the grid of the page (`App`).
 */
const Calculator = ({
  isResultLive = true,
  areKeysInactive = false,
  overlay,
  screenCorner
}: CalculatorProps) => (
  <>
    <Ghost />
    <main className="calculator">
      <SharedLink />
      <section className="e-calc" aria-label={getTexts(CALCULATOR_TEXTS).label}>
        <Screen isResultLive={isResultLive} corner={screenCorner} />
        <KeyPad areKeysInactive={areKeysInactive} />
        {overlay}
      </section>
    </main>
  </>
);

export default Calculator;
