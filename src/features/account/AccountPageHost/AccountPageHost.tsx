import { Footer } from '../../../app/App/Footer';
import { useAppDispatch } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { Effects } from '../../effects';
import { Toast } from '../../toast/Toast';
import { reportAccountUnavailable } from '../actions';
import { LazyAccountPage } from '../AccountPage';
import './AccountPageHost.css';

/**
 * Renders the page of `/compte` in place of the calculator: the dust of the particles, « Mon
 * compte » loaded on demand, the link to the source code and the toast of the page (Account
 * mockup). A page that fails to load says so with the toast « Compte indisponible · Recharger ».
 * Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountPageHost() {
  const dispatch = useAppDispatch();

  const reportFailure = () => {
    dispatch(reportAccountUnavailable());
  };

  return (
    <div className="account-app">
      <Effects />
      <LazyChunk chunk={LazyAccountPage} onError={reportFailure} />
      <Footer />
      <Toast />
    </div>
  );
}
