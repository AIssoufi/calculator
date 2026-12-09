import { MAX_NAME_LENGTH } from '../../session/constants';
import { DISPLAY_NAME_MAX_LENGTH } from './constants';
import { cleanDisplayName, getDisplayNameChange, isDeletionConfirmed } from './utils';

/** A first name of 35 characters, which « Mon compte » kept before it took 30 at most (#310). */
const OLD_LONG_NAME = 'Marie-Bernadette Anne-Charlotte Lou';

describe('DISPLAY_NAME_MAX_LENGTH', () => {
  it('allows as many characters as a session accepts', () => {
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(MAX_NAME_LENGTH);
  });
});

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

  it('keeps 30 characters at most, an emoji counting as one', () => {
    expect(cleanDisplayName('a'.repeat(31))).toBe('a'.repeat(30));
    expect(cleanDisplayName('a'.repeat(30))).toBe('a'.repeat(30));
    expect(cleanDisplayName('a'.repeat(29))).toBe('a'.repeat(29));
    expect(cleanDisplayName('🙂'.repeat(31))).toBe('🙂'.repeat(30));
  });

  it('drops a space left at the end by the cut', () => {
    expect(cleanDisplayName(`${'a'.repeat(29)} b`)).toBe('a'.repeat(29));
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

  it('keeps a first name longer than 30 characters whole while it is left untouched', () => {
    expect(getDisplayNameChange({ typed: OLD_LONG_NAME, current: OLD_LONG_NAME })).toBeNull();
  });

  it('cuts a first name longer than 30 characters once it is changed', () => {
    expect(getDisplayNameChange({ typed: `${OLD_LONG_NAME}u`, current: OLD_LONG_NAME })).toBe(
      'Marie-Bernadette Anne-Charlott'
    );
    expect(getDisplayNameChange({ typed: ` ${OLD_LONG_NAME}`, current: OLD_LONG_NAME })).toBe(
      'Marie-Bernadette Anne-Charlott'
    );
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
