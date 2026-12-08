import { describe, expect, it } from 'vitest';

import { parseServerMessage } from './messages';
import { EMPTY_CALCULATOR, HOST, OWN, OWN_ID, stateAfter } from './testUtils';

/** Sends a message through JSON, as the session does. */
const parse = (message: unknown) => parseServerMessage(JSON.stringify(message));

describe('parseServerMessage', () => {
  describe('a preview', () => {
    it('reads the participants', () => {
      expect(parse({ type: 'preview', participants: [HOST, OWN] })).toEqual({
        type: 'preview',
        participants: [HOST, OWN]
      });
    });

    it('reads an empty list', () => {
      expect(parse({ type: 'preview', participants: [] })).toEqual({
        type: 'preview',
        participants: []
      });
    });

    it.each([
      ['no list', {}],
      ['a list that is not an array', { participants: 'Adam' }],
      ['a participant without a name', { participants: [{ ...HOST, name: 3 }] }],
      ['a participant of an unknown color', { participants: [{ ...HOST, color: 'red' }] }],
      ['a participant whose flags are texts', { participants: [{ ...HOST, isHost: 'yes' }] }],
      ['a participant that is null', { participants: [null] }]
    ])('leaves out %s', (_, fields) => {
      expect(parse({ type: 'preview', ...fields })).toBeNull();
    });
  });

  describe('a welcome', () => {
    const welcome = {
      type: 'welcome',
      you: OWN_ID,
      calculator: EMPTY_CALCULATOR,
      participants: [HOST, OWN],
      guestRole: 'calculate'
    };

    it('reads who this browser is, the state and the participants', () => {
      expect(parse(welcome)).toEqual(welcome);
    });

    it('drops the fields the page does not read', () => {
      expect(parse({ ...welcome, extra: true })).toEqual(welcome);
    });

    it.each([
      ['no identifier', { you: undefined }],
      ['a state without its expression', { calculator: { engine: {} } }],
      [
        'a state whose terms are not a list',
        { calculator: { engine: {}, expression: { terms: 1 } } }
      ],
      ['a state that is a text', { calculator: 'state' }],
      ['an unknown role of the guests', { guestRole: 'admin' }],
      ['a bad participant', { participants: [{}] }]
    ])('leaves out a welcome with %s', (_, fields) => {
      expect(parse({ ...welcome, ...fields })).toBeNull();
    });
  });

  describe('a state', () => {
    const state = {
      type: 'state',
      calculator: stateAfter(['digit-7']),
      key: 'digit-7',
      by: HOST.id
    };

    it('reads the state, the key and its author', () => {
      expect(parse(state)).toEqual(state);
    });

    it.each([
      ['an unknown key', { key: 'digit-x' }],
      ['no author', { by: null }],
      ['no state', { calculator: null }]
    ])('leaves out a state with %s', (_, fields) => {
      expect(parse({ ...state, ...fields })).toBeNull();
    });
  });

  describe('a refused key', () => {
    it('reads the key', () => {
      expect(parse({ type: 'refused', key: 'equals' })).toEqual({ type: 'refused', key: 'equals' });
    });

    it('leaves out an unknown key', () => {
      expect(parse({ type: 'refused', key: 'reset' })).toBeNull();
    });
  });

  describe('a change of the participants', () => {
    it('reads the participants and the role of the guests', () => {
      const change = { type: 'participants', participants: [HOST], guestRole: 'watch' };

      expect(parse(change)).toEqual(change);
    });

    it('leaves out a change without a role', () => {
      expect(parse({ type: 'participants', participants: [HOST] })).toBeNull();
    });
  });

  describe('a closing', () => {
    it('reads the reason alone', () => {
      expect(parse({ type: 'closed', reason: 'full' })).toEqual({ type: 'closed', reason: 'full' });
    });

    it('reads the first name of the host', () => {
      expect(parse({ type: 'closed', reason: 'ended', hostName: 'Adam' })).toEqual({
        type: 'closed',
        reason: 'ended',
        hostName: 'Adam'
      });
    });

    it('reads the time at which the sessions come back', () => {
      expect(parse({ type: 'closed', reason: 'unavailable', retryAt: 1_000 })).toEqual({
        type: 'closed',
        reason: 'unavailable',
        retryAt: 1_000
      });
    });

    it.each([
      ['an empty first name', { hostName: '' }],
      ['a first name that is not a text', { hostName: 7 }],
      ['a time that is not a number', { retryAt: 'soon' }],
      ['an infinite time', { retryAt: Number.POSITIVE_INFINITY }]
    ])('drops %s and keeps the reason', (_, fields) => {
      expect(parse({ type: 'closed', reason: 'removed', ...fields })).toEqual({
        type: 'closed',
        reason: 'removed'
      });
    });

    it('leaves out an unknown reason', () => {
      expect(parse({ type: 'closed', reason: 'bored' })).toBeNull();
    });
  });

  describe('a result', () => {
    /** The calculation `12 + 3 = 15`, as the session sends it. */
    const CALCULATION = {
      expression: [
        { type: 'number', value: '12' },
        { type: 'operator', operator: '+' },
        { type: 'number', value: '3' }
      ],
      result: '15',
      isResultRounded: false
    };

    it('reads the calculation and who pressed =', () => {
      expect(parse({ type: 'result', calculation: CALCULATION, by: OWN_ID })).toEqual({
        type: 'result',
        calculation: CALCULATION,
        by: OWN_ID
      });
    });

    it('keeps the full value and the mark of a rounded result', () => {
      const calculation = {
        expression: [
          { type: 'number', value: '1' },
          { type: 'operator', operator: '/' },
          { type: 'number', value: '3' }
        ],
        result: '0.333333333333',
        resultFullValue: '0.3333333333333333',
        isResultRounded: true
      };

      expect(parse({ type: 'result', calculation, by: OWN_ID })).toMatchObject({ calculation });
    });

    it('leaves out the fields a calculation does not have, an author included', () => {
      const calculation = { ...CALCULATION, note: 'TVA', author: { name: 'Eve' } };

      expect(parse({ type: 'result', calculation, by: OWN_ID })).toEqual({
        type: 'result',
        calculation: CALCULATION,
        by: OWN_ID
      });
    });

    it.each([
      ['no calculation', { by: OWN_ID }],
      ['a calculation that is not an object', { calculation: '15', by: OWN_ID }],
      ['an empty expression', { calculation: { ...CALCULATION, expression: [] }, by: OWN_ID }],
      [
        'a result that is not a number',
        { calculation: { ...CALCULATION, result: 'Erreur' }, by: OWN_ID }
      ],
      [
        'an = in the expression',
        { calculation: { ...CALCULATION, expression: [{ type: 'equals' }] }, by: OWN_ID }
      ],
      ['no participant', { calculation: CALCULATION }],
      ['a participant that is not a text', { calculation: CALCULATION, by: 7 }]
    ])('reads nothing for %s', (_case, fields) => {
      expect(parse({ type: 'result', ...fields })).toBeNull();
    });
  });

  it.each([
    ['a cursor, which a later ticket reads', JSON.stringify({ type: 'cursor' })],
    ['an unknown type', JSON.stringify({ type: 'hello' })],
    ['a message without a type', JSON.stringify({ reason: 'full' })],
    ['a list', JSON.stringify([{ type: 'closed', reason: 'full' }])],
    ['null', 'null'],
    ['a number', '42'],
    ['the answer to a heartbeat', 'pong'],
    ['a text that is not JSON', '{"type":'],
    ['an empty text', '']
  ])('leaves out %s', (_, data) => {
    expect(parseServerMessage(data)).toBeNull();
  });

  it.each([
    ['binary data', new ArrayBuffer(4)],
    ['undefined', undefined],
    ['an object', { type: 'closed', reason: 'full' }]
  ])('leaves out %s, which is not a text', (_, data) => {
    expect(parseServerMessage(data)).toBeNull();
  });
});
