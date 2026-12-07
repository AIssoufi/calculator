import { createTestEntry } from '../testUtils';
import { isEntryHidden } from './utils';

describe('isEntryHidden', () => {
  const found = [createTestEntry({ id: 'entry-1' }), createTestEntry({ id: 'entry-2' })];

  it('says a calculation the search finds is shown', () => {
    expect(isEntryHidden({ foundEntries: found, id: 'entry-2' })).toBe(false);
  });

  it('says a calculation the search leaves out is hidden', () => {
    expect(isEntryHidden({ foundEntries: found, id: 'entry-3' })).toBe(true);
    expect(isEntryHidden({ foundEntries: [], id: 'entry-1' })).toBe(true);
  });

  it('hides nothing without a calculation', () => {
    expect(isEntryHidden({ foundEntries: found, id: null })).toBe(false);
    expect(isEntryHidden({ foundEntries: [], id: null })).toBe(false);
  });

  it('compares the identifier exactly', () => {
    expect(isEntryHidden({ foundEntries: found, id: 'entry-' })).toBe(true);
    expect(isEntryHidden({ foundEntries: found, id: '' })).toBe(true);
  });
});
