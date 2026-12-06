import { useRef } from 'react';

import { useAppSelector } from '../../../app/hooks';
import { selectEffectsSetting } from '../effectsSlice';
import { getSettingIntensity } from '../utils/intensity';
import { useEffectsRuntime } from './hooks';
import './Effects.css';

/**
 * Renders the two canvases of the particles (`Particles` guideline of the design system), over the
 * whole viewport and decorative: the dust under the calculator, at `z-ambient`, and the bursts
 * above it, at `z-fx`. They let every click through, and disappear in forced colors. Their engines
 * follow the setting of the store, or `prefers-reduced-motion` while none is chosen; the listeners
 * of the store play the effects of the keys on them. Must be rendered inside a react-redux
 * `<Provider>`, before the content of the page.
 */
export function Effects() {
  const ambientRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const intensity = getSettingIntensity(useAppSelector(selectEffectsSetting));

  useEffectsRuntime({ ambientRef, fxRef, intensity });

  return (
    <>
      <canvas ref={ambientRef} className="e-particles e-particles--ambient" aria-hidden="true" />
      <canvas ref={fxRef} className="e-particles e-particles--fx" aria-hidden="true" />
    </>
  );
}
