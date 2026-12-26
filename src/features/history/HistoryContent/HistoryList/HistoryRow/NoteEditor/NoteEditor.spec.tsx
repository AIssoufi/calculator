import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ENGLISH_TRANSLATIONS } from '../../../../../../app/english';
import { setLanguage } from '../../../../../language/language';
import { NoteEditor } from './NoteEditor';

/** Renders the field with spies, and gives them with the field. */
const setup = (note?: string) => {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  const user = userEvent.setup();

  render(<NoteEditor note={note} onSave={onSave} onCancel={onCancel} />);

  return { onSave, onCancel, user, field: screen.getByRole('textbox', { name: 'Note du calcul' }) };
};

describe('NoteEditor', () => {
  it('takes the focus, starting from the note of the row', () => {
    const { field } = setup('TVA facture');

    expect(field).toHaveFocus();
    expect(field).toHaveValue('TVA facture');
    expect(field).toHaveAttribute('placeholder', 'Ex. TVA facture, courses…');
    expect(field).toHaveAttribute('maxLength', '60');
  });

  it('saves the text typed with Enter', async () => {
    const { field, onSave, user } = setup();

    await user.type(field, 'Courses{Enter}');

    expect(onSave).toHaveBeenCalledExactlyOnceWith('Courses');
  });

  it('saves the text typed with « OK »', async () => {
    const { field, onSave, user } = setup('TVA');

    await user.type(field, ' Dupont');
    await user.click(screen.getByRole('button', { name: 'OK' }));

    expect(onSave).toHaveBeenCalledExactlyOnceWith('TVA Dupont');
  });

  it('closes without saving on Escape, which goes no further', () => {
    const { field, onSave, onCancel } = setup('TVA');
    const outerKeyDown = vi.fn();
    document.addEventListener('keydown', outerKeyDown);

    const isNotCancelled = fireEvent.keyDown(field, { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
    expect(isNotCancelled).toBe(false);
    expect(outerKeyDown).not.toHaveBeenCalled();
    document.removeEventListener('keydown', outerKeyDown);
  });

  it('lets other keys type, and renders without a note or handlers', async () => {
    const user = userEvent.setup();
    render(<NoteEditor />);
    const field = screen.getByRole('textbox', { name: 'Note du calcul' });

    await user.type(field, 'a{Escape}{Enter}');
    await user.click(screen.getByRole('button', { name: 'OK' }));

    expect(field).toHaveValue('a');
  });

  it('reads the label, the placeholder and the button in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    render(<NoteEditor />);

    expect(screen.getByRole('textbox', { name: 'Calculation note' })).toHaveAttribute(
      'placeholder',
      'E.g. invoice VAT, groceries…'
    );
    expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
  });
});
