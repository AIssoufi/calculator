import { render, screen } from '@testing-library/react';

import { KeyGrid } from '../../../calculator/Calculator/KeyPad/KeyGrid';
import type { KeyLights } from '../../client/types';
import { KeyLightsProvider } from './KeyLightsProvider';

const SARAH = { type: 'peer', color: 'peer-1', initial: 'S' } as const;

/** Gives the identifiers of the keys that have a class, in reading order. */
const getKeysWith = (className: string) =>
  screen
    .getAllByRole('button')
    .filter(key => key.classList.contains(className))
    .map(key => key.dataset.keyId);

describe('KeyLightsProvider', () => {
  it('renders nothing without props', () => {
    const { container } = render(<KeyLightsProvider />);

    expect(container).toBeEmptyDOMElement();
  });

  it('lights no key by default', () => {
    render(
      <KeyLightsProvider>
        <KeyGrid />
      </KeyLightsProvider>
    );

    expect(getKeysWith('is-peer')).toEqual([]);
    expect(getKeysWith('is-refused')).toEqual([]);
  });

  it('lights the keys given, the clear key and the operators included, then puts them out', () => {
    const lights: KeyLights = {
      clear: SARAH,
      'operator-+': { type: 'peer', color: 'peer-2', initial: null },
      'digit-7': { type: 'refused' }
    };
    const { rerender } = render(
      <KeyLightsProvider lights={lights}>
        <KeyGrid />
      </KeyLightsProvider>
    );

    expect(getKeysWith('is-peer')).toEqual(['clear', 'operator-+']);
    expect(getKeysWith('is-refused')).toEqual(['digit-7']);

    rerender(
      <KeyLightsProvider lights={{}}>
        <KeyGrid />
      </KeyLightsProvider>
    );

    expect(getKeysWith('is-peer')).toEqual([]);
    expect(getKeysWith('is-refused')).toEqual([]);
  });

  it('keeps the light of a key whose state or label changes, which it shows at once', () => {
    const lights: KeyLights = { clear: SARAH, 'operator-+': SARAH };
    const { rerender } = render(
      <KeyLightsProvider lights={lights}>
        <KeyGrid />
      </KeyLightsProvider>
    );
    const plus = screen.getByRole('button', { name: 'Plus' });

    rerender(
      <KeyLightsProvider lights={lights}>
        <KeyGrid canClearEntry armedOperator="+" />
      </KeyLightsProvider>
    );

    const clearKey = screen.getByRole('button', { name: 'C, effacer la saisie' });

    expect(clearKey).toHaveClass('is-peer');
    expect(clearKey).toHaveTextContent('CS');
    expect(plus).toHaveClass('is-armed', 'is-peer');
    expect(plus).toHaveAttribute('aria-pressed', 'true');
    expect(plus).toHaveTextContent('+S');
  });

  it('lights an inactive key too, for a guest who only watches', () => {
    render(
      <KeyLightsProvider lights={{ 'digit-7': SARAH }}>
        <KeyGrid areKeysInactive />
      </KeyLightsProvider>
    );

    const seven = screen.getByRole('button', { name: '7' });

    expect(seven).toHaveClass('is-peer');
    expect(seven).toHaveAttribute('aria-disabled', 'true');
  });
});
