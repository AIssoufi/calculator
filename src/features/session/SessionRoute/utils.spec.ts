import { describe, expect, it } from 'vitest';

import { isSessionPath } from './utils';

describe('isSessionPath', () => {
  it('tells an invitation link', () => {
    expect(isSessionPath('/s/q7Hk2Lm9Xa4TbN8vRc3PwE')).toBe(true);
  });

  it('tells an invitation link whatever its identifier, which the session page checks', () => {
    expect(isSessionPath('/s/abc')).toBe(true);
  });

  it.each([
    ['the root', '/'],
    ['the prefix alone', '/s/'],
    ['a path under the identifier', '/s/abc/def'],
    ['a trailing slash', '/s/abc/'],
    ['the WebSocket of a session', '/session/abc'],
    ['a path that ends with /s/<id>', '/x/s/abc'],
    ['an empty path', '']
  ])('tells %s apart', (_, pathname) => {
    expect(isSessionPath(pathname)).toBe(false);
  });
});
