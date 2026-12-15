import './LogoMark.css';

/**
 * Renders the sign of the logo before the name « Calculatrice », as the « Logo » section of the
 * design system README gives it: an inline SVG of the dark tile, its two amber bars and its two
 * sparks, in a square of 64, in its own colors. Its shapes are the symbol `logo-mark` of
 * `index.html`, which keeps them out of the main script and its budget (deviation #383). It is
 * decorative, hidden from assistive technologies, since the name beside it stays text. It takes
 * `logo-mark`, and `logo-mark-compact` on a phone and in landscape; the name beside it goes in an
 * `.e-brand` group, which spaces them.
 */
export function LogoMark() {
  return (
    <svg className="e-logo-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <use href="#logo-mark" />
    </svg>
  );
}
