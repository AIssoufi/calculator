import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { pressKeys } from '../../../calculator/testUtils';
import { EXPLANATION_TITLE_ID, NO_BREAK_SPACE } from '../../constants';
import { ExplanationContent } from './ExplanationContent';

/** Gives the terms of the expression above the result once the keys are pressed. */
const getTerms = (keys: string) => pressKeys(keys).expression.terms;

/** Gives the texts of the steps, in their order. */
const getSteps = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map(step => step.textContent.replaceAll(/\s/g, ' '));

describe('ExplanationContent', () => {
  it('explains the result of the visitor with the steps of their calculation', () => {
    render(<ExplanationContent terms={getTerms('2+3*4=')} />);

    expect(
      screen.getByRole('heading', { level: 2, name: `Pourquoi 20${NO_BREAK_SPACE}?` })
    ).toHaveAttribute('id', EXPLANATION_TITLE_ID);
    expect(
      screen.getByText(
        'Cette calculatrice calcule dans l’ordre où vous tapez, de gauche à droite, comme une calculatrice de poche.'
      )
    ).toBeVisible();
    expect(screen.getByText('Votre calcul : 2 + 3 × 4')).toBeVisible();
    expect(screen.getByRole('list').tagName).toBe('OL');
    expect(getSteps()).toEqual(['2 + 3 = 5', '5 × 4 = 20']);
    expect(screen.getByText(/^Une calculatrice scientifique/)).toHaveTextContent(
      'Une calculatrice scientifique commence par les × et les ÷ : elle afficherait 14.'
    );
  });

  it('shows two steps that are the same', () => {
    render(<ExplanationContent terms={getTerms('2+0+0*3=')} />);

    expect(getSteps()).toEqual(['2 + 0 = 2', '2 + 0 = 2', '2 × 3 = 6']);
  });

  it('shows the rule and its example without a prop', async () => {
    render(<ExplanationContent />);

    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(screen.getByRole('heading', { name: 'De gauche à droite' })).toBeVisible();
    expect(screen.getByText('Exemple : 2 + 3 × 4')).toBeVisible();
    expect(getSteps()).toEqual(['2 + 3 = 5', '5 × 4 = 20']);
  });

  it('calls « Fermer », whose element it gives', async () => {
    const onClose = vi.fn();
    const closeRef = { current: null };
    render(<ExplanationContent closeRef={closeRef} onClose={onClose} />);
    const button = screen.getByRole('button', { name: 'Fermer' });

    await userEvent.click(button);

    expect(onClose).toHaveBeenCalledOnce();
    expect(closeRef.current).toBe(button);
  });
});
