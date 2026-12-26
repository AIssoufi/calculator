import { createContext } from 'react';

import type { KeyParts } from './types';

/**
 * What the keys of the calculator are drawn with: a plain button, unless something around the
 * keypad gives a component in its place, as a shared session does to light the keys that the others
 * press. The keypad then loads nothing of what only a session shows.
 */
export const KeyPartsContext = createContext<KeyParts>({ Button: 'button' });
