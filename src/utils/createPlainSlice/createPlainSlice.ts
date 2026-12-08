import { createAction, type UnknownAction } from '@reduxjs/toolkit';

import type {
  AddMatcherParams,
  CreatePlainSliceOptions,
  PlainCaseReducer,
  PlainReducerBuilder,
  PlainSlice,
  PlainSliceReducers
} from './types';

/** Parameters of {@link addCaseReducer}. */
interface AddCaseReducerParams<State> {
  /** Reducers of the slice, by the type of their action. */
  caseReducers: Map<string, PlainCaseReducer<State>>;
  /** Type of the action. */
  type: string;
  /** Reducer of the action. */
  reducer: PlainCaseReducer<State>;
}

/** Keeps the reducer of a type of action; a second one for the same type is a mistake. */
const addCaseReducer = <State>({ caseReducers, type, reducer }: AddCaseReducerParams<State>) => {
  if (caseReducers.has(type)) {
    throw new Error(`A plain slice has two reducers for the action type "${type}".`);
  }

  caseReducers.set(type, reducer);
};

/**
 * Creates a Redux slice as `createSlice` of Redux Toolkit does, its action creators, `<name>/<key>`
 * types and `extraReducers` included, but without Immer: each reducer returns the next state
 * instead of changing a draft. Immer and `createSlice` weigh about 4.9 kB gzipped, which the main
 * script cannot afford under its budget (decision of issue #263).
 *
 * @param options - Name, initial state, reducers and extra reducers of the slice.
 * @returns The slice: its name, reducer, action creators and initial state.
 *
 * @example
 * const counterSlice = createPlainSlice({
 *   name: 'counter',
 *   initialState: { count: 0 },
 *   reducers: {
 *     add: (state, action: PayloadAction<number>) => ({ count: state.count + action.payload })
 *   }
 * });
 * counterSlice.reducer(undefined, counterSlice.actions.add(2)); // { count: 2 }
 */
export function createPlainSlice<
  State,
  Reducers extends PlainSliceReducers<State>,
  Name extends string = string
>({
  name,
  initialState,
  reducers,
  extraReducers
}: CreatePlainSliceOptions<State, Reducers, Name>): PlainSlice<State, Reducers, Name> {
  const caseReducers = new Map<string, PlainCaseReducer<State>>();
  const matchers: AddMatcherParams<State>[] = [];
  const actions: Record<string, unknown> = {};

  for (const [key, definition] of Object.entries(reducers)) {
    const type = `${name}/${key}`;

    if (typeof definition === 'function') {
      actions[key] = createAction(type);
      addCaseReducer({ caseReducers, type, reducer: definition as PlainCaseReducer<State> });
    } else {
      actions[key] = createAction(type, definition.prepare);
      addCaseReducer({
        caseReducers,
        type,
        reducer: definition.reducer as PlainCaseReducer<State>
      });
    }
  }

  const builder: PlainReducerBuilder<State> = {
    addCase: ({ actionCreator, reducer }) => {
      addCaseReducer({
        caseReducers,
        type: actionCreator.type,
        reducer: reducer as PlainCaseReducer<State>
      });

      return builder;
    },
    addMatcher: params => {
      matchers.push(params);

      return builder;
    }
  };

  extraReducers?.(builder);

  const reducer = (state: State | undefined = initialState, action: UnknownAction): State => {
    const caseReducer = caseReducers.get(action.type);
    const afterCase = caseReducer ? caseReducer(state, action) : state;

    return matchers.reduce(
      (next, { matcher, reducer: matcherReducer }) =>
        matcher(action) ? matcherReducer(next, action) : next,
      afterCase
    );
  };

  return {
    name,
    reducer,
    actions: actions as PlainSlice<State, Reducers, Name>['actions'],
    getInitialState: () => initialState
  };
}
