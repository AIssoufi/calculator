import shareReducer, { closeShareDialog, openShareDialog, selectSharedEntryId } from './shareSlice';

/** Reads the identifier that the dialog shares, after some actions from a page that just opened. */
const reduce = (...actions: Parameters<typeof shareReducer>[1][]) => {
  const state = actions.reduce(shareReducer, shareReducer(undefined, { type: 'init' }));

  return selectSharedEntryId({ share: state });
};

describe('shareSlice', () => {
  it('starts closed', () => {
    expect(reduce()).toBeNull();
  });

  it('opens the dialog on an entry of the history, and on another one after', () => {
    expect(reduce(openShareDialog('entry-1'))).toBe('entry-1');
    expect(reduce(openShareDialog('entry-1'), openShareDialog('entry-2'))).toBe('entry-2');
  });

  it('closes the dialog', () => {
    expect(reduce(openShareDialog('entry-1'), closeShareDialog())).toBeNull();
  });

  it.each([
    ['an empty identifier', ''],
    ['no identifier', undefined],
    ['a number', 12]
  ])('ignores %s', (_case, id) => {
    expect(reduce(openShareDialog(id as string))).toBeNull();
    expect(reduce(openShareDialog('entry-1'), openShareDialog(id as string))).toBe('entry-1');
  });
});
