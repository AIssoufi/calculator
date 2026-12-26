import type { KeyId } from '../../calculator/types';
import { NO_KEY_LIGHTS } from './constants';
import type { KeyLight, KeyLights } from './types';

/** Parameters of {@link KeyLightBoard.light}. */
export interface LightKeyParams {
  /** Identifier of the key to light. */
  key: KeyId;
  /** What it lights with. */
  light: KeyLight;
  /**
   * How long it stays lit, in milliseconds. A duration that is not a positive number, such as a
   * token the page could not read, lights nothing, rather than a key that never goes out.
   */
  durationMs: number;
}

/** The keys of the calculator that a session lights, which the keypad draws. */
export interface KeyLightBoard {
  /**
   * Lights a key for a while. The latest light of a key wins: it takes the place of the one
   * before, whose end no longer puts the key out, and lasts its whole duration.
   */
  light: (params: LightKeyParams) => void;
  /** Puts every key out, such as when the session stops. */
  clear: () => void;
  /** Gives the lit keys; the same object until one changes. */
  getLights: () => KeyLights;
  /** Calls a function at each change of the lit keys; returns the way to stop. */
  subscribe: (listener: () => void) => () => void;
}

/**
 * Tells whether a key can stay lit for a duration: a positive number of milliseconds.
 *
 * @param durationMs - The duration, which may come from a token the page could not read.
 * @returns `false` for 0, a negative number, `NaN` or an infinite duration.
 */
const isUsableDuration = (durationMs: number): boolean =>
  Number.isFinite(durationMs) && durationMs > 0;

/** A key that is lit now. */
interface LitKey {
  /** What it is lit with. */
  light: KeyLight;
  /** The timer that puts it out. */
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Creates the board of the keys that a session lights (`Presence` guideline): those that another
 * participant presses, in their color, and those of this browser that the session refuses, in red
 * (#444). It only keeps which key is lit and until when: the keypad draws them, so that no
 * change of the state or of the label of a key can erase its light.
 *
 * @returns The board, every key out.
 */
export const createKeyLightBoard = (): KeyLightBoard => {
  const litKeys = new Map<KeyId, LitKey>();
  const listeners = new Set<() => void>();
  let snapshot: KeyLights = NO_KEY_LIGHTS;

  const publish = () => {
    const lights = [...litKeys].map(([key, { light }]) => [key, light] as const);

    snapshot = lights.length === 0 ? NO_KEY_LIGHTS : Object.fromEntries(lights);

    for (const listener of listeners) {
      listener();
    }
  };

  const putOut = (key: KeyId) => {
    litKeys.delete(key);
    publish();
  };

  return {
    light: ({ key, light, durationMs }) => {
      if (!isUsableDuration(durationMs)) {
        return;
      }

      clearTimeout(litKeys.get(key)?.timer);
      litKeys.set(key, { light, timer: setTimeout(() => putOut(key), durationMs) });
      publish();
    },
    clear: () => {
      if (litKeys.size === 0) {
        return;
      }

      for (const { timer } of litKeys.values()) {
        clearTimeout(timer);
      }

      litKeys.clear();
      publish();
    },
    getLights: () => snapshot,
    subscribe: listener => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
};
