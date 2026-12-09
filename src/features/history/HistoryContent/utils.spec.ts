import { createTestEntry } from '../testUtils';
import { getSyncDisplay, isEntryHidden } from './utils';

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

describe('getSyncDisplay', () => {
  it('shows nothing of the sync for a visitor', () => {
    expect(getSyncDisplay({ view: null, hasHistory: false })).toEqual({
      isLoading: false,
      showsPillRow: false,
      failure: null
    });
  });

  it('loads with skeletons a history of the account never loaded, while the device holds none', () => {
    expect(
      getSyncDisplay({
        view: { status: 'syncing', pendingIds: [], hasLoaded: false },
        hasHistory: false
      })
    ).toEqual({ isLoading: true, showsPillRow: false, failure: null });
  });

  it('shows the pill under the title once loaded, or while calculations show', () => {
    expect(
      getSyncDisplay({
        view: { status: 'syncing', pendingIds: [], hasLoaded: true },
        hasHistory: false
      })
    ).toEqual({ isLoading: false, showsPillRow: true, failure: null });
    expect(
      getSyncDisplay({
        view: { status: 'syncing', pendingIds: [], hasLoaded: false },
        hasHistory: true
      })
    ).toEqual({ isLoading: false, showsPillRow: true, failure: null });
    expect(
      getSyncDisplay({
        view: { status: 'offline', pendingIds: [], hasLoaded: false },
        hasHistory: false
      })
    ).toEqual({ isLoading: false, showsPillRow: true, failure: null });
  });

  it('says a first load that failed while the history shows nothing, without the pill', () => {
    expect(
      getSyncDisplay({
        view: { status: 'failed', pendingIds: [], hasLoaded: false },
        hasHistory: false
      })
    ).toEqual({ isLoading: false, showsPillRow: false, failure: 'load' });
  });

  it('says a sync that failed once the history shows calculations, or loaded once', () => {
    expect(
      getSyncDisplay({
        view: { status: 'failed', pendingIds: [], hasLoaded: false },
        hasHistory: true
      })
    ).toEqual({ isLoading: false, showsPillRow: false, failure: 'sync' });
    expect(
      getSyncDisplay({
        view: { status: 'failed', pendingIds: ['a'], hasLoaded: true },
        hasHistory: false
      }).failure
    ).toBe('sync');
  });
});
