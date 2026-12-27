import { screen } from '@testing-library/react';

import { useAppSelector } from '../../../../app/hooks';
import { prepareLazyChunk, renderWithStore } from '../../../../app/testUtils';
import { selectLanguage } from '../../../language/languageSlice';
import { LanguageControl } from './LanguageControl';

prepareLazyChunk(() => import('../../../../app/english'));

/** Renders the control inside a parent that the language redraws, as the app does. */
function RedrawnControl() {
  useAppSelector(selectLanguage);

  return <LanguageControl />;
}

describe('LanguageControl', () => {
  const { lang } = document.documentElement;
  const { title } = document;

  afterEach(() => {
    document.documentElement.lang = lang;
    document.title = title;
  });

  it('offers each language in its own language, the one of the page pressed', () => {
    renderWithStore({ ui: <LanguageControl /> });

    expect(screen.getByRole('group', { name: 'Langue' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map(segment => segment.textContent)).toEqual([
      'Français',
      'English'
    ]);
    expect(screen.getByRole('button', { name: 'Français', pressed: true })).toHaveAttribute(
      'lang',
      'fr'
    );
    expect(screen.getByRole('button', { name: 'English', pressed: false })).toHaveAttribute(
      'lang',
      'en'
    );
  });

  it('turns the page to English and back from the keyboard, and keeps the focus', async () => {
    const { storage, user } = renderWithStore({ ui: <RedrawnControl /> });

    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');

    const english = await screen.findByRole('button', { name: 'English', pressed: true });

    expect(english).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(storage.items.get('calculator.language')).toBe('en');

    await user.tab({ shift: true });
    await user.keyboard(' ');

    expect(await screen.findByRole('button', { name: 'Français', pressed: true })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Langue' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'fr');
    expect(storage.items.get('calculator.language')).toBe('fr');
  });
});
