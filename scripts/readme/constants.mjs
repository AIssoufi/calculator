/** Folder of the images of the README, which it names by their path from the root. */
export const README_IMAGES_FOLDER = 'docs/readme';

/** Folder of the HTML sources of the designer, from which the drawn images of the README come. */
export const DESIGNER_SOURCES_FOLDER = 'docs/design/refonte-neon/readme/sources';

/** Folder of the images of the target README of the designer, a copy of those of the README. */
export const DESIGNER_IMAGES_FOLDER = 'docs/design/refonte-neon/readme/images';

/**
 * The README of the repository and the target README of the designer, which names its images by
 * their path from the root, where it is to be published.
 */
export const README_FILES = Object.freeze([
  'README.md',
  'docs/design/refonte-neon/readme/README.md'
]);

/**
 * The logo at the top of the README, one per color scheme of GitHub, each an unchanged copy of a
 * file of the designer.
 */
export const README_LOGOS = Object.freeze([
  {
    copy: 'docs/readme/logo-dark.svg',
    source: 'docs/design/refonte-neon/logo/calculatrice-logo.svg'
  },
  {
    copy: 'docs/readme/logo-light.svg',
    source: 'docs/design/refonte-neon/logo/calculatrice-logo-fond-clair.svg'
  }
]);

/** Pixel density of the drawn images, as the designer rendered them. */
export const DESIGNER_IMAGE_SCALE = 2;

/** Address of the build that `pnpm preview` serves, captured when no address is given. */
export const DEFAULT_SITE_URL = 'http://localhost:4173/';

/** Language and time zone of the browsers: the interface is in French. */
export const CAPTURE_LOCALE = 'fr-FR';
export const CAPTURE_TIMEZONE = 'Europe/Paris';

/**
 * Time the solo pages read, so that the rows of the history show the same hours at each capture:
 * 14:40 in Paris, on the day of the calculations of the mockups.
 */
export const CAPTURE_TIME = '2026-12-07T14:40:00+01:00';

/** A laptop, the size of the desktop captures of the design system. */
export const DESKTOP_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

/** A phone, the size of the Mobile mockup. */
export const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** Pixel density of the phone captures, which the composition of the phones halves. */
export const PHONE_SCALE = 2;

/** Accessible names of the parts of the app that the captures open or frame. */
export const NAMES = Object.freeze({
  calculator: 'Calculatrice',
  historyButton: 'Historique',
  historyPanel: 'Historique',
  sessionPanel: 'Historique de la session',
  tools: 'Outils',
  signIn: 'Se connecter',
  shareRow: 'Partager le calcul',
  shareDialog: 'Partager ce calcul',
  invite: 'Calculer à plusieurs',
  hostName: 'Votre prénom, vu par les invités',
  guestName: 'Votre prénom',
  join: 'Rejoindre la session',
  copyLink: 'Copier le lien',
  close: 'Fermer',
  inviteAgain: 'Inviter',
  endSession: 'Terminer la session pour tout le monde',
  confirmEnd: 'Terminer'
});

/** Key of the local storage where the app keeps the history of the device. */
export const HISTORY_STORAGE_KEY = 'calculator.history';

/** Version of the stored history, as the app writes it. */
export const HISTORY_STORAGE_VERSION = 1;

/** Builds a number of an expression, as the history keeps it. */
const number = value => ({ type: 'number', value });

/** Builds an operator of an expression, as the history keeps it. */
const operator = value => ({ type: 'operator', operator: value });

/** Builds an entry of the history at a time of the capture day, in Paris. */
const entry = ({ id, expression, result, note = '', pinned = false, time }) => {
  const at = Date.parse(`2026-12-07T${time}:00+01:00`);

  return { id, expression, result, note, pinned, createdAt: at, updatedAt: at, deletedAt: null };
};

/** Note of the VAT calculation of the Share mockup, by which the captures find its row. */
export const VAT_NOTE = 'TVA facture Dupont';

/**
 * The history of the History mockup, newest first: two calculations of the day, the VAT of the
 * Share mockup with its note, then a pinned rent with its note.
 */
export const HISTORY_ENTRIES = Object.freeze([
  entry({
    id: '5b0e4a52-6b8d-4f0c-9a51-1d2a3c4b5e01',
    expression: [number('48'), operator('*'), number('3'), operator('+'), number('12')],
    result: '156',
    time: '14:32'
  }),
  entry({
    id: '5b0e4a52-6b8d-4f0c-9a51-1d2a3c4b5e02',
    expression: [number('1250'), operator('*'), { type: 'percent', value: '12' }],
    result: '150',
    note: VAT_NOTE,
    time: '14:08'
  }),
  entry({
    id: '5b0e4a52-6b8d-4f0c-9a51-1d2a3c4b5e03',
    expression: [number('2400'), operator('/'), number('12')],
    result: '200',
    note: 'Loyer partagé',
    pinned: true,
    time: '11:05'
  })
]);

/** Keys of the VAT calculation of the Share mockup, `1250 × 12 % =`. */
export const VAT_KEYS = Object.freeze(['1', '2', '5', '0', '*', '1', '2', '%', '=']);

/** First names of the shared session: its host on a laptop, a guest with a mouse, one on a phone. */
export const SESSION_PEOPLE = Object.freeze({ host: 'Adam', guest: 'Sarah', phone: 'Karim' });

/** Keys that the host presses in the session: `2400 ÷ 12 =`. */
export const HOST_KEYS = Object.freeze(['2', '4', '0', '0', '/', '1', '2', '=']);

/** Keys that the guest presses next: `35 × 4 =`, then the number she is about to divide. */
export const GUEST_KEYS = Object.freeze(['3', '5', '*', '4', '=', '1', '8', '0', '0']);

/** Keys that the guest presses once her cursor rests on ÷, which the phone shows: `÷ 8`. */
export const GUEST_NEXT_KEYS = Object.freeze(['/', '8']);

/** Identifier of the key ÷ in the page (`data-key-id`), where the cursor of the guest rests. */
export const DIVIDE_KEY_ID = 'operator-/';

/** Where the cursor of the guest rests on ÷, as a share of its width and its height. */
export const CURSOR_SPOT = Object.freeze({ x: 0.62, y: 0.62 });

/** Pause between two keys, as a person types: long enough for each key to play its effect. */
export const KEY_PAUSE_MS = 160;

/** Wait after a key of another participant, for its light and its first particles to show. */
export const PEER_KEY_SHOW_MS = 250;

/** Wait for a move or a state to reach the other browsers of the session. */
export const SESSION_SETTLE_MS = 600;

/** How long the solo captures wait after `=` for its sweep and its sparks to fade, with a margin. */
export const EFFECTS_SETTLE_MS = 2000;

/** Margin kept around the part of the page that a capture frames, in CSS pixels. */
export const CROP_MARGIN_PX = 20;

/**
 * The frame drawn around each capture of the Features table, as on the images of the designer:
 * the background of the app around a rounded line of `line-strong`.
 */
export const FRAME = Object.freeze({
  paddingPx: 26,
  radiusPx: 24,
  lineWidthPx: 1.5,
  background: '#05060d',
  line: '#6a73b3'
});

/** Duration of a frame of the GIF of the particles: 20 frames a second. */
export const GIF_FRAME_MS = 50;

/** The last chunk of the particle engine, which the app loads on demand once the page shows. */
export const EFFECTS_ENGINE_CHUNK_PATTERN = /\/assets\/createSparks-[^/]+\.js$/;

/** Wait for the particle engine to start once its chunk arrives, its ambient dust up. */
export const ENGINE_START_MS = 1000;

/** Film of the GIF before the first key, on the calm calculator. */
export const GIF_LEAD_MS = 500;

/** Film of the GIF between two keys: each effect shows before the next key. */
export const GIF_KEY_MS = 200;

/** Film of the GIF after `=`: its sweep, its burst and the flight to the history. */
export const GIF_TAIL_MS = 2200;

/** Milliseconds in a second, the unit of the times of the screencast of Chromium. */
export const MS_PER_SECOND = 1000;

/** Colors of the palette of the GIF, one of the 256 kept for the transparent pixels. */
export const GIF_PALETTE_SIZE = 255;

/** Every how many frames the GIF samples the colors of its palette. */
export const GIF_PALETTE_SAMPLE_STEP = 4;

/** Files that the capture writes, in {@link README_IMAGES_FOLDER}. */
export const FILES = Object.freeze({
  banner: 'banner.png',
  particles: 'feature-particles.gif',
  liveSession: 'feature-live-session.png',
  history: 'feature-history.png',
  share: 'feature-share.png',
  account: 'feature-account.png',
  offline: 'feature-offline.png',
  mobile: 'feature-mobile.png'
});
