import { render, screen } from '@testing-library/react';

import type { KeyLights } from '../../../client/types';
import { KeyLightsContext } from './KeyLightsContext';
import { LitKeyButton } from './LitKeyButton';

const SARAH = { type: 'peer', color: 'peer-1', initial: 'S' } as const;

/** Renders the button of « + », armed, among the lit keys given. */
const renderPlus = (lights: KeyLights) =>
  render(
    <KeyLightsContext value={lights}>
      <LitKeyButton data-key-id="operator-+" className="e-key e-key--op is-armed" aria-label="Plus">
        +
      </LitKeyButton>
    </KeyLightsContext>
  );

/** Gives the initial on the corner of a key, which screen readers do not see. */
const getInitial = () => screen.getByRole('button').querySelector('.e-key__peer-initial');

describe('LitKeyButton', () => {
  it('renders an empty button that submits nothing without props', () => {
    render(<LitKeyButton />);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button')).toBeEmptyDOMElement();
  });

  it('is the button of the key as it is while the key is out', () => {
    renderPlus({ 'operator--': SARAH });

    const plus = screen.getByRole('button', { name: 'Plus' });

    expect(plus).toHaveClass('e-key e-key--op is-armed', { exact: true });
    expect(plus).toHaveTextContent('+');
    expect(getInitial()).toBeNull();
  });

  it('takes the color and the initial of the participant who pressed it, over its state', () => {
    renderPlus({ 'operator-+': SARAH });

    const plus = screen.getByRole('button', { name: 'Plus' });

    expect(plus).toHaveClass('e-key e-key--op is-armed is-peer', { exact: true });
    expect(plus.style.getPropertyValue('--peer')).toBe('var(--peer-1)');
    expect(getInitial()).toHaveTextContent('S');
    expect(getInitial()).toHaveClass('is-peer-1');
  });

  it('shows no initial where a cursor names the participant', () => {
    renderPlus({ 'operator-+': { ...SARAH, initial: null } });

    expect(screen.getByRole('button', { name: 'Plus' })).toHaveClass('is-peer');
    expect(getInitial()).toBeNull();
  });

  it('glows red for a refused key, without color nor initial', () => {
    renderPlus({ 'operator-+': { type: 'refused' } });

    const plus = screen.getByRole('button', { name: 'Plus' });

    expect(plus).toHaveClass('is-refused');
    expect(plus).not.toHaveClass('is-peer');
    expect(plus.style.getPropertyValue('--peer')).toBe('');
    expect(getInitial()).toBeNull();
  });

  it('keeps the style that it is given', () => {
    render(
      <KeyLightsContext value={{ clear: SARAH }}>
        <LitKeyButton data-key-id="clear" style={{ order: 2 }} />
      </KeyLightsContext>
    );

    const { style } = screen.getByRole('button');

    expect(style.order).toBe('2');
    expect(style.getPropertyValue('--peer')).toBe('var(--peer-1)');
  });
});
