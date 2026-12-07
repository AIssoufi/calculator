import { lazy } from 'react';

/** The Settings panel, loaded on demand the first time it opens. */
export const LazySettingsPanel = lazy(() =>
  import('./SettingsPanel').then(module => ({ default: module.SettingsPanel }))
);
