/** Texts of the shared sessions that the page shows before their code loads. */
export interface SessionTexts {
  /** Label of the button of the solo calculator that prepares a session (Main mockup). */
  start: string;
  /**
   * Toast once the code of the sessions fails to load, offline or after a deploy: the calculator
   * shows alone.
   */
  unavailableToast: string;
}

/** Texts of the shared sessions in French. */
export const SESSION_TEXTS: Readonly<SessionTexts> = Object.freeze({
  start: 'Calculer à plusieurs',
  unavailableToast: 'Session indisponible'
});
