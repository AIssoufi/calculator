import { ENGLISH_TRANSLATIONS } from '../../app/english';
import { reloadPage } from '../history/actions';
import { setLanguage } from '../language/language';
import { showUnavailableToast } from './actions';

describe('showUnavailableToast', () => {
  it('shows an error whose action, « Recharger », reloads the page', () => {
    expect(showUnavailableToast('Partage indisponible').payload).toMatchObject({
      message: 'Partage indisponible',
      tone: 'error',
      action: { label: 'Recharger', dispatched: reloadPage() }
    });
  });

  it('writes its action in the language of the app', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(showUnavailableToast('Sharing unavailable').payload.action?.label).toBe('Reload');
  });
});
