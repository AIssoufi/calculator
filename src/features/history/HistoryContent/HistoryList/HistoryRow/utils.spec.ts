import { TEST_AUTHOR } from '../../../testUtils';
import {
  getExpressionClassName,
  getPinButtonClassName,
  getRowClassName,
  getSessionAuthorName
} from './utils';

describe('getRowClassName', () => {
  it('marks a selected row, and a row held open', () => {
    expect(getRowClassName({ isSelected: true })).toBe('e-hist-item history-row is-selected');
    expect(getRowClassName({ isHeld: true })).toBe('e-hist-item history-row is-held');
    expect(getRowClassName({ isSelected: true, isHeld: true })).toBe(
      'e-hist-item history-row is-selected is-held'
    );
  });

  it('dims a row whose change waits for the server', () => {
    expect(getRowClassName({ isPending: true })).toBe('e-hist-item history-row is-pending');
    expect(getRowClassName({ isSelected: true, isPending: true })).toBe(
      'e-hist-item history-row is-selected is-pending'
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

describe('getExpressionClassName', () => {
  it('lines up the initial of the author of a calculation of a shared session', () => {
    expect(getExpressionClassName(TEST_AUTHOR)).toBe(
      'e-hist-item__expr history-row__expr--authored'
    );
  });

  it('keeps the expression of the design system without author', () => {
    expect(getExpressionClassName()).toBe('e-hist-item__expr');
    expect(getExpressionClassName(null)).toBe('e-hist-item__expr');
  });
});

describe('getSessionAuthorName', () => {
  const names = { 'entry-1': 'Sarah' };

  it('gives the first name kept for an entry of the session', () => {
    expect(getSessionAuthorName({ names, id: 'entry-1' })).toBe('Sarah');
  });

  it.each([
    ['an entry without a first name', { names, id: 'entry-2' }],
    ['no identifier', { names }],
    ['no first names', { id: 'entry-1' }],
    ['null first names', { names: null, id: 'entry-1' }],
    ['an identifier that every record inherits', { names, id: 'constructor' }],
    ['an empty first name', { names: { 'entry-1': '' }, id: 'entry-1' }]
  ])('gives null for %s', (_case, params) => {
    expect(getSessionAuthorName(params)).toBeNull();
  });
});
