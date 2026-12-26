import type { UnknownAction } from '@reduxjs/toolkit';

import { pressAllClear, pressClearEntry } from '../../../calculatorSlice';
import { KEY_IDS, KEYS_CLASS } from '../../../constants';
import { getKeyId } from '../../../keyIds';
import type { Operator } from '../../../types';
import { ALL_CLEAR_KEY, CLEAR_ENTRY_KEY, CLEAR_SHORTCUTS, KEYS } from '../constants';
import { Key } from '../Key';
import '../KeyPad.css';

/** Props of {@link KeyGrid}. */
interface KeyGridProps {
  /** Whether the clear key reads C and clears the entry, rather than AC. @default false */
  canClearEntry?: boolean;
  /** Operator that waits for its right operand, whose key shows armed. @default null */
  armedOperator?: Operator | null;
  /**
   * Whether the shortcuts of the keys press them from anywhere on the page. Off, the keyboard of
   * the visitor does nothing to them. @default false
   */
  hasShortcuts?: boolean;
  /** Whether every key does nothing and shows it. @default false */
  areKeysInactive?: boolean;
  /** Called with the action of the key that is pressed. Without it, a press does nothing. */
  onPress?: (action: UnknownAction) => void;
}

/**
 * Renders the 19 keys of the calculator in one grid, in reading order, from the clear key to `=`,
 * each with the identifier that the effects of its action start from. It only draws the state it is
 * given, without a store: the keypad gives it the one of the calculator and its shortcuts, the
 * demonstration of a shared session its scripted calculation.
 */
export function KeyGrid({
  canClearEntry = false,
  armedOperator = null,
  hasShortcuts = false,
  areKeysInactive = false,
  onPress
}: KeyGridProps) {
  const clearKey = canClearEntry ? CLEAR_ENTRY_KEY : ALL_CLEAR_KEY;

  return (
    <div className={KEYS_CLASS}>
      <Key
        label={clearKey.label}
        name={clearKey.name}
        family="fn"
        isInactive={areKeysInactive}
        shortcuts={hasShortcuts ? CLEAR_SHORTCUTS : undefined}
        onPress={() => onPress?.(canClearEntry ? pressClearEntry() : pressAllClear())}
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
            isInactive={areKeysInactive}
            shortcuts={hasShortcuts ? shortcuts : undefined}
            onPress={() => onPress?.(action)}
            keyId={getKeyId(action) ?? undefined}
          />
        );
      })}
    </div>
  );
}
