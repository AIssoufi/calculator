/** The laptop of the visual tests, at which the tests of the focus and of forced colors run. */
export const LAPTOP_VIEWPORT = { width: 1280, height: 800 };

/**
 * The desktop of the captures, higher than `bp-tall`, where the screen shows the chip
 * « Ajouter une note ».
 */
export const DESKTOP_VIEWPORT = { width: 1520, height: 972 };

/**
 * A small phone, lower than `bp-tall` but higher than `bp-tall-phone`. The links of its footer take
 * two lines, which leave its screen no room for the chip « Ajouter une note » (#415).
 */
export const SMALL_PHONE_VIEWPORT = { width: 375, height: 667 };

/**
 * The four widths where the visual tests check the layout: a phone, a tablet, a laptop and the
 * desktop of the captures. The specs of `e2e/` check the pages at these screen sizes.
 */
export const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  LAPTOP_VIEWPORT,
  DESKTOP_VIEWPORT
];

/**
 * Laptop windows lower than `bp-tall` (836px), where desktop and tablet tighten: a browser on
 * screens of 1366 × 768 and 1280 × 720, and a small laptop.
 */
export const LAPTOP_WINDOW_VIEWPORTS = [
  { width: 1366, height: 657 },
  { width: 1280, height: 633 },
  { width: 1024, height: 600 }
];

/**
 * Windows on each side of the sizes where the chip « Ajouter une note » shows, those whose screen
 * holds it without pushing the keys: two phones in portrait, whose footer takes a second line of
 * 44px (#415, #416), just at and just under 694px high, which is `bp-tall-phone` (650px) and that
 * line, and windows just at and just over `bp-compact` (600px) wide, just under `bp-tall` high.
 */
export const CHIP_EDGE_VIEWPORTS = [
  { width: 390, height: 694 },
  { width: 390, height: 693 },
  { width: 375, height: 694 },
  { width: 375, height: 693 },
  { width: 600, height: 835 },
  { width: 601, height: 835 }
];

/** A phone in landscape, the size of the Landscape capture: below `bp-short` of height. */
export const LANDSCAPE_VIEWPORT = { width: 844, height: 390 };

/**
 * The narrowest phone the page holds, and the laptop of `VIEWPORTS` at 200 % zoom, which halves
 * its size in CSS pixels.
 */
export const NARROW_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 640, height: 400 }
];

/** A small phone in landscape, lower than 390px, as the iPhone SE. */
export const SMALL_LANDSCAPE_VIEWPORT = { width: 667, height: 375 };

/**
 * A large phone in landscape, as the iPhone 11, whose footer still takes two lines, so that the
 * card of a shared calculation does not fit between the header and the expression (#462).
 */
export const LARGE_LANDSCAPE_VIEWPORT = { width: 896, height: 414 };

/**
 * A wide phone in landscape, as the iPhone 14 Pro Max, whose column of the screen holds the three
 * links of the footer on one line (#416).
 */
export const WIDE_LANDSCAPE_VIEWPORT = { width: 932, height: 430 };

/**
 * The smallest phone in landscape, the first iPhone SE, where the column of the header is the
 * narrowest (CALC-432).
 */
export const SMALLEST_LANDSCAPE_VIEWPORT = { width: 568, height: 320 };

/** Accessible name of the region of the calculator, its body. */
export const CALCULATOR_NAME = 'Calculatrice';

/** The same region on the page in English. */
export const ENGLISH_CALCULATOR_NAME = 'Calculator';

/** Language of a browser that opens the page in English. */
export const ENGLISH_LOCALE = 'en-US';

/** Language of a browser that opens the page in French. */
export const FRENCH_LOCALE = 'fr-FR';

/** The chunk of the English texts, which the build names after `src/app/english.ts`. */
export const ENGLISH_CHUNK_PATTERN = /\/assets\/english-[^/]+\.js$/;

/** Key of the local storage under which the app keeps the language chosen in the panel. */
export const LANGUAGE_STORAGE_KEY = 'calculator.language';

/**
 * The not found page, which the Worker serves with a 404 status for every path that matches no
 * file. The tests open the file itself, where the static assets serve it with a 200 status: they
 * redirect `/404.html` to this path.
 */
export const NOT_FOUND_PATH = '/404';

/**
 * The page of a service unavailable, which the Worker serves with a 503 status when the API or the
 * database fail on a navigation. The tests open the file itself, where the static assets serve it:
 * they redirect `/503.html` to this path.
 */
export const SERVICE_UNAVAILABLE_PATH = '/503';

/**
 * An unknown path a few levels deep, at which the Worker answers with an error page, and its first
 * folder: a path of the page relative to itself, `../` included, would resolve inside it.
 */
export const NESTED_UNKNOWN_PATH = '/a/b/c';
export const UNKNOWN_ROOT_FOLDER = '/a/';

/** The repository of the app, which the link « Code source » of each page opens. */
export const SOURCE_CODE_URL = 'https://github.com/AIssoufi/calculator';

/** The website of the author, which the last link of each page opens (#416). */
export const AUTHOR_URL = 'https://issoufi.fr';

/**
 * The links of the footer of each page, in order: the presentation of the project, which is the
 * README of the repository and is in English, then the repository (#415), then the author (#416).
 */
export const FOOTER_LINKS = [
  {
    name: 'Présentation du projet (en anglais)',
    href: `${SOURCE_CODE_URL}#readme`,
    language: 'en'
  },
  { name: 'Code source', href: SOURCE_CODE_URL, language: null },
  { name: 'Par Issoufi Adam', href: AUTHOR_URL, language: null }
] as const;

/** `bp-compact` of the tokens: from this width down, the page takes the layout of a phone. */
export const BP_COMPACT = 600;

/**
 * `bp-tall` of the tokens: below this height, the screen of a laptop window keeps the height of its
 * content, and shows no chip « Ajouter une note ».
 */
export const BP_TALL = 836;

/**
 * `bp-shared-card` of the tokens: from this height up, the card of a shared calculation sits above
 * the body of a tablet or a desktop, and lower down over its screen.
 */
export const BP_SHARED_CARD = 870;

/**
 * `bp-session-header` of the tokens: in landscape, up to this width, the header of a shared session
 * takes two lines, the name of the logo out of sight.
 */
export const BP_SESSION_HEADER = 664;

/**
 * `bp-tall-phone` of the tokens: below this height, a phone shows no chip « Ajouter une note ».
 */
export const BP_TALL_PHONE = 650;

/** The widest phone in portrait whose footer places its links on two lines, in pixels (#416). */
export const TWO_LINE_FOOTER_MAX_WIDTH = 514;

/**
 * `bp-short` of the tokens: from this height down, a page wider than it takes the layout of a phone
 * in landscape, in two columns; a narrower one keeps the column of a phone in portrait (#454).
 */
export const BP_SHORT = 500;

/** `bp-wide` of the tokens: wider than this, the history is a panel beside the body. */
export const BP_WIDE = 960;

/** `hit-min` of the tokens: the smallest side of a button that a finger presses. */
export const HIT_MIN = 44;

/** `logo-mark` of the tokens: the side of the sign of the logo in a header, on a desktop. */
export const LOGO_MARK = 28;

/** `logo-mark-compact` of the tokens: the side of the sign of the logo on a phone. */
export const LOGO_MARK_COMPACT = 24;

/** The window of the Share capture, the dialog alone in its middle. */
export const SHARE_CAPTURE_VIEWPORT = { width: 720, height: 640 };

/** The chunk of the content of the history, which the build names after its component. */
export const HISTORY_CHUNK_PATTERN = /\/assets\/HistoryContent-[^/]+\.js$/;

/**
 * Text of the toast « Historique indisponible · Recharger », its action included, as `toHaveText`
 * reads it.
 */
export const UNAVAILABLE_TOAST_TEXT = 'Historique indisponibleRecharger';

/** Key of the local storage under which the app keeps the history (`HISTORY_STORAGE_KEY`). */
export const HISTORY_STORAGE_KEY = 'calculator.history';

/** Address of the calculation of the Share mockup, `1250 × 12 %` with its note, as a link. */
export const SHARED_VAT_ADDRESS = '/?c=1250x12%25&n=TVA+facture+Dupont';

/** Accessible name of the card of a shared calculation, a `section`. */
export const SHARED_CARD_NAME = 'Calcul partagé';

/**
 * The chunk of the share code, the card of a shared calculation and the Share dialog, which the
 * build names after `shareCode.ts`.
 */
export const SHARE_CHUNK_PATTERN = /\/assets\/shareCode-[^/]+\.js$/;

/** Accessible name of the Share dialog. */
export const SHARE_DIALOG_NAME = 'Partager ce calcul';

/** The chunk of the Settings panel, which the build names after its component. */
export const SETTINGS_CHUNK_PATTERN = /\/assets\/SettingsPanel-[^/]+\.js$/;

/** Accessible name of the Settings panel, and of the button that opens it. */
export const SETTINGS_NAME = 'Réglages';

/** Accessible name of the button that opens the Settings panel on the list of the shortcuts. */
export const SHORTCUTS_NAME = 'Raccourcis clavier';

/** Key of the local storage under which the app keeps the setting of the effects. */
export const EFFECTS_STORAGE_KEY = 'calculator.effects';

/** How long a test watches a canvas of particles for a burst, which fades within it. */
export const BURST_WATCH_MS = 300;

/**
 * How long the sweep of `=` and its particles may last: `dur-sweep` (320 ms) and the longest life
 * of its particles, `life-equals` × 1.1 (1,210 ms), with a margin.
 */
export const SWEEP_WATCH_MS = 1700;

/**
 * How many frames a test lets the browser draw once the fonts have loaded, before it measures the
 * page: one for a `ResizeObserver` to see the new sizes, one more for the render that it starts.
 */
export const SETTLING_FRAME_COUNT = 2;

/** Selector of the canvas of the bursts, above the calculator. */
export const FX_CANVAS_SELECTOR = '.e-particles--fx';

/**
 * The calculation of the Share mockup, `1250 × 12 % = 150` with its note, as the history keeps it.
 */
export const VAT_ENTRY = {
  id: '0b6f7c1e-2a1f-4c4e-9d3b-1f7a1c2b3d4e',
  expression: [
    { type: 'number', value: '1250' },
    { type: 'operator', operator: '*' },
    { type: 'percent', value: '12' }
  ],
  result: '150',
  note: 'TVA facture Dupont',
  pinned: false,
  createdAt: Date.UTC(2026, 11, 7, 10),
  updatedAt: Date.UTC(2026, 11, 7, 10),
  deletedAt: null
};

/**
 * Two calculations of a shared session as the history keeps them: one of Sarah, a guest, and one of
 * the person of this browser, Karim, each with the initial of who pressed `=`.
 */
export const SESSION_HISTORY_ENTRIES = [
  {
    ...VAT_ENTRY,
    id: '1c7e8d2f-3b2a-4d5e-8e4c-2a8b2d3c4e5f',
    note: '',
    author: { initial: 'K', color: 'peer-2', isSelf: true },
    createdAt: Date.UTC(2026, 11, 7, 11),
    updatedAt: Date.UTC(2026, 11, 7, 11)
  },
  { ...VAT_ENTRY, author: { initial: 'S', color: 'peer-1', isSelf: false } }
];

/** The three calculations of the Import mockup, newest first, with the note each one holds. */
const IMPORT_CALCULATIONS = [
  { expression: VAT_ENTRY.expression, result: '150', note: 'TVA' },
  {
    expression: [
      { type: 'number', value: '2400' },
      { type: 'operator', operator: '/' },
      { type: 'number', value: '12' }
    ],
    result: '200',
    note: 'Loyer'
  },
  {
    expression: [
      { type: 'number', value: '48' },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '3' },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '12' }
    ],
    result: '156',
    note: 'Courses'
  }
];

/** How many calculations the device of the Import mockup holds. */
const IMPORT_ENTRY_COUNT = 12;

/** A minute, in milliseconds: the calculations of the device stand a minute apart. */
const MINUTE_MS = 60_000;

/**
 * The history of the device of the Import mockup, as the storage keeps it, newest first: 12
 * calculations, the three of the mockup over and over, and 3 notes on the first three.
 */
export const IMPORT_DEVICE_ENTRIES = Array.from({ length: IMPORT_ENTRY_COUNT }, (_, index) => {
  const { expression, result, note } = IMPORT_CALCULATIONS[index % IMPORT_CALCULATIONS.length];
  const at = VAT_ENTRY.createdAt - index * MINUTE_MS;

  return {
    id: `0b6f7c1e-2a1f-4c4e-9d3b-${String(index).padStart(12, '0')}`,
    expression,
    result,
    note: index < IMPORT_CALCULATIONS.length ? note : '',
    pinned: false,
    createdAt: at,
    updatedAt: at,
    deletedAt: null
  };
});

/** Accessible name of the dialog that offers the import of the history of the device. */
export const IMPORT_DIALOG_NAME = "Importer l'historique";

/**
 * The keys of the keypad, among the buttons of the body, which also holds « Copier le résultat »
 * over the result.
 */
export const KEY_SELECTOR = '.e-key';

/** Identifier of the shared session of the tests, 22 characters of base64url as the app makes them. */
export const SESSION_ID = 'q7Hk2Lm9Xa4TbN8vRc3PwE';

/** Invitation link of {@link SESSION_ID}, the page of the session. */
export const SESSION_ADDRESS = `/s/${SESSION_ID}`;

/** The WebSocket of any shared session, `/session/<id>`, which the tests answer themselves. */
export const SESSION_SOCKET_PATTERN = /\/session\/[^/]+$/;

/** The chunk of the shared sessions, which only an invitation link loads. */
export const SESSION_CHUNK_PATTERN = /\/assets\/sessionCode-[^/]+\.js$/;

/** The calculator of a session that has just started, as the session sends it. */
export const EMPTY_SESSION_CALCULATOR = {
  engine: {
    accumulator: null,
    isAccumulatorRounded: false,
    pendingOperator: null,
    entry: '',
    result: null,
    isResultRounded: false,
    justEvaluated: false,
    lastOperation: null,
    hasError: false
  },
  expression: { terms: [], percentOf: null }
};

/** Adam, the host of the session of the tests. */
export const SESSION_HOST = {
  id: 'host-adam',
  name: 'Adam',
  color: 'ink',
  isHost: true,
  isConnected: true
};

/** Sarah, a guest already in the session of the tests, in the first color of the guests. */
export const SESSION_GUEST = {
  id: 'guest-sarah',
  name: 'Sarah',
  color: 'peer-1',
  isHost: false,
  isConnected: true
};

/** Karim, the participant that the page of the tests enters as, in the second color. */
export const SESSION_SELF = {
  id: 'guest-karim',
  name: 'Karim',
  color: 'peer-2',
  isHost: false,
  isConnected: true
};

/** The message that lets the page in as Karim, in a session of Adam and Sarah that has just started. */
export const SESSION_WELCOME = {
  type: 'welcome',
  you: SESSION_SELF.id,
  calculator: EMPTY_SESSION_CALCULATOR,
  participants: [SESSION_HOST, SESSION_GUEST, SESSION_SELF],
  guestRole: 'calculate'
};

/** The result of the screen, which a shared session keeps out of the live regions. */
export const RESULT_SELECTOR = '.e-screen__result';

/** « Mon compte », a route of the app that the Worker serves with its page. */
export const ACCOUNT_PATH = '/compte';

/** The privacy policy, a static page without script, from `confidentialite.html`. */
export const PRIVACY_PATH = '/confidentialite';

/** The privacy policy in English, a static page without script, from `privacy.html` (#500). */
export const ENGLISH_PRIVACY_PATH = '/privacy';

/**
 * The key of the local storage where the app notes that this browser signed in: without it, the
 * app never asks the Worker for a session, so a visitor sends no request to `/api`.
 */
export const SIGNED_IN_FLAG_KEY = 'calculator.signedIn';

/**
 * Key of the local storage where the app notes, with `1`, that it offered to import the history of
 * the device: it offers it once.
 */
export const IMPORT_OFFERED_KEY = 'calculator.historyImportOffered';

/** The routes of Better Auth in the Worker that the app calls. */
export const AUTH_PATHS = {
  session: '/api/auth/get-session',
  signIn: '/api/auth/sign-in/social',
  signOut: '/api/auth/sign-out',
  updateUser: '/api/auth/update-user',
  deleteUser: '/api/auth/delete-user'
} as const;

/** The route of the history of an account in the Worker. */
export const HISTORY_API_PATH = '/api/history';

/**
 * The session of the user of the Account and MainSignedIn mockups, as the Worker answers it: the
 * tests serve it with `page.route`, since a real session takes a sign-in with Google or GitHub.
 */
export const MOCKUP_SESSION = {
  session: { id: 'session-e2e', userId: 'user-e2e', provider: 'google', ipAddress: null },
  user: {
    id: 'user-e2e',
    name: 'Adam Issoufi',
    email: 'adam@issoufi.fr',
    emailVerified: true,
    image: null,
    displayName: 'Adam'
  }
};

/** Accessible name of the avatar of the user of {@link MOCKUP_SESSION}. */
export const AVATAR_NAME = "Compte d'Adam Issoufi";

/** Accessible name of the sign-in dialog, and of the button that opens it. */
export const SIGN_IN_NAME = 'Se connecter';

/** The address that the Worker gives for the page of a service, served by the test. */
export const SERVICE_PAGE_PATH = '/__e2e__/oauth';

/**
 * The rules that axe checks: WCAG 2.0, 2.1 and 2.2 at levels A and AA, with its best practices. axe
 * 4.14 has no `wcag22a` tag, and `wcag21a` holds the 2.1 level A rule `label-content-name-mismatch`.
 */
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** The heading of the demonstration, which says that its people are not real. */
export const DEMO_TITLE = 'Démonstration · participants fictifs';

/** The sentence of each moment, and the result that the shared screen ends on. */
export const DEMO_MOMENTS = [
  {
    sentence: 'Pythagore et Hypatie, chacun sur son écran, partagent la même calculatrice.',
    result: '0'
  },
  {
    sentence: 'Pythagore tape 48 + 36, puis =. Hypatie voit chaque touche et le résultat, 84.',
    result: '84'
  },
  {
    sentence: 'Hypatie continue : ÷ 4, puis =. L’écran de Pythagore affiche 21 aussi.',
    result: '21'
  },
  {
    sentence: 'Les deux calculs restent dans l’historique de chacun. On peut être jusqu’à quatre.',
    result: '21'
  }
];

/**
 * How long a test waits for the result of a moment, in milliseconds: the longest one plays for
 * almost five seconds, the wait that Playwright gives by default.
 */
export const DEMO_MOMENT_TIMEOUT_MS = 15_000;
