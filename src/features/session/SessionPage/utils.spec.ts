import { afterEach, describe, expect, it, vi } from 'vitest';

import { setupStore } from '../../../app/store';
import { stubMatchMedia } from '../../effects/testUtils';
import { toggleHistoryPanel } from '../../history/viewSlice';
import {
  canHover,
  getSessionId,
  getTabStorage,
  isPanelLayout,
  openHistory,
  toOfName,
  toSessionSocketUrl,
  toThatName,
  isReadOnlyView
} from './utils';

/** A session identifier of the tests. */
const SESSION_ID = 'q7Hk2Lm9Xa4TbN8vRc3PwE';

describe('getSessionId', () => {
  it('reads the identifier of an invitation link', () => {
    expect(getSessionId(`/s/${SESSION_ID}`)).toBe(SESSION_ID);
  });

  it('decodes an encoded identifier', () => {
    expect(getSessionId('/s/a%20b')).toBe('a b');
  });

  it.each([
    ['the root', '/'],
    ['another path', '/session/abc'],
    ['a path without the slash', '/sabc'],
    ['an empty path', '']
  ])('gives an empty text for %s', (_, pathname) => {
    expect(getSessionId(pathname)).toBe('');
  });

  it('gives an empty text for an identifier that cannot be decoded', () => {
    expect(getSessionId('/s/%E0%A4%A')).toBe('');
  });

  it('gives an empty identifier for an invitation link without one', () => {
    expect(getSessionId('/s/')).toBe('');
  });
});

describe('toSessionSocketUrl', () => {
  it('opens a secure WebSocket from a page in HTTPS', () => {
    expect(
      toSessionSocketUrl({
        location: { protocol: 'https:', host: 'calculator.issoufi.fr' },
        sessionId: SESSION_ID
      })
    ).toBe(`wss://calculator.issoufi.fr/session/${SESSION_ID}`);
  });

  it('opens a plain WebSocket on the development server', () => {
    expect(
      toSessionSocketUrl({
        location: { protocol: 'http:', host: 'localhost:5173' },
        sessionId: SESSION_ID
      })
    ).toBe(`ws://localhost:5173/session/${SESSION_ID}`);
  });

  it('encodes an identifier that holds characters of an address', () => {
    expect(
      toSessionSocketUrl({ location: { protocol: 'https:', host: 'a.fr' }, sessionId: 'a/b?c' })
    ).toBe('wss://a.fr/session/a%2Fb%3Fc');
  });
});

describe('getTabStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gives the storage of the tab', () => {
    expect(getTabStorage()).toBe(window.sessionStorage);
  });

  it('gives null when the browser refuses it', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });

    expect(getTabStorage()).toBeNull();
  });
});

describe('openHistory', () => {
  it('opens the sheet of a narrow window', () => {
    const store = setupStore();

    openHistory({ store, isPanelLayout: false });

    expect(store.getState().historyView.isSheetOpen).toBe(true);
  });

  it('opens the closed panel of a wide window', () => {
    const store = setupStore();
    const isOpenAtFirst = store.getState().historyView.isPanelOpen;

    if (isOpenAtFirst) {
      store.dispatch(toggleHistoryPanel());
    }

    openHistory({ store, isPanelLayout: true });

    expect(store.getState().historyView.isPanelOpen).toBe(true);
  });

  it('leaves an open panel open', () => {
    const store = setupStore();

    if (!store.getState().historyView.isPanelOpen) {
      store.dispatch(toggleHistoryPanel());
    }

    openHistory({ store, isPanelLayout: true });

    expect(store.getState().historyView.isPanelOpen).toBe(true);
  });
});

describe('isPanelLayout', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tells a wide window', () => {
    stubMatchMedia(true);

    expect(isPanelLayout()).toBe(true);
  });

  it('tells a narrow window', () => {
    stubMatchMedia(false);

    expect(isPanelLayout()).toBe(false);
  });

  it('tells no panel where the browser cannot tell', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(isPanelLayout()).toBe(false);
  });
});

describe('canHover', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks whether the main pointer hovers', () => {
    const matchMedia = vi.fn(() => ({ matches: true }));

    vi.stubGlobal('matchMedia', matchMedia);

    expect(canHover()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith('(hover: hover)');
  });

  it('tells a device whose pointer does not hover, such as a phone', () => {
    stubMatchMedia(false);

    expect(canHover()).toBe(false);
  });

  it('tells no hover where the browser cannot tell', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(canHover()).toBe(false);
  });
});

describe('toOfName', () => {
  it.each([
    ['Adam', "d'Adam"],
    ['Hugo', "d'Hugo"],
    ['Élodie', "d'Élodie"],
    ['Yann', "d'Yann"],
    ['Sarah', 'de Sarah'],
    ['', 'de ']
  ])('writes « de » before %s as French does', (name, expected) => {
    expect(toOfName(name)).toBe(expected);
  });
});

describe('toThatName', () => {
  it.each([
    ['Adam', "qu'Adam"],
    ['Œlya', "qu'Œlya"],
    ['Karim', 'que Karim']
  ])('writes « que » before %s as French does', (name, expected) => {
    expect(toThatName(name)).toBe(expected);
  });
});

describe('isReadOnlyView', () => {
  it('is read-only for a guest who may only watch, online', () => {
    expect(isReadOnlyView({ isHost: false, isOnline: true, guestRole: 'watch' })).toBe(true);
  });

  it.each([
    ['the host', { isHost: true, isOnline: true, guestRole: 'watch' }],
    ['a guest who may calculate', { isHost: false, isOnline: true, guestRole: 'calculate' }],
    ['a guest whose connection is lost', { isHost: false, isOnline: false, guestRole: 'watch' }],
    ['no parameters', undefined]
  ] as const)('is not for %s', (_, params) => {
    expect(isReadOnlyView(params)).toBe(false);
  });
});
