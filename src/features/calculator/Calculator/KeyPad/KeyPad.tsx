import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { selectArmedOperator, selectCanClearEntry } from '../../calculatorSlice';
import { KeyGrid } from './KeyGrid';

/**
 * Renders the keypad of the calculator: one grid of 19 keys in reading order, from the clear key to
 * `=`. The clear key reads C and clears the entry while the engine allows it, AC otherwise; Escape
 * and Backspace press it. An operator stays armed until its right operand is typed, a toggle
 * button that screen readers read as pressed meanwhile. Each key carries the identifier that the
 * effects of its action start from. Must be rendered inside a react-redux `<Provider>`.
 */
export function KeyPad() {
  const dispatch = useAppDispatch();
  const canClearEntry = useAppSelector(selectCanClearEntry);
  const armedOperator = useAppSelector(selectArmedOperator);

  return (
    <KeyGrid
      canClearEntry={canClearEntry}
      armedOperator={armedOperator}
      hasShortcuts
      onPress={dispatch}
    />
  );
}
