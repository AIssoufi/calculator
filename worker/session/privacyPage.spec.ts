import frenchHtml from '../../confidentialite.html?raw';
import englishHtml from '../../privacy.html?raw';
import { CLOSED_SESSION_KEPT_MS } from './constants';

const HOUR_MS = 60 * 60_000;
const KEPT_HOURS = CLOSED_SESSION_KEPT_MS / HOUR_MS;

/** A section of the privacy policy: the id of its title, then its content. */
const SECTION_PATTERN = /<section\b[^>]*aria-labelledby="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g;

/** The date of the last change, in the form that a program reads. */
const DATE_PATTERN = /<time datetime="([^"]+)">/g;

/** The links of a page, their address in the first group. */
const LINK_PATTERN = /<a\b[^>]*href="([^"]+)"/g;

/** The two pages, with what differs between their languages in the section on the sessions. */
const PAGES = [
  {
    language: 'French',
    html: frenchHtml,
    sectionId: 'calculer-a-plusieurs',
    // A duration, in digits, with its unit: « 24 heures ».
    durationPattern: /\d+\s+(?:secondes?|minutes?|heures?|jours?|semaines?|mois|ans?)/g,
    keptDuration: `${KEPT_HOURS} heures`,
    nothingKeptPattern: /Rien n'est conservé/
  },
  {
    language: 'English',
    html: englishHtml,
    sectionId: 'calculating-together',
    durationPattern: /\d+\s+(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?)/g,
    keptDuration: `${KEPT_HOURS} hours`,
    nothingKeptPattern: /Nothing is kept/
  }
];

/** The text of an extract of a page, on one line as a browser shows it. */
const toText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The sections of a page, in order. */
const readSections = (html: string) =>
  [...html.matchAll(SECTION_PATTERN)].map(([, id, content]) => ({ id, text: toText(content) }));

/** What a pattern captures in a page, in order. */
const readAll = ({ html, pattern }: { html: string; pattern: RegExp }) =>
  [...html.matchAll(pattern)].map(([, value]) => value);

describe.each(PAGES)(
  'the privacy policy in $language, on an ended session',
  ({ html, sectionId, durationPattern, keptDuration, nothingKeptPattern }) => {
    const section = readSections(html).find(({ id }) => id === sectionId)?.text ?? '';

    it('gives the time that the code keeps it, and no other duration', () => {
      expect(section.match(durationPattern)).toEqual([keptDuration]);
    });

    it('never says again that nothing is kept', () => {
      expect(section).not.toBe('');
      expect(section).not.toMatch(nothingKeptPattern);
    });
  }
);

describe('the privacy policy in both languages', () => {
  it('has as many sections, with the same figures in each', () => {
    const readFigures = (html: string) =>
      readSections(html).map(({ text }) => text.match(/\d+/g) ?? []);

    expect(readSections(frenchHtml)).toHaveLength(7);
    expect(readFigures(englishHtml)).toEqual(readFigures(frenchHtml));
  });

  it('gives the same date of last change, once', () => {
    const frenchDates = readAll({ html: frenchHtml, pattern: DATE_PATTERN });

    expect(frenchDates).toHaveLength(1);
    expect(readAll({ html: englishHtml, pattern: DATE_PATTERN })).toEqual(frenchDates);
  });

  it('has the same links in the same order, but for the one to the other language', () => {
    const frenchLinks = readAll({ html: frenchHtml, pattern: LINK_PATTERN });

    expect(frenchLinks).toContain('/privacy');
    expect(readAll({ html: englishHtml, pattern: LINK_PATTERN })).toEqual(
      frenchLinks.map(href => (href === '/privacy' ? '/confidentialite' : href))
    );
  });
});
