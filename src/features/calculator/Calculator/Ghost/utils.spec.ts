import { getGhostText } from './utils';

describe('getGhostText', () => {
  it.each(['150', '7', '0,5', '12345', '-0'])('repeats the result %j', result => {
    expect(getGhostText(result)).toBe(result);
  });

  it('stays empty at 0, the screen at rest', () => {
    expect(getGhostText('0')).toBe('');
  });

  it.each(['123456', 'Erreur', '1,52415787502e+16'])(
    'stays empty beyond 5 characters: %j',
    result => {
      expect(getGhostText(result)).toBe('');
    }
  );

  it('counts the narrow space of the thousands as one character', () => {
    expect(getGhostText('1\u202F250')).toBe('1\u202F250');
  });

  it.each([undefined, null, 150, ''])('stays empty for %j', result => {
    expect(getGhostText(result)).toBe('');
  });
});
