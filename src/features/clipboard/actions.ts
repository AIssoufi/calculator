import { createAction } from '@reduxjs/toolkit';

import type { CopiedText } from './types';

/**
 * Copies a text, such as the result of a row of the history or a link of the Share dialog: a
 * listener of the store writes it to the clipboard, during the press that asked for it, then shows
 * its toast, or « Copie impossible » when the browser refuses.
 */
export const copyText = createAction<CopiedText>('clipboard/copyText');
