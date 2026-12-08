import { describe, expect, it } from 'vitest';

import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import { ANONYMOUS_INVITATION_TITLE } from './constants';
import { describeParticipants, getInvitationTitle } from './utils';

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
