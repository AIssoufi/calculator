import { configureStore, createAction, type PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice } from './createPlainSlice';

/** State of the counter that the tests drive. */
interface CounterState {
  count: number;
  label: string;
}

/** State of the counter before any action, frozen so that a change to it throws. */
const INITIAL_COUNTER: CounterState = Object.freeze({ count: 0, label: '' });

/** An action of another slice, which the counter follows. */
const resetAll = createAction('other/resetAll');

/** An action of another slice, which no reducer of the counter follows. */
const unrelated = createAction<number>('other/unrelated');

/** Creates the counter slice of the tests, with a reducer of each kind. */
const createCounterSlice = () =>
  createPlainSlice({
    name: 'counter',
    initialState: INITIAL_COUNTER,
    reducers: {
      increment: state => ({ ...state, count: state.count + 1 }),
      add: (state, action: PayloadAction<number>) => ({
        ...state,
        count: state.count + action.payload
      }),
      rename: {
        reducer: (state, action: PayloadAction<string>) => ({ ...state, label: action.payload }),
        prepare: (first: string, last: string) => ({ payload: `${first} ${last}` })
      },
      keep: state => state
    },
    extraReducers: builder => {
      builder.addCase({ actionCreator: resetAll, reducer: () => INITIAL_COUNTER }).addMatcher({
        matcher: action => action.type.startsWith('counter/'),
        reducer: state => ({ ...state, label: `${state.label}!` })
      });
    }
  });

describe('createPlainSlice', () => {
  it('gives its initial state for an undefined state', () => {
    const slice = createCounterSlice();

    expect(slice.reducer(undefined, { type: '@@init' })).toBe(INITIAL_COUNTER);
    expect(slice.getInitialState()).toBe(INITIAL_COUNTER);
  });

  it('keeps its name, which prefixes the type of its actions', () => {
    const slice = createCounterSlice();

    expect(slice.name).toBe('counter');
    expect(slice.actions.increment.type).toBe('counter/increment');
    expect(slice.actions.add(2)).toEqual({ type: 'counter/add', payload: 2 });
  });

  it('creates action creators that match their own actions only', () => {
    const { actions } = createCounterSlice();

    expect(actions.add.match(actions.add(1))).toBe(true);
    expect(actions.add.match(actions.increment())).toBe(false);
    expect(actions.add.match({ type: 'counter/add' })).toBe(true);
  });

  it('builds the payload with the prepare of a reducer', () => {
    const { actions, reducer } = createCounterSlice();
    const action = actions.rename('Ada', 'Lovelace');

    expect(action).toEqual({ type: 'counter/rename', payload: 'Ada Lovelace' });
    expect(reducer(INITIAL_COUNTER, action).label).toBe('Ada Lovelace!');
  });

  it('passes the meta that a prepare builds to the reducer', () => {
    const slice = createPlainSlice({
      name: 'tagged',
      initialState: { label: '', author: '' },
      reducers: {
        tag: {
          reducer: (_state, action: PayloadAction<string, string, { author: string }>) => ({
            label: action.payload,
            author: action.meta.author
          }),
          prepare: (label: string, author: string) => ({ payload: label, meta: { author } })
        }
      }
    });
    const action = slice.actions.tag('a', 'Ada');

    expect(action).toEqual({ type: 'tagged/tag', payload: 'a', meta: { author: 'Ada' } });
    expect(slice.reducer(undefined, action)).toEqual({ label: 'a', author: 'Ada' });
  });

  it('applies the reducer of an action, then each matcher that accepts it', () => {
    const { actions, reducer } = createCounterSlice();

    expect(reducer(INITIAL_COUNTER, actions.add(3))).toEqual({ count: 3, label: '!' });
  });

  it('follows the actions of another slice that the builder adds', () => {
    const { reducer } = createCounterSlice();

    expect(reducer({ count: 4, label: 'four' }, resetAll())).toBe(INITIAL_COUNTER);
  });

  it('gives back the same state for an action it does not follow', () => {
    const { reducer } = createCounterSlice();
    const state: CounterState = { count: 4, label: 'four' };

    expect(reducer(state, unrelated(1))).toBe(state);
    expect(reducer(state, { type: 'counter' })).toBe(state);
    expect(reducer(state, { type: '' })).toBe(state);
  });

  it('never changes the state it receives', () => {
    const { actions, reducer } = createCounterSlice();
    const state = Object.freeze({ count: 1, label: 'one' });

    expect(() => reducer(state, actions.add(1))).not.toThrow();
    expect(state).toEqual({ count: 1, label: 'one' });
  });

  it('lets a store hold its reducer and dispatch its actions', () => {
    const { actions, reducer } = createCounterSlice();
    const store = configureStore({ reducer: { counter: reducer } });

    store.dispatch(actions.increment());
    store.dispatch(actions.add(2));

    expect(store.getState().counter).toEqual({ count: 3, label: '!!' });
  });

  it('refuses two reducers for the same type of action', () => {
    const create = () =>
      createPlainSlice({
        name: 'twice',
        initialState: 0,
        reducers: { bump: (state: number) => state + 1 },
        extraReducers: builder => {
          builder.addCase({
            actionCreator: createAction('twice/bump'),
            reducer: state => state - 1
          });
        }
      });

    expect(create).toThrow('A plain slice has two reducers for the action type "twice/bump".');
  });

  it('accepts a slice without reducers', () => {
    const slice = createPlainSlice({ name: 'empty', initialState: 'idle', reducers: {} });

    expect(slice.actions).toEqual({});
    expect(slice.reducer(undefined, { type: 'any' })).toBe('idle');
  });

  it('types the action creators as those of createSlice', () => {
    const { actions } = createCounterSlice();

    // @ts-expect-error The payload of `add` is a number.
    actions.add('2');
    // @ts-expect-error `rename` takes the two arguments of its prepare.
    actions.rename('Ada');
    expectTypeOf(actions.increment()).toEqualTypeOf<{
      payload: undefined;
      type: 'counter/increment';
    }>();
  });

  it('refuses at compile time a reducer that returns nothing', () => {
    const create = () =>
      createPlainSlice({
        name: 'draft',
        initialState: { count: 0 },
        reducers: {
          // @ts-expect-error A plain reducer returns the next state instead of changing a draft.
          increment: () => {}
        }
      });

    expect(create).not.toThrow();
  });
});
