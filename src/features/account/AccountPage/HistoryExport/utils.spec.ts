import { getExportUrl, readTimeZone } from './utils';

describe('getExportUrl', () => {
  it('gives the export with the time zone of the browser', () => {
    expect(getExportUrl('Europe/Paris')).toBe('/api/history/export?tz=Europe%2FParis');
    expect(getExportUrl('America/Argentina/Buenos_Aires')).toBe(
      '/api/history/export?tz=America%2FArgentina%2FBuenos_Aires'
    );
  });

  it('trims the time zone, and encodes what an address cannot hold', () => {
    expect(getExportUrl('  UTC ')).toBe('/api/history/export?tz=UTC');
    expect(getExportUrl('Etc/GMT+3')).toBe('/api/history/export?tz=Etc%2FGMT%2B3');
    expect(getExportUrl('a&b=c')).toBe('/api/history/export?tz=a%26b%3Dc');
  });

  it('leaves the time zone out when there is none, so that the Worker writes UTC', () => {
    expect(getExportUrl('')).toBe('/api/history/export');
    expect(getExportUrl('   ')).toBe('/api/history/export');
    expect(getExportUrl(undefined as unknown as string)).toBe('/api/history/export');
    expect(getExportUrl(null as unknown as string)).toBe('/api/history/export');
    expect(getExportUrl(42 as unknown as string)).toBe('/api/history/export');
  });
});

describe('readTimeZone', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the time zone of the browser', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      ...new Intl.DateTimeFormat().resolvedOptions(),
      timeZone: 'Europe/Paris'
    });

    expect(readTimeZone()).toBe('Europe/Paris');
  });

  it('gives an empty time zone when the browser gives none or fails', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValueOnce({
      ...new Intl.DateTimeFormat().resolvedOptions(),
      timeZone: undefined as unknown as string
    });

    expect(readTimeZone()).toBe('');

    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementationOnce(() => {
      throw new RangeError('Invalid time zone');
    });

    expect(readTimeZone()).toBe('');
  });
});
