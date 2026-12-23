/** Where a cursor rests on the screen of the calculator. */
export interface RestSpot {
  /** Distance from the left edge of the screen, in pixels. */
  leftPx: number;
  /** Distance from its top edge, as a fraction of its height. */
  topRatio: number;
}
