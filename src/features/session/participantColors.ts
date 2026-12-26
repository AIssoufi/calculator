import type { ParticipantColor } from './types';

// Apart from `constants.ts`: the history of the solo calculator reads these colors, and the build
// would put every other constant of the sessions in the first page with them.

/** Color of the host. */
export const HOST_COLOR: ParticipantColor = 'ink';

/** Colors of the guests, the first free one going to each guest who arrives. */
export const GUEST_COLORS: readonly ParticipantColor[] = Object.freeze([
  'peer-1',
  'peer-2',
  'peer-3'
]);
