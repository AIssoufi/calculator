import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { LazySettingsPanel } from '../SettingsPanel';
import { reportSettingsUnavailable, selectOpenSettingsSection } from '../settingsSlice';

/**
 * Renders the Settings panel while it is open, from its code loaded on demand the first time. A
 * panel that fails to load, offline or after a deploy, closes, and the toast « Réglages
 * indisponibles · Recharger » says so: the browser keeps the failure of a module until the page
 * reloads (journal J83). Must be rendered inside a react-redux `<Provider>`.
 */
export function SettingsPanelHost() {
  const dispatch = useAppDispatch();
  const openSection = useAppSelector(selectOpenSettingsSection);

  if (openSection === null) {
    return null;
  }

  const reportFailure = () => {
    dispatch(reportSettingsUnavailable());
  };

  return <LazyChunk chunk={LazySettingsPanel} onError={reportFailure} />;
}
