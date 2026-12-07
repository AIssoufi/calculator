import { useEffect, type RefObject } from 'react';

import {
  drawShareCard,
  readShareCardTokens,
  type ShareCardContent
} from '../../../../utils/shareCard';
import { getIconPathBuilder, loadShareCardFonts } from '../../../utils';

/** Parameters of {@link useShareCardCanvas}. */
interface UseShareCardCanvasParams {
  /** The canvas to draw the card on, at the size CSS gives it. */
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** What the card shows; without it, the card shows the name of the app alone. */
  content?: ShareCardContent;
}

/**
 * Draws the card of the Share dialog on a canvas, at the density of the screen, once the fonts of
 * the card are loaded, then again when its content or its width changes. A canvas without a 2D
 * context, as in jsdom, stays blank.
 */
export const useShareCardCanvas = ({ canvasRef, content }: UseShareCardCanvasParams): void => {
  const { expression = '', result = '', note = '', host = '' } = content ?? {};

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return undefined;
    }

    const tokens = readShareCardTokens(getComputedStyle(canvas));
    let isCurrent = true;

    const draw = () => {
      const scale = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();

      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      drawShareCard({
        context,
        width: canvas.width,
        height: canvas.height,
        scale,
        content: { expression, result, note, host },
        tokens,
        createPath: getIconPathBuilder()
      });
    };

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(draw) : null;

    // The fonts may load after the card left the page or changed: only the current card draws.
    void loadShareCardFonts({ fontSet: document.fonts, tokens }).then(() => {
      if (isCurrent) {
        draw();
        observer?.observe(canvas);
      }
    });

    return () => {
      isCurrent = false;
      observer?.disconnect();
    };
  }, [canvasRef, expression, result, note, host]);
};
