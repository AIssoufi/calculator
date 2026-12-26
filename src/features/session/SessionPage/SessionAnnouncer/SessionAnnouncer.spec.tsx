import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { applySessionState } from '../../../calculator/calculatorSlice';
import { stateAfter } from '../../client/testUtils';
import { READ_ONLY_ANNOUNCEMENT } from './constants';
import { SessionAnnouncer } from './SessionAnnouncer';

describe('SessionAnnouncer', () => {
  it('renders an empty live region, hidden from sight, before any result', () => {
    renderWithStore({ ui: <SessionAnnouncer /> });

    const region = screen.getByRole('status');

    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveClass('visually-hidden');
  });

  it('says the result that the session sends, then nothing while the next number is typed', () => {
    const { store } = renderWithStore({ ui: <SessionAnnouncer /> });

    act(() => {
      store.dispatch(applySessionState(stateAfter(['digit-6', 'operator-*', 'digit-7', 'equals'])));
    });

    expect(screen.getByRole('status')).toHaveTextContent('42');

    act(() => {
      store.dispatch(
        applySessionState(stateAfter(['digit-6', 'operator-*', 'digit-7', 'equals', 'digit-1']))
      );
    });

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says an error', () => {
    const { store } = renderWithStore({ ui: <SessionAnnouncer /> });

    act(() => {
      store.dispatch(applySessionState(stateAfter(['digit-1', 'operator-/', 'digit-0', 'equals'])));
    });

    expect(screen.getByRole('status')).toHaveTextContent('Erreur');
  });

  it('says that it is read-only, then a result, without repeating nor erasing the first', async () => {
    const { store } = renderWithStore({ ui: <SessionAnnouncer isReadOnly /> });
    const region = screen.getByRole('status');

    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveAttribute('aria-atomic', 'false');

    const sentence = await screen.findByText(READ_ONLY_ANNOUNCEMENT);

    act(() => {
      store.dispatch(applySessionState(stateAfter(['digit-6', 'operator-*', 'digit-7', 'equals'])));
    });

    expect([...region.children].map(child => child.textContent)).toEqual([
      READ_ONLY_ANNOUNCEMENT,
      '42'
    ]);
    expect(region.firstChild).toBe(sentence);
  });
});
