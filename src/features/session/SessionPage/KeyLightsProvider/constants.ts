import type { KeyParts } from '../../../calculator/Calculator/KeyPad/Key';
import { LitKeyButton } from './LitKeyButton';

/** What the keys of a session are drawn with: buttons that its lights may light. */
export const SESSION_KEY_PARTS: KeyParts = Object.freeze({ Button: LitKeyButton });
