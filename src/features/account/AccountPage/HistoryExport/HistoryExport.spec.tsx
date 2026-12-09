import { fireEvent, screen } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { HistoryExport } from './HistoryExport';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('HistoryExport', () => {
  it('links to the export in the time zone of the browser, saved under its file name', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      ...new Intl.DateTimeFormat().resolvedOptions(),
      timeZone: 'Europe/Paris'
    });
    renderWithStore({ ui: <HistoryExport /> });

    const link = screen.getByRole('link', { name: 'Exporter mon historique (CSV)' });

    expect(link).toHaveAttribute('href', '/api/history/export?tz=Europe%2FParis');
    expect(link).toHaveAttribute('download', 'historique-calculatrice.csv');
    expect(link).toHaveClass('e-btn');
  });

  it('says the download started as soon as it is pressed, without the name of the file (#363)', () => {
    const { store } = renderWithStore({ ui: <HistoryExport /> });
    const link = screen.getByRole('link', { name: 'Exporter mon historique (CSV)' });

    // jsdom cannot follow a download: the test keeps the press alone.
    link.addEventListener('click', event => event.preventDefault());
    fireEvent.click(link);

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Téléchargement lancé',
      tone: 'success'
    });
  });
});
