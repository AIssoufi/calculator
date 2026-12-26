import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Key } from './Key';
import { KeyPartsContext } from './KeyPartsContext';
import type { KeyButtonProps } from './types';

const getKey = (name: string) => screen.getByRole('button', { name });

describe('Key', () => {
  it('is a native button that does not submit a form', () => {
    render(<Key label="7" />);

    expect(getKey('7')).toHaveAttribute('type', 'button');
  });

  it('calls onPress when it is clicked', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Key label="7" onPress={onPress} />);

    await user.click(getKey('7'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each(['{Enter}', ' '])('is pressed with %j once it has the focus', async key => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Key label="7" onPress={onPress} />);

    await user.tab();
    await user.keyboard(key);

    expect(getKey('7')).toHaveFocus();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('gives the focus back to the page after a pointer click', async () => {
    const user = userEvent.setup();
    render(<Key label="7" />);

    await user.click(getKey('7'));

    expect(getKey('7')).not.toHaveFocus();
  });

  it('is named by name rather than by its symbol, which it still shows', () => {
    render(<Key label="×" name="Multiplier" family="op" />);

    expect(getKey('Multiplier')).toHaveTextContent('×');
  });

  it('is named by its label when it has no name', () => {
    render(<Key label="7" />);

    expect(getKey('7')).not.toHaveAttribute('aria-label');
  });

  it('is pressed, and shows it, while a shortcut key is held', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Key label="=" name="Égal" family="eq" shortcuts={['=', 'Enter']} onPress={onPress} />);

    await user.keyboard('{Enter>}');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(getKey('Égal')).toHaveClass('e-key e-key--eq is-pressed');

    await user.keyboard('{/Enter}');

    expect(getKey('Égal')).not.toHaveClass('is-pressed');
  });

  it('is not pressed by a key that is not one of its shortcuts', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Key label="7" shortcuts={['7']} onPress={onPress} />);

    await user.keyboard('8');

    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows an operator armed, and tells screen readers that it is pressed', () => {
    render(<Key label="+" name="Plus" family="op" isArmed />);

    expect(getKey('Plus')).toHaveClass('e-key e-key--op is-armed');
    expect(getKey('Plus')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Plus', pressed: true })).toBe(getKey('Plus'));
  });

  it('keeps an operator that is not armed a toggle button, not pressed', () => {
    render(<Key label="+" name="Plus" family="op" />);

    expect(getKey('Plus')).not.toHaveClass('is-armed');
    expect(getKey('Plus')).toHaveAttribute('aria-pressed', 'false');
  });

  it.each(['digit', 'fn', 'eq'] as const)(
    'keeps a %s key a plain button, with no pressed state, even armed',
    family => {
      render(<Key label="7" family={family} isArmed />);

      expect(getKey('7')).not.toHaveAttribute('aria-pressed');
    }
  );

  it('spans two columns when it is wide', () => {
    render(<Key label="0" isWide />);

    expect(getKey('0')).toHaveClass('e-key e-key--digit e-key--wide');
  });

  it('carries its identifier, from which the effects start', () => {
    render(<Key label="7" keyId="digit-7" />);

    expect(getKey('7')).toHaveAttribute('data-key-id', 'digit-7');
  });

  it('has no identifier when none is given', () => {
    render(<Key label="7" />);

    expect(getKey('7')).not.toHaveAttribute('data-key-id');
  });

  it('does nothing, without throwing, when it is pressed without onPress', () => {
    render(<Key label="7" shortcuts={['7']} />);

    expect(() => fireEvent.click(getKey('7'))).not.toThrow();
    expect(() => fireEvent.keyDown(document.body, { key: '7' })).not.toThrow();
  });

  it('renders an empty digit key that does nothing when pressed with no props', () => {
    render(<Key />);
    const key = screen.getByRole('button');

    expect(key).toBeEmptyDOMElement();
    expect(key).toHaveClass('e-key e-key--digit', { exact: true });
    expect(key).not.toHaveAttribute('aria-pressed');
    expect(() => fireEvent.click(key)).not.toThrow();
  });

  describe('inactive', () => {
    it('does nothing on a click, on Enter or on its shortcut, and never shows pressed', async () => {
      const user = userEvent.setup();
      const onPress = vi.fn();
      render(<Key label="7" shortcuts={['7']} onPress={onPress} isInactive />);

      await user.click(getKey('7'));
      await user.tab();
      await user.keyboard('{Enter} {7>}');

      expect(onPress).not.toHaveBeenCalled();
      expect(getKey('7')).not.toHaveClass('is-pressed');
    });

    it('reads as disabled, but stays in the order of Tab', async () => {
      const user = userEvent.setup();
      render(<Key label="7" isInactive />);

      await user.tab();

      expect(getKey('7')).toHaveFocus();
      expect(getKey('7')).toHaveAttribute('aria-disabled', 'true');
      expect(getKey('7')).not.toHaveAttribute('disabled');
    });

    it('keeps the pressed state of an armed operator for screen readers, without its look', () => {
      render(<Key label="+" name="Plus" family="op" isArmed isInactive />);

      expect(getKey('Plus')).toHaveAttribute('aria-pressed', 'true');
      expect(getKey('Plus')).not.toHaveClass('is-armed');
    });

    it('keeps the focus and works again once active', async () => {
      const user = userEvent.setup();
      const onPress = vi.fn();
      const { rerender } = render(<Key label="7" onPress={onPress} isInactive />);

      await user.tab();
      rerender(<Key label="7" onPress={onPress} />);
      await user.keyboard('{Enter}');

      expect(getKey('7')).toHaveFocus();
      expect(getKey('7')).not.toHaveAttribute('aria-disabled');
      expect(onPress).toHaveBeenCalledOnce();
    });
  });

  describe('drawn with the button of KeyPartsContext', () => {
    /** A button that marks itself, as a session does to light a key. */
    const MarkedButton = ({ children, ...props }: KeyButtonProps) => (
      <button type="button" {...props} data-marked="">
        {children}!
      </button>
    );

    it('gives it the name, the state, the identifier and the label of the key', () => {
      render(
        <KeyPartsContext value={{ Button: MarkedButton }}>
          <Key label="+" name="Plus" family="op" isArmed keyId="operator-+" />
        </KeyPartsContext>
      );

      expect(getKey('Plus')).toHaveAttribute('data-marked');
      expect(getKey('Plus')).toHaveTextContent('+!');
      expect(getKey('Plus')).toHaveClass('e-key e-key--op is-armed', { exact: true });
      expect(getKey('Plus')).toHaveAttribute('aria-pressed', 'true');
      expect(getKey('Plus')).toHaveAttribute('data-key-id', 'operator-+');
    });

    it('answers a press as a plain key does', async () => {
      const user = userEvent.setup();
      const onPress = vi.fn();
      render(
        <KeyPartsContext value={{ Button: MarkedButton }}>
          <Key label="7" onPress={onPress} />
        </KeyPartsContext>
      );

      await user.click(getKey('7!'));

      expect(onPress).toHaveBeenCalledOnce();
      expect(getKey('7!')).not.toHaveFocus();
    });
  });
});
