import { createAction } from '@reduxjs/toolkit';

import type { ScreenPoint } from './types';

/**
 * Copies the result of the screen, as a click on it or Ctrl C (⌘C on a Mac) asks (`Display`
 * guideline): a listener of the store copies it as a spreadsheet reads it back, such as `1250,75`
 * (Q45), and the effects play a small cyan burst from the point given, or from the result. An
 * error copies nothing. Its type sits outside `calculator/`, so that a copy is not a key: it leaves
 * the chip « Ajouter une note » under the result.
 */
export const copyResult = createAction<ScreenPoint | undefined>('screen/copyResult');
