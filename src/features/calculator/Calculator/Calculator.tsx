import { SharedLink } from '../../share/SharedLink';
import { CALCULATOR_LABEL } from './constants';
import { Ghost } from './Ghost';
import { KeyPad } from './KeyPad';
import { Screen } from './Screen';
import './Calculator.css';

/**
 * Renders the calculator as the main landmark of the page: the card of a calculation received by
 * link, if the address carries one, then its body, a region named « Calculatrice » that holds the
 * screen above the keypad, and the ghost digit behind it. Must be rendered inside a react-redux
 * `<Provider>`, in the grid of the page (`App`).
 */
const Calculator = () => (
  <>
    <Ghost />
    <main className="calculator">
      <SharedLink />
      <section className="e-calc" aria-label={CALCULATOR_LABEL}>
        <Screen />
        <KeyPad />
      </section>
    </main>
  </>
);

export default Calculator;
