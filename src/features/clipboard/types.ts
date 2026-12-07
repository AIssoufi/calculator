/** The clipboard of the browser, as far as the app uses it: it only writes texts. */
export type ClipboardWriter = Pick<Clipboard, 'writeText'>;

/** A text to copy, and the toast that says it is copied. */
export interface CopiedText {
  /** Text to write to the clipboard, such as `1250,75` or a link. */
  text: string;
  /** Toast once the text is copied, such as « Copié » or « Lien copié ». */
  message: string;
}
