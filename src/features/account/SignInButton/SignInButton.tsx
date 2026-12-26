import { useAppDispatch } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { getTexts } from '../../language/language';
import { signInOpened } from '../accountSlice';
import { SIGN_IN_ICON_SYMBOL } from '../constants';
import { ACCOUNT_TEXTS } from '../texts';
import './SignInButton.css';

/**
 * Renders « Se connecter » in the header, a chip with the `log-in` icon, first of the tools as the
 * Main mockup draws it: it opens the sign-in dialog. Must be rendered inside a react-redux
 * `<Provider>`.
 */
export function SignInButton() {
  const dispatch = useAppDispatch();

  const openSignIn = () => {
    dispatch(signInOpened());
  };

  return (
    <button
      type="button"
      className="e-chip sign-in-button"
      aria-haspopup="dialog"
      onClick={openSignIn}
    >
      <Icon symbol={SIGN_IN_ICON_SYMBOL} />
      {getTexts(ACCOUNT_TEXTS).signIn}
    </button>
  );
}
