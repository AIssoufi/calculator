import { sessionChecked } from '../../account/accountSlice';
import {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  pinHistoryEntry,
  replaceHistoryEntries,
  saveHistoryNote,
  setSessionRecording,
  undoHistoryRemoval
} from '../historySlice';
import { isUserHistoryChange } from './actions';

describe('isUserHistoryChange', () => {
  it('takes each change the user makes to the history', () => {
    const changes = [
      addHistoryEntry({ expression: [], result: '12' }),
      saveHistoryNote({ id: 'a', note: 'TVA' }),
      pinHistoryEntry({ id: 'a', pinned: true }),
      deleteHistoryEntry('a'),
      clearHistory(),
      undoHistoryRemoval()
    ];

    expect(changes.map(action => isUserHistoryChange(action))).toEqual(changes.map(() => true));
  });

  it('leaves out the entries another tab or a sync wrote, and the other actions', () => {
    expect(isUserHistoryChange(replaceHistoryEntries([]))).toBe(false);
    expect(isUserHistoryChange(setSessionRecording(null))).toBe(false);
    expect(isUserHistoryChange(sessionChecked(null))).toBe(false);
    expect(isUserHistoryChange({ type: 'history/unknown' })).toBe(false);
  });

  it('leaves out what is no action', () => {
    expect(isUserHistoryChange(undefined)).toBe(false);
    expect(isUserHistoryChange(null)).toBe(false);
    expect(isUserHistoryChange('history/addHistoryEntry')).toBe(false);
    expect(isUserHistoryChange({})).toBe(false);
  });
});
