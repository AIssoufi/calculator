import { createAction, type PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import type { SettingsSection } from './types';
import { isSettingsSection } from './utils';

/** State of the settings slice: which part of the Settings panel shows, if it is open. */
export interface SettingsSliceState {
  /** The part the panel opened on; `null` while it is closed. */
  openSection: SettingsSection | null;
}

/** The part of the state of the store that the selectors of the settings slice read. */
interface SettingsRootState {
  /** State of this slice, under the key the store gives it. */
  settings: SettingsSliceState;
}

/** State of a page that just opened: the panel is closed. */
const INITIAL_STATE: SettingsSliceState = { openSection: null };

/**
 * Redux slice of the Settings panel (T6, Settings mockup): « Réglages » opens it at the top,
 * « Raccourcis clavier » and `?` on the list of the shortcuts, and « Fermer », Escape, a press
 * beside it or a drag of its sheet downwards close it.
 */
export const settingsSlice = createPlainSlice({
  name: 'settings',
  initialState: INITIAL_STATE,
  reducers: {
    /** Opens the panel on one of its parts; any other value is ignored. */
    openSettingsPanel: (state, action: PayloadAction<SettingsSection>) =>
      isSettingsSection(action.payload)
        ? mergeState({ state, changes: { openSection: action.payload } })
        : state,
    /** Closes the panel. */
    closeSettingsPanel: () => INITIAL_STATE
  }
});

export const { openSettingsPanel, closeSettingsPanel } = settingsSlice.actions;

/**
 * Tells that the Settings panel failed to load, offline or after a deploy: a listener of the store
 * closes it and says so with a toast that offers to reload the page.
 */
export const reportSettingsUnavailable = createAction('settings/reportUnavailable');

/**
 * Selects the part of the Settings panel that shows.
 *
 * @param state - Root state of the store.
 * @returns The part the panel opened on, or `null` while it is closed.
 */
export const selectOpenSettingsSection = (state: SettingsRootState): SettingsSection | null =>
  state.settings.openSection;

/** Reducer of the settings slice, which the store holds under the `settings` key. */
export default settingsSlice.reducer;
