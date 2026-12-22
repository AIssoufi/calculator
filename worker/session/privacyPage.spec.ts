import privacyHtml from '../../confidentialite.html?raw';
import { CLOSED_SESSION_KEPT_MS } from './constants';

const HOUR_MS = 60 * 60_000;

/** The section « Calculer à plusieurs » of the privacy policy, whose title carries this id. */
const SESSION_SECTION_PATTERN =
  /<section\b[^>]*aria-labelledby="calculer-a-plusieurs"[^>]*>([\s\S]*?)<\/section>/;

/** A duration, in digits, with its unit: « 24 heures ». */
const DURATION_PATTERN = /\d+\s+(?:secondes?|minutes?|heures?|jours?|semaines?|mois|ans?)/g;

/** The text of the section, on one line as a browser shows it; empty when the page lacks it. */
const readSessionSection = (html: string) =>
  (html.match(SESSION_SECTION_PATTERN)?.[1] ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

describe('the privacy policy, on an ended session', () => {
  const section = readSessionSection(privacyHtml);

  it('gives the time that the code keeps it, and no other duration', () => {
    expect(section.match(DURATION_PATTERN)).toEqual([`${CLOSED_SESSION_KEPT_MS / HOUR_MS} heures`]);
  });

  it('never says again that nothing is kept', () => {
    expect(section).not.toMatch(/Rien n'est conservé/);
  });
});
