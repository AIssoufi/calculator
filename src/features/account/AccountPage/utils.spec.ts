import { cleanDisplayName, getDisplayNameChange, isDeletionConfirmed } from './utils';

describe('cleanDisplayName', () => {
  it.each([
    ['Grace', 'Grace'],
    ['  Jean   Paul ', 'Jean Paul'],
    ['Ada\n\tLovelace', 'Ada Lovelace'],
    ['', ''],
    ['   ', '']
  ])('cleans %j to %j', (typed, cleaned) => {
    expect(cleanDisplayName(typed)).toBe(cleaned);
  });

  it('keeps 40 characters at most, an emoji counting as one', () => {
    expect(cleanDisplayName('a'.repeat(41))).toBe('a'.repeat(40));
    expect(cleanDisplayName('a'.repeat(40))).toBe('a'.repeat(40));
    expect(cleanDisplayName('🙂'.repeat(41))).toBe('🙂'.repeat(40));
  });

  it('drops a space left at the end by the cut', () => {
    expect(cleanDisplayName(`${'a'.repeat(39)} b`)).toBe('a'.repeat(39));
  });
});

describe('getDisplayNameChange', () => {
  it('sends a new first name, cleaned', () => {
    expect(getDisplayNameChange({ typed: ' Grace ', current: 'Ada' })).toBe('Grace');
  });

  it.each([
    ['Ada', 'Ada'],
    [' Ada ', 'Ada'],
    ['', 'Ada'],
    ['   ', 'Ada']
  ])('sends nothing for %j while the first name is %j', (typed, current) => {
    expect(getDisplayNameChange({ typed, current })).toBeNull();
  });

  it('tells capitals apart', () => {
    expect(getDisplayNameChange({ typed: 'ada', current: 'Ada' })).toBe('ada');
  });
});

describe('isDeletionConfirmed', () => {
  it.each(['SUPPRIMER', 'supprimer', ' Supprimer ', 'SUPPRIMER\n'])('accepts %j', typed => {
    expect(isDeletionConfirmed(typed)).toBe(true);
  });

  it.each(['', 'SUPPRIME', 'SUPPRIMERR', 'S U P P R I M E R', 'DELETE', 'supprimé'])(
    'refuses %j',
    typed => {
      expect(isDeletionConfirmed(typed)).toBe(false);
    }
  );
});
