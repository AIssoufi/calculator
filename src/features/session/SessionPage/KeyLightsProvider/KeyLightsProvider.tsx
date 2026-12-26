import type { ReactNode } from 'react';

import { KeyPartsContext } from '../../../calculator/Calculator/KeyPad/Key';
import { NO_KEY_LIGHTS } from '../../client/constants';
import type { KeyLights } from '../../client/types';
import { SESSION_KEY_PARTS } from './constants';
import { KeyLightsContext } from './LitKeyButton';

/** Props of {@link KeyLightsProvider}. */
interface KeyLightsProviderProps {
  /** The keys that the session lights, by their identifiers. None by default. */
  lights?: KeyLights;
  /** What holds the keys of the calculator. Nothing by default. */
  children?: ReactNode;
}

/**
 * Lights the keys of the calculator that it holds (`Presence` guideline): those that another
 * participant pressed, in their color with their initial, and those that the session refused, in
 * red. Each key draws its light itself, so that no change of its state or its label erases it
 * (#444). The styles of the lights come with the page of a session.
 */
export function KeyLightsProvider({ lights = NO_KEY_LIGHTS, children }: KeyLightsProviderProps) {
  return (
    <KeyLightsContext value={lights}>
      <KeyPartsContext value={SESSION_KEY_PARTS}>{children}</KeyPartsContext>
    </KeyLightsContext>
  );
}
