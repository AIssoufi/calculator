import { ACCOUNT_TEXTS } from '../features/account/texts';
import { ENGLISH_ACCOUNT_TEXTS } from '../features/account/texts.en';
import { CALCULATOR_TEXTS, NUMBER_FORMAT } from '../features/calculator/texts';
import { ENGLISH_CALCULATOR_TEXTS, ENGLISH_NUMBER_FORMAT } from '../features/calculator/texts.en';
import { CLIPBOARD_TEXTS } from '../features/clipboard/texts';
import { ENGLISH_CLIPBOARD_TEXTS } from '../features/clipboard/texts.en';
import { HISTORY_TEXTS } from '../features/history/texts';
import { ENGLISH_HISTORY_TEXTS } from '../features/history/texts.en';
import { setLanguage, type Translations } from '../features/language/language';
import { SESSION_TEXTS } from '../features/session/texts';
import { ENGLISH_SESSION_TEXTS } from '../features/session/texts.en';
import { SETTINGS_TEXTS } from '../features/settings/texts';
import { ENGLISH_SETTINGS_TEXTS } from '../features/settings/texts.en';
import { SHARE_TEXTS } from '../features/share/texts';
import { ENGLISH_SHARE_TEXTS } from '../features/share/texts.en';
import { TOAST_TEXTS } from '../features/toast/texts';
import { ENGLISH_TOAST_TEXTS } from '../features/toast/texts.en';
import { APP_TEXTS } from './App/texts';
import { ENGLISH_APP_TEXTS } from './App/texts.en';

/**
 * Every text of the first script in English, found by its French texts. A feature that adds texts
 * to the first script adds its line here; its texts stay in files of its own.
 */
export const ENGLISH_TRANSLATIONS: Translations = new Map<object, object>([
  [ACCOUNT_TEXTS, ENGLISH_ACCOUNT_TEXTS],
  [APP_TEXTS, ENGLISH_APP_TEXTS],
  [CALCULATOR_TEXTS, ENGLISH_CALCULATOR_TEXTS],
  [CLIPBOARD_TEXTS, ENGLISH_CLIPBOARD_TEXTS],
  [HISTORY_TEXTS, ENGLISH_HISTORY_TEXTS],
  [NUMBER_FORMAT, ENGLISH_NUMBER_FORMAT],
  [SESSION_TEXTS, ENGLISH_SESSION_TEXTS],
  [SETTINGS_TEXTS, ENGLISH_SETTINGS_TEXTS],
  [SHARE_TEXTS, ENGLISH_SHARE_TEXTS],
  [TOAST_TEXTS, ENGLISH_TOAST_TEXTS]
]);

/**
 * Turns the page to English, whose HTML is in French: the texts and the numbers of the app, the
 * language that the page declares, which screen readers pronounce it in, and the title of its tab.
 * Call it before the first render, which it does not redraw.
 */
export const speakEnglish = (): void => {
  setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
  document.documentElement.lang = 'en';
  document.title = ENGLISH_APP_TEXTS.title;
};
