/** Parameters of {@link isBackdropPoint}. */
interface IsBackdropPointParams {
  /** The dialog. */
  dialog: Element;
  /** What the pointer is on, the `target` of its event. */
  target: EventTarget | null;
  /** Horizontal place of the pointer in the window, in CSS pixels. */
  clientX: number;
  /** Vertical place of the pointer in the window, in CSS pixels. */
  clientY: number;
}

/**
 * Tells whether the pointer is on the backdrop of a modal dialog: the browser gives the dialog
 * itself as the target of a press there, at a place outside its box.
 *
 * @returns Whether the pointer is on the backdrop, rather than on the dialog or its content; `false`
 *   for a place that is not a number.
 * @example isBackdropPoint({ dialog, target: dialog, clientX: 20, clientY: 300 }) // true
 */
export const isBackdropPoint = ({
  dialog,
  target,
  clientX,
  clientY
}: IsBackdropPointParams): boolean => {
  const isOnDialog = target === dialog;
  const isReadablePoint = Number.isFinite(clientX) && Number.isFinite(clientY);
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  const isInsideBox = clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;

  return isOnDialog && isReadablePoint && !isInsideBox;
};
