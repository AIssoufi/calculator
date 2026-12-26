import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';

import { pressAllClear, pressClearEntry, pressDigit } from '../../../calculatorSlice';
import { KeyGrid } from './KeyGrid';

const KEY_COUNT = 19;

describe('KeyGrid', () => {
  it('renders the 19 keys without props, and a press does nothing', () => {
    render(<KeyGrid />);

    expect(screen.getAllByRole('button')).toHaveLength(KEY_COUNT);
    expect(() => fireEvent.click(screen.getByRole('button', { name: '7' }))).not.toThrow();
  });

  it('gives the action of the key that is pressed', () => {
    const onPress = vi.fn();
    const { rerender } = render(<KeyGrid onPress={onPress} />);

    fireEvent.click(screen.getByRole('button', { name: '7' }));
    fireEvent.click(screen.getByRole('button', { name: 'AC, tout effacer' }));
    rerender(<KeyGrid onPress={onPress} canClearEntry />);
    fireEvent.click(screen.getByRole('button', { name: 'C, effacer la saisie' }));

    expect(onPress.mock.calls).toEqual([[pressDigit('7')], [pressAllClear()], [pressClearEntry()]]);
  });

  it('arms the key of the operator that waits, and no other', () => {
    render(<KeyGrid armedOperator="/" />);

    expect(screen.getByRole('button', { name: 'Diviser' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Plus' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('listens to the keyboard of the page only with its shortcuts', () => {
    const onPress = vi.fn();
    const { rerender } = render(<KeyGrid onPress={onPress} />);

    fireEvent.keyDown(document.body, { key: '7' });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onPress).not.toHaveBeenCalled();

    rerender(<KeyGrid onPress={onPress} hasShortcuts />);
    fireEvent.keyDown(document.body, { key: '7' });
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('makes the 19 keys inactive, their shortcuts too', () => {
    const onPress = vi.fn();
    render(<KeyGrid onPress={onPress} hasShortcuts areKeysInactive />);
    const keys = screen.getAllByRole('button');

    keys.forEach(key => fireEvent.click(key));
    fireEvent.keyDown(document.body, { key: '7' });
    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(keys.filter(key => key.getAttribute('aria-disabled') === 'true')).toHaveLength(
      KEY_COUNT
    );
    expect(onPress).not.toHaveBeenCalled();
  });
});
