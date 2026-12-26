import { use } from 'react';

import type { KeyButtonProps } from '../../../../calculator/Calculator/KeyPad/Key';
import { KeyLightsContext } from './KeyLightsContext';
import { PeerInitial } from './PeerInitial';
import { getKeyLight, getLightStyle, getLitClassName } from './utils';

/**
 * Renders the button of a key of the calculator in a session (`Presence` guideline), with every
 * attribute the key gives it. While `KeyLightsContext` lights the key, the button adds the color of
 * the participant who pressed it and their initial, or the red of a refused key, over the state of
 * the key, armed or inactive, and whatever its state or its label does meanwhile (#444). The light
 * says nothing to screen readers. Must be given to the keys through `KeyPartsContext`, as
 * `KeyLightsProvider` does.
 */
export function LitKeyButton({ className, style, children, ...buttonProps }: KeyButtonProps) {
  const lights = use(KeyLightsContext);
  const light = getKeyLight({ lights, keyId: buttonProps['data-key-id'] });

  return (
    <button
      type="button"
      {...buttonProps}
      className={getLitClassName({ className, light })}
      style={{ ...style, ...getLightStyle(light) }}
    >
      {children}
      {light?.type === 'peer' && <PeerInitial initial={light.initial} color={light.color} />}
    </button>
  );
}
