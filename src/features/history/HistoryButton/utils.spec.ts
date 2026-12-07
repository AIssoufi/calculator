import { getHistoryButtonClassName } from './utils';

describe('getHistoryButtonClassName', () => {
  it('lights the button while the history shows', () => {
    expect(getHistoryButtonClassName(true)).toBe('e-iconbtn is-active');
  });

  it('leaves the button unlit while the history is hidden, or without a value', () => {
    expect(getHistoryButtonClassName(false)).toBe('e-iconbtn');
    expect(getHistoryButtonClassName()).toBe('e-iconbtn');
  });
});
