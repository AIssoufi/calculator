import { MAX_CLIENT_MESSAGE_LENGTH, MAX_NAME_LENGTH, SESSION_KEY_IDS } from './constants';
import {
  isKeyId,
  isRandomId,
  normalizeName,
  parseClientMessage,
  readCursorPosition
} from './protocol';

const SECRET = 'q7Hk2Lm9Xa4TbN8vRc3PwE';

/** The text of a message, as a browser sends it. */
const toText = (message: unknown) => JSON.stringify(message);

describe('SESSION_KEY_IDS', () => {
  it('names the 19 keys of the keypad once each', () => {
    expect(SESSION_KEY_IDS).toHaveLength(19);
    expect(new Set(SESSION_KEY_IDS).size).toBe(19);
    expect(SESSION_KEY_IDS).toEqual(
      expect.arrayContaining(['digit-0', 'digit-9', 'operator-+', 'operator-/', 'clear'])
    );
  });
});

describe('isKeyId', () => {
  it.each([...SESSION_KEY_IDS])('accepts %s', keyId => {
    expect(isKeyId(keyId)).toBe(true);
  });

  it.each([
    ['a number of two digits', 'digit-12'],
    ['an unknown operator', 'operator-x'],
    ['a prefix alone', 'digit-'],
    ['a key in capitals', 'EQUALS'],
    ['an empty text', ''],
    ['a number', 7],
    ['null', null],
    ['undefined', undefined],
    ['an object', { keyId: 'equals' }]
  ])('refuses %s', (_, value) => {
    expect(isKeyId(value)).toBe(false);
  });
});

describe('isRandomId', () => {
  it.each([SECRET, 'AAAAAAAAAAAAAAAAAAAAAA', 'a_b-c_d-e_f-g_h-i_j-kl'])('accepts %s', value => {
    expect(isRandomId(value)).toBe(true);
  });

  it.each([
    ['a short identifier', '7f3a9c'],
    ['one character too many', `${SECRET}x`],
    ['one character too few', SECRET.slice(1)],
    ['a character outside base64url', 'q7Hk2Lm9Xa4TbN8vRc3Pw+'],
    ['padding', 'q7Hk2Lm9Xa4TbN8vRc3P=='],
    ['a path', '../../q7Hk2Lm9Xa4TbN8v'],
    ['an empty text', ''],
    ['a number', 12],
    ['null', null]
  ])('refuses %s', (_, value) => {
    expect(isRandomId(value)).toBe(false);
  });
});

describe('normalizeName', () => {
  it('trims a first name and collapses its spaces, tabs and line breaks', () => {
    expect(normalizeName('  Sarah   Ben\t\nAli  ')).toBe('Sarah Ben Ali');
  });

  it('keeps accents, emoji and a name of the longest length', () => {
    expect(normalizeName('Zoé 🦊')).toBe('Zoé 🦊');
    expect(normalizeName('é'.repeat(MAX_NAME_LENGTH))).toBe('é'.repeat(MAX_NAME_LENGTH));
  });

  it.each([
    ['an empty name', ''],
    ['spaces only', '   '],
    ['a name one character too long', 'a'.repeat(MAX_NAME_LENGTH + 1)],
    ['a control character', 'Sarah\u0000'],
    ['an escape character', '\u001b[31mSarah'],
    ['a number', 42],
    ['null', null],
    ['undefined', undefined]
  ])('refuses %s', (_, value) => {
    expect(normalizeName(value)).toBeNull();
  });
});

describe('parseClientMessage', () => {
  describe('a hello', () => {
    it.each(['create', 'join', 'resume'])('reads the intent %s', intent => {
      expect(
        parseClientMessage(toText({ type: 'hello', intent, secret: SECRET, name: 'Adam' }))
      ).toEqual({ type: 'hello', intent, secret: SECRET, name: 'Adam' });
    });

    it('cleans the first name and keeps only the fields of a hello', () => {
      const text = toText({
        type: 'hello',
        intent: 'join',
        secret: SECRET,
        name: ' Sarah ',
        isHost: true
      });

      expect(parseClientMessage(text)).toEqual({
        type: 'hello',
        intent: 'join',
        secret: SECRET,
        name: 'Sarah'
      });
    });

    it.each([
      ['an unknown intent', { intent: 'host' }],
      ['no intent', { intent: undefined }],
      ['a short secret', { secret: '7f3a9c' }],
      ['no secret', { secret: undefined }],
      ['an empty name', { name: ' ' }],
      ['a name too long', { name: 'a'.repeat(MAX_NAME_LENGTH + 1) }],
      ['a name that is not a text', { name: ['Adam'] }]
    ])('refuses %s', (_, fields) => {
      const message = { type: 'hello', intent: 'join', secret: SECRET, name: 'Adam', ...fields };

      expect(parseClientMessage(toText(message))).toBeNull();
    });
  });

  describe('a key', () => {
    it('reads the identifier of the key', () => {
      expect(parseClientMessage(toText({ type: 'key', key: 'operator-*' }))).toEqual({
        type: 'key',
        key: 'operator-*'
      });
    });

    it.each([['digit-12'], ['operator-x'], [''], [7], [null]])('refuses the key %j', key => {
      expect(parseClientMessage(toText({ type: 'key', key }))).toBeNull();
    });
  });

  describe('a cursor', () => {
    it('reads a point of the calculator, its edges included, and drops other fields', () => {
      expect(
        parseClientMessage(toText({ type: 'cursor', position: { x: 0, y: 1, z: 3 } }))
      ).toEqual({
        type: 'cursor',
        position: { x: 0, y: 1 }
      });
      expect(parseClientMessage(toText({ type: 'cursor', position: { x: 0.25, y: 0.5 } }))).toEqual(
        {
          type: 'cursor',
          position: { x: 0.25, y: 0.5 }
        }
      );
    });

    it('reads a cursor that left the calculator', () => {
      expect(parseClientMessage(toText({ type: 'cursor', position: null }))).toEqual({
        type: 'cursor',
        position: null
      });
    });

    it.each([
      ['a point left of the calculator', { x: -0.01, y: 0.5 }],
      ['a point below it', { x: 0.5, y: 1.01 }],
      ['coordinates as texts', { x: '0.5', y: '0.5' }],
      ['a missing coordinate', { x: 0.5 }],
      ['an array', [0.5, 0.5]],
      ['no position', undefined]
    ])('refuses %s', (_, position) => {
      expect(parseClientMessage(toText({ type: 'cursor', position }))).toBeNull();
    });

    it('refuses coordinates that JSON cannot carry', () => {
      expect(parseClientMessage('{"type":"cursor","position":{"x":NaN,"y":0}}')).toBeNull();
      expect(parseClientMessage('{"type":"cursor","position":{"x":1e999,"y":0}}')).toBeNull();
    });
  });

  describe('the commands of the host', () => {
    it.each(['calculate', 'watch'])('reads the role %s for the guests', role => {
      expect(parseClientMessage(toText({ type: 'guestRole', role }))).toEqual({
        type: 'guestRole',
        role
      });
    });

    it('refuses an unknown role', () => {
      expect(parseClientMessage(toText({ type: 'guestRole', role: 'host' }))).toBeNull();
    });

    it('reads the removal of a participant', () => {
      expect(parseClientMessage(toText({ type: 'remove', participantId: 'p-2' }))).toEqual({
        type: 'remove',
        participantId: 'p-2'
      });
    });

    it('refuses a removal without a participant', () => {
      expect(parseClientMessage(toText({ type: 'remove' }))).toBeNull();
      expect(parseClientMessage(toText({ type: 'remove', participantId: 2 }))).toBeNull();
    });

    it('reads the end of the session and a departure', () => {
      expect(parseClientMessage(toText({ type: 'end', reason: 'any' }))).toEqual({ type: 'end' });
      expect(parseClientMessage(toText({ type: 'leave' }))).toEqual({ type: 'leave' });
    });
  });

  describe('a new first name', () => {
    it('reads it cleaned, and drops any other field', () => {
      expect(parseClientMessage(toText({ type: 'rename', name: '  Adam   B ', id: 'x' }))).toEqual({
        type: 'rename',
        name: 'Adam B'
      });
    });

    it(`reads a first name of ${MAX_NAME_LENGTH} characters`, () => {
      const name = 'a'.repeat(MAX_NAME_LENGTH);

      expect(parseClientMessage(toText({ type: 'rename', name }))).toEqual({
        type: 'rename',
        name
      });
    });

    it.each([
      ['an empty name', ''],
      ['spaces only', '   '],
      ['a name one character too long', 'a'.repeat(MAX_NAME_LENGTH + 1)],
      ['a name with a control character', 'Ad\u0000am'],
      ['a number', 7],
      ['null', null],
      ['no name', undefined]
    ])('refuses %s', (_, name) => {
      expect(parseClientMessage(toText({ type: 'rename', name }))).toBeNull();
    });
  });

  describe('a peek', () => {
    it('reads a peek and drops any other field', () => {
      expect(parseClientMessage(toText({ type: 'peek' }))).toEqual({ type: 'peek' });
      expect(parseClientMessage(toText({ type: 'peek', secret: 'x', name: 'Zoé' }))).toEqual({
        type: 'peek'
      });
    });

    it('refuses a peek written in another case', () => {
      expect(parseClientMessage(toText({ type: 'Peek' }))).toBeNull();
    });
  });

  describe('anything else', () => {
    it.each([
      ['an unknown type', toText({ type: 'state' })],
      ['no type', toText({ key: 'digit-7' })],
      ['invalid JSON', '{"type":"key",'],
      ['a JSON array', toText([{ type: 'end' }])],
      ['a JSON text', toText('end')],
      ['JSON null', 'null'],
      ['an empty text', ''],
      ['the heartbeat', 'ping']
    ])('refuses %s', (_, text) => {
      expect(parseClientMessage(text)).toBeNull();
    });

    it('refuses binary data and values that are not texts', () => {
      expect(
        parseClientMessage(new TextEncoder().encode(toText({ type: 'end' })).buffer)
      ).toBeNull();
      expect(parseClientMessage(undefined)).toBeNull();
      expect(parseClientMessage({ type: 'end' })).toBeNull();
    });

    it('refuses a text longer than the longest message, unread', () => {
      const padding = ' '.repeat(MAX_CLIENT_MESSAGE_LENGTH);
      const parse = vi.spyOn(JSON, 'parse');

      expect(parseClientMessage(`${toText({ type: 'end' })}${padding}`)).toBeNull();
      expect(parse).not.toHaveBeenCalled();
      parse.mockRestore();
    });

    it('reads a message of the longest length', () => {
      const text = toText({ type: 'end' });

      expect(parseClientMessage(text.padEnd(MAX_CLIENT_MESSAGE_LENGTH, ' '))).toEqual({
        type: 'end'
      });
    });
  });
});

describe('readCursorPosition', () => {
  it('keeps x and y of a point of the calculator, and nothing else', () => {
    expect(readCursorPosition({ x: 0.5, y: 0.25, name: 'Sarah' })).toEqual({ x: 0.5, y: 0.25 });
  });

  it('reads null as a cursor that left the calculator', () => {
    expect(readCursorPosition(null)).toBeNull();
  });

  it.each([
    ['undefined', undefined],
    ['a number', 0.5],
    ['an empty object', {}],
    ['NaN', { x: Number.NaN, y: 0 }],
    ['Infinity', { x: 0, y: Number.POSITIVE_INFINITY }],
    ['a point just past an edge', { x: 1.000_001, y: 0 }]
  ])('reads nothing for %s', (_, value) => {
    expect(readCursorPosition(value)).toBeUndefined();
  });
});
