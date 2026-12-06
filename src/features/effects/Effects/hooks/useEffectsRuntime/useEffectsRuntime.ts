import { type RefObject, useEffect, useRef } from 'react';

import { clearEffectsRuntime, setEffectsRuntime } from '../../../runtime';
import type { EffectsRuntime } from '../../../types';
import { createEffectsRuntime } from '../../../utils/createEffectsRuntime';

/** What {@link useEffectsRuntime} needs. */
interface UseEffectsRuntimeParams {
  /** Canvas of the dust, under the calculator. */
  ambientRef: RefObject<HTMLCanvasElement | null>;
  /** Canvas of the bursts, above it. */
  fxRef: RefObject<HTMLCanvasElement | null>;
  /** Intensity of the setting chosen, or `null` to follow `prefers-reduced-motion`. */
  intensity: number | null;
}

/**
 * Creates the engines of the page on two canvases once they are mounted, makes them known to the
 * listeners of the store, and destroys them at unmount, so that no listener nor animation frame
 * stays behind, under `StrictMode` too. The intensity applies live to both engines.
 */
export const useEffectsRuntime = ({ ambientRef, fxRef, intensity }: UseEffectsRuntimeParams) => {
  const runtimeRef = useRef<EffectsRuntime | null>(null);

  useEffect(() => {
    const ambientCanvas = ambientRef.current;
    const fxCanvas = fxRef.current;

    if (!ambientCanvas || !fxCanvas) {
      return undefined;
    }

    const runtime = createEffectsRuntime({ ambientCanvas, fxCanvas });

    runtimeRef.current = runtime;
    setEffectsRuntime(runtime);

    return () => {
      clearEffectsRuntime(runtime);
      runtime.ambient.destroy();
      runtime.fx.destroy();

      if (runtimeRef.current === runtime) {
        runtimeRef.current = null;
      }
    };
  }, [ambientRef, fxRef]);

  useEffect(() => {
    runtimeRef.current?.ambient.setIntensity(intensity);
    runtimeRef.current?.fx.setIntensity(intensity);
  }, [intensity]);
};
