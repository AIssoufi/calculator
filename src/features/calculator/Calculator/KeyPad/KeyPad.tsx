import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import {
  pressAllClear,
  pressClearEntry,
  selectArmedOperator,
  selectCanClearEntry
} from '../../calculatorSlice';
import { KEY_IDS, KEYS_CLASS } from '../../constants';
import { getKeyId } from '../../keyIds';
import { ALL_CLEAR_KEY, CLEAR_ENTRY_KEY, CLEAR_SHORTCUTS, KEYS } from './constants';
import { Key } from './Key';
import './KeyPad.css';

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
  const clearKey = canClearEntry ? CLEAR_ENTRY_KEY : ALL_CLEAR_KEY;

  const pressClearKey = () => {
    dispatch(canClearEntry ? pressClearEntry() : pressAllClear());
  };

  return (
    <div className={KEYS_CLASS}>
      <Key
        label={clearKey.label}
        name={clearKey.name}
        family="fn"
        shortcuts={CLEAR_SHORTCUTS}
        onPress={pressClearKey}
        keyId={KEY_IDS.clear}
      />
      {KEYS.map(({ label, name, family, action, shortcuts, operator, isWide }) => {
        const isArmed = operator !== undefined && operator === armedOperator;

        return (
          <Key
            key={label}
            label={label}
            name={name}
            family={family}
            isWide={isWide}
            isArmed={isArmed}
            shortcuts={shortcuts}
            onPress={() => dispatch(action)}
            keyId={getKeyId(action) ?? undefined}
          />
        );
      })}
    </div>
  );
}
