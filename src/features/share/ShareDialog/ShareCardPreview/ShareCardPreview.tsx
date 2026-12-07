import { useRef } from 'react';

import type { ShareCardContent } from '../../utils/shareCard';
import { useShareCardCanvas } from './hooks';
import './ShareCardPreview.css';

/** Props of {@link ShareCardPreview}. */
interface ShareCardPreviewProps {
  /** What the card shows; without it, the card stays empty. */
  content?: ShareCardContent;
  /** Text alternative of the card, the calculation as text; the canvas itself is hidden. */
  label?: string;
}

/**
 * Renders the card of the Share dialog (Share mockup), drawn on a canvas as the downloaded image
 * is, once the fonts of the card are loaded, then again when the card changes width. The canvas
 * is hidden from screen readers, which read the calculation from the label of the card.
 */
export function ShareCardPreview({ content, label = '' }: ShareCardPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useShareCardCanvas({ canvasRef, content });

  return (
    <div className="e-share-card" role="img" aria-label={label}>
      <canvas ref={canvasRef} className="e-share-card__canvas" aria-hidden="true" />
    </div>
  );
}
