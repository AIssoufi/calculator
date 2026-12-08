/** What a button of the page does: open the solo calculator, open it with the history, or try again. */
export type ErrorActionKind = 'solo' | 'history' | 'retry';

/** A button of the page. */
export interface ErrorAction {
  /** Its label. */
  label: string;
  /** What it does. */
  kind: ErrorActionKind;
}

/** What the page says for one reason, and the two buttons it offers. */
export interface ErrorContent {
  /** The heading. */
  title: string;
  /** The text under it. */
  text: string;
  /** The amber button. */
  primary: ErrorAction;
  /** The button under it. */
  secondary: ErrorAction;
}
