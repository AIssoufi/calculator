import type { Participant } from '../../types';
import type { DemoMoment, DemoPosition } from './types';

/** Pythagore, one of the two invented people of the demonstration. */
export const PYTHAGORE: Participant = Object.freeze({
  id: 'demo-pythagore',
  name: 'Pythagore',
  color: 'peer-1',
  isHost: false,
  isConnected: true
});

/** Hypatie, the other one. */
export const HYPATIE: Participant = Object.freeze({
  id: 'demo-hypatie',
  name: 'Hypatie',
  color: 'peer-2',
  isHost: false,
  isConnected: true
});

/** The people of the demonstration, who do not exist. */
export const DEMO_PEOPLE: readonly Participant[] = Object.freeze([PYTHAGORE, HYPATIE]);

/** The four moments of the demonstration (decision of #414). */
export const DEMO_MOMENTS: readonly DemoMoment[] = Object.freeze<DemoMoment[]>([
  {
    sentence: 'Pythagore et Hypatie, chacun sur son écran, partagent la même calculatrice.',
    keys: [],
    author: null,
    record: null
  },
  {
    sentence: 'Pythagore tape 48 + 36, puis =. Hypatie voit chaque touche et le résultat, 84.',
    keys: ['digit-4', 'digit-8', 'operator-+', 'digit-3', 'digit-6', 'equals'],
    author: PYTHAGORE,
    record: { expression: '48 + 36', result: '84', time: '14:36' }
  },
  {
    sentence: 'Hypatie continue : ÷ 4, puis =. L’écran de Pythagore affiche 21 aussi.',
    keys: ['operator-/', 'digit-4', 'equals'],
    author: HYPATIE,
    record: { expression: '84 ÷ 4', result: '21', time: '14:37' }
  },
  {
    sentence: 'Les deux calculs restent dans l’historique de chacun. On peut être jusqu’à quatre.',
    keys: [],
    author: null,
    record: null
  }
]);

/** Where the demonstration starts, and where « Revoir » takes it back. */
export const FIRST_POSITION: Readonly<DemoPosition> = Object.freeze({ momentIndex: 0, step: 0 });

/** Steps of a key: the cursor goes to it, then the key is pressed. */
export const STEPS_PER_KEY = 2;

/** How long a moment waits before its first cursor moves, in milliseconds. */
export const START_DELAY_MS = 700;

/** How long the cursor takes to reach a key, in milliseconds, after which the key is pressed. */
export const TRAVEL_DELAY_MS = 360;

/** How long a key stays the last one before the cursor leaves for the next, in milliseconds. */
export const PAUSE_DELAY_MS = 300;

/** What a press on the picture answers, as nothing in it acts (decision of #414). */
export const DEMO_HINT = 'Vous regardez une démonstration';
