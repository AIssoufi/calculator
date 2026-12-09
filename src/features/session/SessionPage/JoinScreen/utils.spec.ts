import { describe, expect, it } from 'vitest';

import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import { MAX_NAME_LENGTH } from '../../constants';
import { ANONYMOUS_INVITATION_TITLE } from './constants';
import { describeParticipants, getInvitationTitle, proposeAccountName } from './utils';

describe('getInvitationTitle', () => {
  it('names the host', () => {
    expect(getInvitationTitle('Adam')).toBe('Adam vous invite à calculer ensemble');
  });

  it.each([
    ['no host', null],
    ['an empty first name', '']
  ])('gives the title without a name for %s', (_, hostName) => {
    expect(getInvitationTitle(hostName)).toBe(ANONYMOUS_INVITATION_TITLE);
  });
});

describe('describeParticipants', () => {
  it('says the words of the mockup for two participants', () => {
    expect(describeParticipants([HOST, buildParticipant()])).toBe(
      'Adam et Sarah sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.'
    );
  });

  it('lists three participants', () => {
    expect(describeParticipants([HOST, buildParticipant(), OWN])).toBe(
      'Adam, Sarah et Karim sont déjà dans la session. Vous verrez leurs curseurs et ils verront vos touches.'
    );
  });

  it('speaks in the singular for one participant', () => {
    expect(describeParticipants([HOST])).toBe(
      'Adam est déjà dans la session. Vous verrez son curseur et vos touches apparaîtront sur son écran.'
    );
  });

  it('says nothing without a participant', () => {
    expect(describeParticipants([])).toBe('');
  });
});

describe('proposeAccountName', () => {
  it('proposes the first name of the account', () => {
    expect(proposeAccountName('Karim')).toBe('Karim');
  });

  it('cleans the spaces, tabs and line breaks', () => {
    expect(proposeAccountName('  Karim \t\n  Ben  ')).toBe('Karim Ben');
  });

  it.each([
    ['one below the length a session accepts', MAX_NAME_LENGTH - 1],
    ['the length a session accepts', MAX_NAME_LENGTH]
  ])('keeps a first name of %s', (_, length) => {
    expect(proposeAccountName('K'.repeat(length))).toBe('K'.repeat(length));
  });

  it('cuts a longer first name to the length a session accepts', () => {
    expect(proposeAccountName('K'.repeat(MAX_NAME_LENGTH + 1))).toBe('K'.repeat(MAX_NAME_LENGTH));
  });

  it('counts the characters, not the halves of an emoji', () => {
    const name = '🙂'.repeat(MAX_NAME_LENGTH + 1);

    expect(proposeAccountName(name)).toBe('🙂'.repeat(MAX_NAME_LENGTH));
  });

  it('leaves no space at the end of a cut first name', () => {
    const name = `${'K'.repeat(MAX_NAME_LENGTH - 1)} Ben`;

    expect(proposeAccountName(name)).toBe('K'.repeat(MAX_NAME_LENGTH - 1));
  });

  it.each([
    ['an empty text', ''],
    ['spaces alone', '   '],
    ['a control character', 'Ka\u0007rim'],
    ['nothing', undefined],
    ['null', null],
    ['a number', 42],
    ['an object', { displayName: 'Karim' }]
  ])('proposes nothing for %s', (_, accountName) => {
    expect(proposeAccountName(accountName)).toBe('');
  });
});
