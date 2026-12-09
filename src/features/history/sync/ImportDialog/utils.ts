/** How many calculations and notes the import offers, or added. */
export interface ImportTextCounts {
  /** Calculations. */
  entryCount: number;
  /** Calculations with a note. */
  noteCount: number;
}

/** A count that cannot go below zero nor be a fraction, whatever it was given. */
const toCount = (value: number) => (Number.isFinite(value) ? Math.max(Math.floor(value), 0) : 0);

/** Parameters of {@link countNoun}. */
interface CountNounParams {
  /** The count, whole and not negative. */
  count: number;
  /** The noun in the singular, which takes an « s » in the plural. */
  noun: string;
}

/**
 * Writes a count with its noun, in the singular for one: « 1 calcul », « 12 calculs ».
 *
 * @returns The count and its noun.
 */
const countNoun = ({ count, noun }: CountNounParams) =>
  count === 1 ? `1 ${noun}` : `${count} ${noun}s`;

/**
 * Writes the calculations and the notes: « 12 calculs et 3 notes », or the calculations alone when
 * none has a note.
 */
const describeCounts = ({ entryCount, noteCount }: ImportTextCounts) => {
  const entries = countNoun({ count: toCount(entryCount), noun: 'calcul' });
  const notes = toCount(noteCount);

  return notes === 0 ? entries : `${entries} et ${countNoun({ count: notes, noun: 'note' })}`;
};

/** Tells whether the counts name a single thing, one calculation without a note. */
const isSingle = ({ entryCount, noteCount }: ImportTextCounts) =>
  toCount(entryCount) === 1 && toCount(noteCount) === 0;

/**
 * Gives the question of the import (Import mockup), in the singular for a single calculation.
 *
 * @param counts - How many calculations and notes the import offers.
 * @returns The question.
 * @example
 * describeImportOffer({ entryCount: 12, noteCount: 3 });
 * // '12 calculs et 3 notes sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
 */
export const describeImportOffer = (counts: ImportTextCounts): string =>
  isSingle(counts)
    ? "1 calcul est enregistré sur cet appareil. L'ajouter à votre compte ?"
    : `${describeCounts(counts)} sont enregistrés sur cet appareil. Les ajouter à votre compte ?`;

/**
 * Gives the line under the calculations shown, for those it does not show: « et 9 autres ».
 *
 * @param count - How many calculations the dialog does not show.
 * @returns The line, or `null` when it shows them all.
 * @example describeOtherEntries(1); // 'et 1 autre'
 */
export const describeOtherEntries = (count: number): string | null => {
  const others = toCount(count);

  if (others === 0) {
    return null;
  }

  return others === 1 ? 'et 1 autre' : `et ${others} autres`;
};

/**
 * Gives the note under the buttons (Import mockup), in the singular for a single calculation.
 *
 * @param entryCount - How many calculations the import offers.
 * @returns The note.
 */
export const describeKeptOnDevice = (entryCount: number): string =>
  toCount(entryCount) === 1
    ? "Sans import, ce calcul reste sur cet appareil et n'est pas effacé."
    : 'Sans import, ces calculs restent sur cet appareil et ne sont pas effacés.';

/**
 * Gives the line of the import that runs (Import mockup): « Import de 12 calculs… ».
 *
 * @param entryCount - How many calculations the import adds.
 * @returns The line.
 */
export const describeImportBusy = (entryCount: number): string =>
  toCount(entryCount) === 1 ? "Import d'un calcul…" : `Import de ${toCount(entryCount)} calculs…`;

/** The banner of the import done: its first sentence, in bold, then the second. */
export interface ImportDoneText {
  /** What was imported: « 12 calculs et 3 notes importés. » */
  lead: string;
  /** Where it is now: « Ils sont maintenant sur tous vos appareils. » */
  rest: string;
}

/** What the import added, and whether it waits to reach the account. */
export interface ImportDoneCounts extends ImportTextCounts {
  /** Whether a calculation it added has not reached the server yet. @default false */
  isPending?: boolean;
}

/**
 * Gives the banner of the import done (Import mockup), in the singular for a single calculation,
 * and a banner of its own when the account held them all already. While a calculation it added
 * waits for the server, offline or after an error, the banner says that it is on the account and
 * reaches the other devices as soon as possible (#318).
 *
 * @param counts - How many calculations and notes the import added, and whether they wait.
 * @returns The two sentences of the banner.
 * @example
 * describeImportDone({ entryCount: 12, noteCount: 3 });
 * // { lead: '12 calculs et 3 notes importés.', rest: 'Ils sont maintenant sur tous vos appareils.' }
 * describeImportDone({ entryCount: 12, noteCount: 0, isPending: true });
 * // { lead: '12 calculs ajoutés à votre compte.',
 * //   rest: 'Ils rejoindront vos autres appareils dès que possible.' }
 */
export const describeImportDone = (counts: ImportDoneCounts): ImportDoneText => {
  if (toCount(counts.entryCount) === 0) {
    return { lead: 'Aucun calcul importé.', rest: 'Votre compte les avait déjà.' };
  }

  if (counts.isPending) {
    return isSingle(counts)
      ? {
          lead: '1 calcul ajouté à votre compte.',
          rest: 'Il rejoindra vos autres appareils dès que possible.'
        }
      : {
          lead: `${describeCounts(counts)} ajoutés à votre compte.`,
          rest: 'Ils rejoindront vos autres appareils dès que possible.'
        };
  }

  if (isSingle(counts)) {
    return { lead: '1 calcul importé.', rest: 'Il est maintenant sur tous vos appareils.' };
  }

  return {
    lead: `${describeCounts(counts)} importés.`,
    rest: 'Ils sont maintenant sur tous vos appareils.'
  };
};

/** What {@link getWelcome} reads of the user. */
export interface WelcomeUser {
  /** The first name shown in the shared sessions. */
  displayName?: string;
  /** The full name that Google or GitHub gave. */
  name?: string;
}

/**
 * Gives the title of the import (Import mockup): « Bienvenue, Adam », with the first name of the
 * user, else the full name, else « Bienvenue » alone.
 *
 * @param user - The signed-in user.
 * @returns The title.
 * @example getWelcome({ displayName: 'Adam', name: 'Adam Issoufi' }); // 'Bienvenue, Adam'
 */
export const getWelcome = (user: WelcomeUser): string => {
  const name = [user.displayName, user.name].map(text => text?.trim() ?? '').find(Boolean);

  return name ? `Bienvenue, ${name}` : 'Bienvenue';
};
