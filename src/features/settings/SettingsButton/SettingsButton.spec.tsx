import { screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import type { SettingsSection } from '../types';
import { SettingsButton } from './SettingsButton';

describe('SettingsButton', () => {
  it('opens the panel at the top as « Réglages », by default', async () => {
    const { store, user } = renderWithStore({ ui: <SettingsButton /> });
    const button = screen.getByRole('button', { name: 'Réglages' });

    await user.click(button);

    expect(store.getState().settings.openSection).toBe('effects');
    expect(button).toHaveAttribute('title', 'Réglages');
    expect(button).not.toHaveAttribute('aria-keyshortcuts');
    expect(button).toHaveClass('e-iconbtn', 'settings-button--effects');
  });

  it('opens the panel on the list of the shortcuts as « Raccourcis clavier »', async () => {
    const { store, user } = renderWithStore({ ui: <SettingsButton section="shortcuts" /> });
    const button = screen.getByRole('button', { name: 'Raccourcis clavier' });

    await user.click(button);

    expect(store.getState().settings.openSection).toBe('shortcuts');
  });

  it('names its shortcut ? in its tooltip, as the Main mockup does', () => {
    renderWithStore({ ui: <SettingsButton section="shortcuts" /> });
    const button = screen.getByRole('button', { name: 'Raccourcis clavier' });

    expect(button).toHaveAttribute('title', 'Raccourcis  ?');
    expect(button).toHaveAttribute('aria-keyshortcuts', '?');
    expect(button).toHaveClass('e-iconbtn', 'settings-button--shortcuts');
  });

  it.each(['effects', 'shortcuts'] as const)(
    'says that %s opens a dialog, and hides its icon',
    section => {
      renderWithStore({ ui: <SettingsButton section={section} /> });
      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('aria-haspopup', 'dialog');
      expect(button).toHaveAttribute('type', 'button');
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
  );

  it.each(['sound', '', 'toString'])(
    'shows « Réglages » for the unknown part %j, and opens nothing',
    async section => {
      const { store, user } = renderWithStore({
        ui: <SettingsButton section={section as unknown as SettingsSection} />
      });

      await user.click(screen.getByRole('button', { name: 'Réglages' }));

      expect(store.getState().settings.openSection).toBeNull();
    }
  );
});
