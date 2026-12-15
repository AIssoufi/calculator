/** A rounded rectangle of the sign of the logo, in the square of its viewBox. */
export interface LogoMarkRect {
  /** Left edge. */
  x: number;
  /** Top edge. */
  y: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
  /** Radius of the corners, `rx` in SVG. */
  radius: number;
}
