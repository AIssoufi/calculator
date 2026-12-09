import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import { renderWithStore } from '../../../../app/testUtils';
import { settingsSyncToggled } from '../../actions';
import { SettingsSyncSwitch } from './SettingsSyncSwitch';

/** Renders the switch in a store whose actions the test records. */
const renderSwitch = (isOn?: boolean) => {
  const store = setupStore();
  const dispatched = vi.spyOn(store, 'dispatch');
  const rendered = render(
    <Provider store={store}>
      <SettingsSyncSwitch isOn={isOn} />
    </Provider>
  );

  return { ...rendered, dispatched, user: userEvent.setup() };
};

describe('SettingsSyncSwitch', () => {
  it('names the switch with its label, and describes it with its hint', () => {
    renderSwitch(true);

    const toggle = screen.getByRole('switch', { name: 'Synchroniser aussi les réglages' });

    expect(toggle).toBeChecked();
    expect(toggle).toHaveAccessibleDescription('Effets identiques sur tous vos appareils.');
    expect(toggle).toHaveClass('e-switch');
  });

  it('turns the sync off when it is on, and on when it is off', async () => {
    const on = renderSwitch(true);

    await on.user.click(screen.getByRole('switch'));
    expect(on.dispatched).toHaveBeenCalledWith(settingsSyncToggled(false));
    on.unmount();

    const off = renderSwitch(false);

    await off.user.click(screen.getByRole('switch'));
    expect(off.dispatched).toHaveBeenCalledWith(settingsSyncToggled(true));
  });

  it('turns the switch from a press on its label or its hint, once', async () => {
    const { dispatched, user } = renderSwitch(false);

    await user.click(screen.getByText('Effets identiques sur tous vos appareils.'));
    await user.click(screen.getByText('Synchroniser aussi les réglages'));

    expect(dispatched.mock.calls.filter(([action]) => settingsSyncToggled.match(action))).toEqual([
      [settingsSyncToggled(true)],
      [settingsSyncToggled(true)]
    ]);
  });

  it('turns with the keyboard', async () => {
    const { dispatched, user } = renderSwitch(false);

    await user.tab();
    await user.keyboard(' ');

    expect(screen.getByRole('switch')).toHaveFocus();
    expect(dispatched).toHaveBeenCalledWith(settingsSyncToggled(true));
  });

  it('shows the sync off without props', () => {
    expect(() => renderWithStore({ ui: <SettingsSyncSwitch /> })).not.toThrow();
    expect(screen.getByRole('switch')).not.toBeChecked();
  });
});
