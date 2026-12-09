import { useEffect, useId } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Avatar } from '../../../components/Avatar';
import { Icon } from '../../../components/Icon';
import { selectAccountUser } from '../accountSlice';
import { signOutRequested } from '../actions';
import { HOME_PATH } from '../constants';
import { SIGN_OUT_ICON_PATH } from '../lazyConstants';
import { ACCOUNT_PAGE_TEXTS, ACCOUNT_PAGE_TITLE, BACK_ICON_PATH } from './constants';
import { describeAccount } from '../utils/user';
import { AccountDeletion } from './AccountDeletion';
import { DisplayNameField } from './DisplayNameField';
import { HistoryExport } from './HistoryExport';
import { SettingsSyncSwitch } from './SettingsSyncSwitch';
import '../../../styles/banners.css';
import '../../../styles/buttons.css';
import './AccountPage.css';

/**
 * Renders « Mon compte » (Account mockup), at `/compte`: « Retour à la calculatrice », the avatar,
 * the name and « adam@issoufi.fr · connecté avec Google », the first name shown in the sessions,
 * « Synchroniser aussi les réglages », « Exporter mon historique (CSV) » and « Se déconnecter »,
 * then « Supprimer mon compte ». The figures and the state of the sync wait for the designer (#328).
 * Renders nothing until the Worker says who signed in, and names the tab « Mon compte » meanwhile.
 * Must be rendered inside a react-redux `<Provider>`.
 */
export function AccountPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectAccountUser);
  const nameId = useId();

  useEffect(() => {
    const previousTitle = document.title;

    document.title = ACCOUNT_PAGE_TITLE;

    return () => {
      document.title = previousTitle;
    };
  }, []);

  if (user === null) {
    return null;
  }

  const signOut = () => {
    dispatch(signOutRequested());
  };

  return (
    <main className="e-modal account" aria-labelledby={nameId}>
      <a className="account__back" href={HOME_PATH}>
        <Icon path={BACK_ICON_PATH} />
        {ACCOUNT_PAGE_TEXTS.back}
      </a>
      <div className="account__identity">
        <Avatar name={user.name} size="lg" isSelf isDecorative />
        <div className="account__who">
          <h1 id={nameId} className="account__name">
            {user.name}
          </h1>
          <p className="account__details">{describeAccount(user)}</p>
        </div>
      </div>
      <DisplayNameField displayName={user.displayName} />
      <SettingsSyncSwitch isOn={user.settings !== undefined} />
      <hr className="account__rule" />
      <div className="account__actions">
        <HistoryExport />
        <button type="button" className="e-btn" onClick={signOut}>
          <Icon path={SIGN_OUT_ICON_PATH} />
          {ACCOUNT_PAGE_TEXTS.signOut}
        </button>
      </div>
      <hr className="account__rule" />
      <AccountDeletion />
    </main>
  );
}
