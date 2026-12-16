import { type RefObject, useEffect, useRef } from 'react';

import { clearEffectsRuntime, setEffectsRuntime } from '../../../runtime';
import type { EffectsRuntime } from '../../../engine/types';
import { loadEffectsRuntime } from './loadEffectsRuntime';

/** What {@link useEffectsRuntime} needs. */
interface UseEffectsRuntimeParams {
  /** Canvas of the dust, under the calculator. */
  ambientRef: RefObject<HTMLCanvasElement | null>;
  /** Canvas of the bursts, above it. */
  fxRef: RefObject<HTMLCanvasElement | null>;
  /** Intensity of the setting chosen, or `null` to follow `prefers-reduced-motion`. */
  intensity: number | null;
}

/** The function that creates the engines of the page, once the particle engine is loaded. */
type CreateEffectsRuntime = Awaited<ReturnType<typeof loadEffectsRuntime>>;

/**
 * Loads the particle engine, creates the engines of the page on two canvases once they are mounted
 * and the engine is loaded, makes them known to the listeners of the store, and destroys them at
 * unmount, so that no listener nor animation frame stays behind, under `StrictMode` too. Until the
 * engine loads, and if it never does, the listeners play no effect. The intensity applies live to
 * both engines, the one chosen before the engine loads included.
 */
export const useEffectsRuntime = ({ ambientRef, fxRef, intensity }: UseEffectsRuntimeParams) => {
  const runtimeRef = useRef<EffectsRuntime | null>(null);
  const intensityRef = useRef(intensity);

  useEffect(() => {
    const ambientCanvas = ambientRef.current;
    const fxCanvas = fxRef.current;

    if (!ambientCanvas || !fxCanvas) {
      return undefined;
    }

    let runtime: EffectsRuntime | null = null;
    let isUnmounted = false;

    const start = (createEffectsRuntime: CreateEffectsRuntime) => {
      if (isUnmounted) {
        return;
      }

      runtime = createEffectsRuntime({ ambientCanvas, fxCanvas });
      runtime.ambient.setIntensity(intensityRef.current);
      runtime.fx.setIntensity(intensityRef.current);
      runtimeRef.current = runtime;
      setEffectsRuntime(runtime);
    };

    // A chunk that does not load leaves the page without effects, as the reduced motion does.
    const giveUp = () => {};

    loadEffectsRuntime().then(start, giveUp);

    return () => {
      isUnmounted = true;

      if (!runtime) {
        return;
      }

      clearEffectsRuntime(runtime);
      runtime.ambient.destroy();
      runtime.fx.destroy();

      if (runtimeRef.current === runtime) {
        runtimeRef.current = null;
      }
    };
  }, [ambientRef, fxRef]);

  useEffect(() => {
    intensityRef.current = intensity;
    runtimeRef.current?.ambient.setIntensity(intensity);
    runtimeRef.current?.fx.setIntensity(intensity);
  }, [intensity]);
};
