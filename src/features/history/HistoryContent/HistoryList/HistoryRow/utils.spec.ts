import { getPinButtonClassName, getRowClassName } from './utils';

describe('getRowClassName', () => {
  it('marks a selected row', () => {
    expect(getRowClassName(true)).toBe('e-hist-item history-row is-selected');
  });

  it('leaves a row unmarked while not selected, or without a value', () => {
    expect(getRowClassName(false)).toBe('e-hist-item history-row');
    expect(getRowClassName()).toBe('e-hist-item history-row');
  });
});

describe('getPinButtonClassName', () => {
  it('marks the button of a pinned row', () => {
    expect(getPinButtonClassName(true)).toBe(
      'e-iconbtn e-iconbtn--ghost history-row__pin is-pinned'
    );
  });

  it('leaves the button unmarked for a row not pinned, or without a value', () => {
    expect(getPinButtonClassName(false)).toBe('e-iconbtn e-iconbtn--ghost history-row__pin');
    expect(getPinButtonClassName()).toBe('e-iconbtn e-iconbtn--ghost history-row__pin');
  });
});
