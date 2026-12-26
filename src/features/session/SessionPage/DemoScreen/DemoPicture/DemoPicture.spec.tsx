import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PANEL_LAYOUT_QUERY } from '../../../../history/constants';
import { HOVER_QUERY } from '../../constants';
import { stubMediaQueries } from '../testUtils';
import { DemoPicture } from './DemoPicture';

/** The picture, which screen readers do not see. */
const getPicture = (container: HTMLElement) =>
  container.querySelector('.demo-picture') as HTMLElement;

describe('DemoPicture', () => {
  beforeEach(() => {
    stubMediaQueries([]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows by default the start: an empty calculator, and who shares it', () => {
    const { container } = render(<DemoPicture />);

    expect(container.querySelector('.e-screen__result')).toHaveTextContent('0');
    expect(container.querySelector('.key-author')).toBeNull();
    expect(container.querySelector('.is-peer')).toBeNull();
  });

  it('is hidden from screen readers and out of the reach of the keyboard', () => {
    const { container } = render(<DemoPicture />);

    expect(getPicture(container)).toHaveAttribute('aria-hidden', 'true');
    expect(getPicture(container).firstElementChild).toHaveAttribute('inert');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows what the people typed, the last key and who pressed it', () => {
    const { container } = render(<DemoPicture position={{ momentIndex: 1, step: 12 }} />);

    expect(container.querySelector('.e-screen__result')).toHaveTextContent('84');
    expect(container.querySelector('.key-author')).toHaveTextContent('Pythagore');
    expect(container.querySelector('.is-peer')).toHaveAttribute('data-key-id', 'equals');
  });

  it('puts the initial on the lit key where no cursor shows, and only there', () => {
    const position = { momentIndex: 1, step: 2 };
    const { container, unmount } = render(<DemoPicture position={position} isCalm />);

    expect(container.querySelector('.is-peer .e-key__peer-initial')).toHaveTextContent('P');
    unmount();
    stubMediaQueries([HOVER_QUERY]);

    const { container: hoverContainer } = render(<DemoPicture position={position} isCalm />);

    expect(hoverContainer.querySelector('.is-peer')).toHaveAttribute('data-key-id', 'digit-4');
    expect(hoverContainer.querySelector('.e-key__peer-initial')).toBeNull();
  });

  it('shows the history in place of the keys at the last moment only, without a panel', () => {
    const { container, rerender } = render(<DemoPicture position={{ momentIndex: 2, step: 6 }} />);

    expect(container.querySelector('.e-keys')).toBeInTheDocument();
    expect(container.querySelector('.demo-history')).toBeNull();

    rerender(<DemoPicture position={{ momentIndex: 3, step: 0 }} />);

    expect(container.querySelector('.e-keys')).toBeNull();
    expect(container.querySelectorAll('.e-calc .e-hist-item')).toHaveLength(2);
    expect(container.querySelector('.e-screen__result')).toHaveTextContent('21');
  });

  it('shows the history beside the calculator of a wide window, at every moment', () => {
    stubMediaQueries([PANEL_LAYOUT_QUERY]);

    const { container, rerender } = render(<DemoPicture />);

    expect(container.querySelector('.history-panel')).toHaveTextContent(/Aucun calcul/);

    rerender(<DemoPicture position={{ momentIndex: 3, step: 0 }} />);

    expect(container.querySelector('.e-keys')).toBeInTheDocument();
    expect(container.querySelector('.e-calc .e-hist-item')).toBeNull();
    expect(container.querySelectorAll('.is-highlighted .e-hist-item')).toHaveLength(2);
  });

  it('answers a press, and computes nothing', () => {
    const onPress = vi.fn();
    const { container, rerender } = render(<DemoPicture onPress={onPress} />);

    fireEvent.click(getPicture(container));

    expect(onPress).toHaveBeenCalledOnce();
    expect(container.querySelector('.e-screen__result')).toHaveTextContent('0');

    rerender(<DemoPicture />);
    expect(() => fireEvent.click(getPicture(container))).not.toThrow();
  });

  it('marks a picture that may not move', () => {
    const { container } = render(<DemoPicture isCalm />);

    expect(getPicture(container)).toHaveClass('is-calm');
  });
});
