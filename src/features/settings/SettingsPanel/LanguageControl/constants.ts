import type { Language } from '../../../language/types';
import type { SegmentedSettingOption } from '../SegmentedSetting';

/**
 * The languages of the app, each written in its own language on a page in any other, so that a
 * person who does not read the page still finds theirs. Each declares its language, for the voice
 * of a screen reader.
 */
export const LANGUAGE_OPTIONS: readonly SegmentedSettingOption<Language>[] = Object.freeze([
  { value: 'fr', label: 'Français', lang: 'fr' },
  { value: 'en', label: 'English', lang: 'en' }
]);
