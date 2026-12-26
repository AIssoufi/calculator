/** Texts of the header and of the footer of the page. */
export interface AppTexts {
  /** Title of the page, the visible label of the logo; also the title of the tab in English. */
  title: string;
  /** Name of the tools of the header, as in the Main mockup. */
  tools: string;
  /** Text of the link to the presentation of the project, which is in English. */
  presentation: string;
  /** Text of the link to the repository (design system README, « Navigation et actions sensibles »). */
  sourceCode: string;
  /** Text of the link to the author: who made the app, and nothing more about them (#416). */
  author: string;
}

/** Texts of the header and of the footer in French; `index.html` holds the title of the tab. */
export const APP_TEXTS: Readonly<AppTexts> = Object.freeze({
  title: 'Calculatrice',
  tools: 'Outils',
  presentation: 'Présentation du projet (en anglais)',
  sourceCode: 'Code source',
  author: 'Par Issoufi Adam'
});
