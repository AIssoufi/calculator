/**
 * Id of the pointer of the mouse, as Chromium numbers it, and the one pointer jsdom takes as
 * active: its `setPointerCapture` throws a `NotFoundError` for any other id, such as the 0 of a
 * test event that gives none. A drag in a test presses with this pointer.
 */
export const MOUSE_POINTER_ID = 1;
