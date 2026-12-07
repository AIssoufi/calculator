import { createEntryId } from './ids';

/** A version 4 UUID, in lower case. */
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createEntryId', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses crypto.randomUUID() where the browser has it', () => {
    const randomUUID = vi.fn(() => '3b241101-e2bb-4255-8caf-4136c566a962' as const);

    expect(createEntryId({ randomUUID })).toBe('3b241101-e2bb-4255-8caf-4136c566a962');
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it('makes a version 4 UUID from the page by default', () => {
    expect(createEntryId()).toMatch(UUID_V4_PATTERN);
  });

  it('builds a version 4 UUID from random bytes without randomUUID, outside a secure context', () => {
    const getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
      (array as unknown as Uint8Array).fill(0xff);
      return array;
    };

    expect(createEntryId({ getRandomValues })).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('builds it with Math.random without the Web Crypto API at all', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(createEntryId({})).toBe('00000000-0000-4000-8000-000000000000');
  });

  it('gives a different identifier on each call', () => {
    const ids = new Set(Array.from({ length: 100 }, () => createEntryId({})));

    expect(ids.size).toBe(100);
  });
});
