import { describe, expect, it } from 'vitest';

import {
  describeImportBusy,
  describeImportDone,
  describeImportOffer,
  describeKeptOnDevice,
  describeOtherEntries,
  getWelcome
} from './utils';

describe('describeImportOffer', () => {
  it('asks with the texts of the mockup', () => {
    expect(describeImportOffer({ entryCount: 12, noteCount: 3 })).toBe(
      '12 calculs et 3 notes sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
  });

  it('leaves the notes out when none has one, and writes a single note in the singular', () => {
    expect(describeImportOffer({ entryCount: 2, noteCount: 0 })).toBe(
      '2 calculs sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
    expect(describeImportOffer({ entryCount: 2, noteCount: 1 })).toBe(
      '2 calculs et 1 note sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
  });

  it('asks in the singular for a single calculation without a note', () => {
    expect(describeImportOffer({ entryCount: 1, noteCount: 0 })).toBe(
      "1 calcul est enregistré sur cet appareil. L'ajouter à votre compte ?"
    );
    expect(describeImportOffer({ entryCount: 1, noteCount: 1 })).toBe(
      '1 calcul et 1 note sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
  });

  it('counts a bad value as none, and a fraction as its whole part', () => {
    expect(describeImportOffer({ entryCount: Number.NaN, noteCount: -2 })).toBe(
      '0 calculs sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
    expect(describeImportOffer({ entryCount: 2.7, noteCount: Infinity })).toBe(
      '2 calculs sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
    );
  });
});

describe('describeOtherEntries', () => {
  it('counts the calculations the dialog does not show', () => {
    expect(describeOtherEntries(9)).toBe('et 9 autres');
    expect(describeOtherEntries(1)).toBe('et 1 autre');
  });

  it('gives no line once the dialog shows them all, or for a bad value', () => {
    expect(describeOtherEntries(0)).toBeNull();
    expect(describeOtherEntries(-3)).toBeNull();
    expect(describeOtherEntries(Number.NaN)).toBeNull();
  });
});

describe('describeKeptOnDevice', () => {
  it('says the calculations stay on the device, in the singular for one', () => {
    expect(describeKeptOnDevice(12)).toBe(
      'Sans import, ces calculs restent sur cet appareil et ne sont pas effacés.'
    );
    expect(describeKeptOnDevice(1)).toBe(
      "Sans import, ce calcul reste sur cet appareil et n'est pas effacé."
    );
    expect(describeKeptOnDevice(Number.NaN)).toBe(
      'Sans import, ces calculs restent sur cet appareil et ne sont pas effacés.'
    );
  });
});

describe('describeImportBusy', () => {
  it('counts the calculations the import adds', () => {
    expect(describeImportBusy(12)).toBe('Import de 12 calculs…');
    expect(describeImportBusy(1)).toBe("Import d'un calcul…");
    expect(describeImportBusy(-1)).toBe('Import de 0 calculs…');
  });
});

describe('describeImportDone', () => {
  it('writes the banner of the mockup', () => {
    expect(describeImportDone({ entryCount: 12, noteCount: 3 })).toEqual({
      lead: '12 calculs et 3 notes importés.',
      rest: 'Ils sont maintenant sur tous vos appareils.'
    });
  });

  it('writes a single calculation in the singular, and leaves out the notes when none has one', () => {
    expect(describeImportDone({ entryCount: 1, noteCount: 0 })).toEqual({
      lead: '1 calcul importé.',
      rest: 'Il est maintenant sur tous vos appareils.'
    });
    expect(describeImportDone({ entryCount: 3, noteCount: 0 }).lead).toBe('3 calculs importés.');
  });

  it('says the account held them all already when the import added none', () => {
    expect(describeImportDone({ entryCount: 0, noteCount: 0 })).toEqual({
      lead: 'Aucun calcul importé.',
      rest: 'Votre compte les avait déjà.'
    });
    expect(describeImportDone({ entryCount: Number.NaN, noteCount: 2 }).lead).toBe(
      'Aucun calcul importé.'
    );
  });

  it('says that the calculations reach the other devices later while they wait for the server', () => {
    expect(describeImportDone({ entryCount: 12, noteCount: 0, isPending: true })).toEqual({
      lead: '12 calculs ajoutés à votre compte.',
      rest: 'Ils rejoindront vos autres appareils dès que possible.'
    });
    expect(describeImportDone({ entryCount: 12, noteCount: 3, isPending: true }).lead).toBe(
      '12 calculs et 3 notes ajoutés à votre compte.'
    );
    expect(describeImportDone({ entryCount: 1, noteCount: 0, isPending: true })).toEqual({
      lead: '1 calcul ajouté à votre compte.',
      rest: 'Il rejoindra vos autres appareils dès que possible.'
    });
    expect(describeImportDone({ entryCount: 0, noteCount: 0, isPending: true }).lead).toBe(
      'Aucun calcul importé.'
    );
    expect(describeImportDone({ entryCount: 2, noteCount: 0, isPending: false }).lead).toBe(
      '2 calculs importés.'
    );
  });
});

describe('getWelcome', () => {
  it('welcomes the user by the first name of the sessions', () => {
    expect(getWelcome({ displayName: 'Adam', name: 'Adam Issoufi' })).toBe('Bienvenue, Adam');
  });

  it('falls back on the full name, then on the welcome alone', () => {
    expect(getWelcome({ displayName: '  ', name: 'Adam Issoufi' })).toBe('Bienvenue, Adam Issoufi');
    expect(getWelcome({ displayName: '', name: '' })).toBe('Bienvenue');
    expect(getWelcome({})).toBe('Bienvenue');
  });
});
