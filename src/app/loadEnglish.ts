/**
 * Loads the English texts, a chunk of its own that a page in French does not run, and turns the
 * page to English (decision 0031). It never throws: when the chunk does not load, the page stays in
 * French, and the calculator works.
 *
 * @returns A promise that settles once the page can render, in English or in French.
 * @example loadEnglish().then(render)
 */
export const loadEnglish = (): Promise<void> =>
  import('./english').then(
    ({ speakEnglish }) => speakEnglish(),
    () => undefined
  );
