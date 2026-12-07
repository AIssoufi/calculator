import { getPinButtonClassName, getRowClassName } from './utils';

describe('getRowClassName', () => {
  it('marks a selected row, and a row held open', () => {
    expect(getRowClassName({ isSelected: true })).toBe('e-hist-item history-row is-selected');
    expect(getRowClassName({ isHeld: true })).toBe('e-hist-item history-row is-held');
    expect(getRowClassName({ isSelected: true, isHeld: true })).toBe(
      'e-hist-item history-row is-selected is-held'
    );
  });

  it('leaves a row unmarked while neither, or without a value', () => {
    expect(getRowClassName({ isSelected: false, isHeld: false })).toBe('e-hist-item history-row');
    expect(getRowClassName({})).toBe('e-hist-item history-row');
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
