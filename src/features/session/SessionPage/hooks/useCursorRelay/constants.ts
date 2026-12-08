/**
 * The body of the calculator, whose box the cursors of a session measure from: the same body on
 * every screen, so that screens of different sizes agree (decision 0016).
 */
export const CALCULATOR_BODY_SELECTOR = '.e-calc';

/** Kinds of pointer that hover over the calculator, and so have a cursor: not a finger. */
export const HOVERING_POINTER_TYPES: readonly string[] = ['mouse', 'pen'];
