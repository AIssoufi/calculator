import type { ExpressionTerm } from '../calculator/types';

/** What the button of the screen opens: the explanation of the order of the operations (#413). */
export interface OpenedExplanation {
  /**
   * Terms of the calculation on the screen when the explanation opened, which it keeps while other
   * keys are pressed; empty when it opened at rest.
   */
  terms: readonly ExpressionTerm[];
  /**
   * Whether the panel takes the focus: `false` once opened with a pointer, which gives the focus
   * back to the page, so that Enter stays `=`.
   */
  takesFocus: boolean;
}
