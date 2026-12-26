import { createContext } from 'react';

import { NO_KEY_LIGHTS } from '../../../client/constants';
import type { KeyLights } from '../../../client/types';

/** The keys that the session lights, which each `LitKeyButton` reads. None by default. */
export const KeyLightsContext = createContext<KeyLights>(NO_KEY_LIGHTS);
