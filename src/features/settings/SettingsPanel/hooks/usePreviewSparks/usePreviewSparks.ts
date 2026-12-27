import { type RefObject, useEffect, useRef } from 'react';

import { EFFECTS_INTENSITIES } from '../../../../effects/constants';
import { createSparks } from '../../../../effects/engine/createSparks';
import type { Sparks } from '../../../../effects/engine/types';
import type { EffectTokens, EffectsSetting, Point } from '../../../../effects/types';
import { isEffectsSetting } from '../../../../effects/utils/intensity';
import { readEffectTokens } from '../../../../effects/utils/effectTokens';
import { PREVIEW_BURST_COLORS } from './constants';

/** What a preview burst needs. */
interface PlayPreviewParams {
  /** The setting chosen, whose intensity the burst plays at. */
  setting: EffectsSetting;
  /** Where the burst starts, in CSS pixels of the window. */
  origin: Point;
}

/** The engine of the preview, and the tokens it read. */
interface PreviewSparks {
  /** Engine of the canvas of the panel. */
  engine: Sparks;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
}

/**
 * Creates a particle engine on the canvas of the Settings panel, which the browser draws above the
 * page and its scrim, where the canvas of the page cannot reach, and destroys it at unmount. The
 * function it gives plays the preview burst of a setting (`SegmentedControl` guideline): 26 points
 * of cyan, magenta and amber, as many as `particle-operator`, at the intensity of the setting,
 * whatever the system asks for, as the person chose it; none for Désactivés.
 *
 * @param canvasRef - The canvas of the panel, over the whole window.
 * @returns The function that plays a preview burst; it does nothing before the engine exists.
 * @example const playPreview = usePreviewSparks(canvasRef);
 */
export const usePreviewSparks = (canvasRef: RefObject<HTMLCanvasElement | null>) => {
  const previewRef = useRef<PreviewSparks | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return undefined;
    }

    const style = getComputedStyle(document.documentElement);
    const tokens = readEffectTokens({ readProperty: name => style.getPropertyValue(name) });
    const preview = {
      engine: createSparks({ canvas, tokens, intensity: EFFECTS_INTENSITIES.off }),
      tokens
    };

    previewRef.current = preview;

    return () => {
      preview.engine.destroy();

      if (previewRef.current === preview) {
        previewRef.current = null;
      }
    };
  }, [canvasRef]);

  return ({ setting, origin }: PlayPreviewParams): void => {
    const preview = previewRef.current;

    if (!preview || !isEffectsSetting(setting)) {
      return;
    }

    const { engine, tokens } = preview;

    engine.setIntensity(EFFECTS_INTENSITIES[setting]);
    engine.burst({
      ...origin,
      count: tokens.counts.operator,
      colors: PREVIEW_BURST_COLORS.map(name => tokens.colors[name])
    });
  };
};
