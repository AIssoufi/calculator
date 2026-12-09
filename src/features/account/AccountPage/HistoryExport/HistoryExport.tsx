import { useAppDispatch } from '../../../../app/hooks';
import { Icon } from '../../../../components/Icon';
import { HISTORY_EXPORT_FILE_NAME } from '../../../history/constants';
import { showToast } from '../../../toast/toastSlice';
import { DOWNLOAD_ICON_PATH, EXPORT_LABEL, EXPORT_STARTED_TOAST } from './constants';
import { getExportUrl, readTimeZone } from './utils';
import '../../../../styles/buttons.css';

/**
 * Renders « Exporter mon historique (CSV) » on « Mon compte » (Account mockup): a link to the
 * export of the Worker, in the time zone of the browser, which the browser saves under
 * `historique-calculatrice.csv` without a `blob:` address. As soon as it is pressed, the toast
 * « Téléchargement lancé : historique-calculatrice.csv » says the download started: the page cannot
 * tell when it ends. Must be rendered inside a react-redux `<Provider>`.
 */
export function HistoryExport() {
  const dispatch = useAppDispatch();

  const announce = () => {
    dispatch(showToast({ message: EXPORT_STARTED_TOAST }));
  };

  return (
    <a
      className="e-btn"
      href={getExportUrl(readTimeZone())}
      download={HISTORY_EXPORT_FILE_NAME}
      onClick={announce}
    >
      <Icon path={DOWNLOAD_ICON_PATH} />
      {EXPORT_LABEL}
    </a>
  );
}
