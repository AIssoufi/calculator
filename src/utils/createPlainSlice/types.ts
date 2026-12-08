import type {
  Action,
  CaseReducerActions,
  PayloadAction,
  PrepareAction,
  UnknownAction
} from '@reduxjs/toolkit';

/**
 * A reducer of a plain slice: it returns the next state, a new object for a change, and never
 * changes the state it receives, which no Immer draft protects.
 */
export type PlainCaseReducer<State, ReducerAction extends Action = UnknownAction> = (
  state: Readonly<State>,
  action: ReducerAction
) => State;

/**
 * A reducer whose action creator builds its payload from its own arguments, such as the time of
 * the change, as the `prepare` of `createSlice` does.
 */
export interface PlainCaseReducerWithPrepare<State, ReducerAction extends PayloadAction> {
  /** Reducer of the action. */
  reducer: PlainCaseReducer<State, ReducerAction>;
  /** Builds the payload of the action from the arguments of its action creator. */
  prepare: PrepareAction<ReducerAction['payload']>;
}

/**
 * An action with any payload: `any` lets each reducer type its own payload, as the reducers of
 * `createSlice` do.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPayloadAction = PayloadAction<any>;

/** An action that a `prepare` builds, which may carry a `meta` and an `error` besides its payload. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPreparedAction = PayloadAction<any, string, any, any>;

/** The reducers of a plain slice, by the name of their action. */
export type PlainSliceReducers<State> = Record<
  string,
  PlainCaseReducer<State, AnyPayloadAction> | PlainCaseReducerWithPrepare<State, AnyPreparedAction>
>;

/** An action creator, which a reducer of another slice can follow. */
export type ActionCreatorLike = ((...args: never[]) => Action) & {
  /** Type of the actions it creates. */
  type: string;
};

/** Parameters of {@link PlainReducerBuilder.addCase}. */
export interface AddCaseParams<State, Creator extends ActionCreatorLike> {
  /** Action creator, often of another slice, whose actions the reducer follows. */
  actionCreator: Creator;
  /** Reducer of those actions. */
  reducer: PlainCaseReducer<State, ReturnType<Creator>>;
}

/** Parameters of {@link PlainReducerBuilder.addMatcher}. */
export interface AddMatcherParams<State> {
  /** Tells whether the reducer follows an action. */
  matcher: (action: UnknownAction) => boolean;
  /** Reducer of the actions the matcher accepts. */
  reducer: PlainCaseReducer<State, UnknownAction>;
}

/** Adds to a plain slice the reducers of actions that it does not create, as `extraReducers`. */
export interface PlainReducerBuilder<State> {
  /** Follows the actions of one action creator; one reducer per type of action. */
  addCase: <Creator extends ActionCreatorLike>(
    params: AddCaseParams<State, Creator>
  ) => PlainReducerBuilder<State>;
  /** Follows every action a matcher accepts, after the reducer of its type, in the order added. */
  addMatcher: (params: AddMatcherParams<State>) => PlainReducerBuilder<State>;
}

/** Options of {@link createPlainSlice}. */
export interface CreatePlainSliceOptions<
  State,
  Reducers extends PlainSliceReducers<State>,
  Name extends string
> {
  /** Name of the slice, which prefixes the type of its actions: `<name>/<reducer>`. */
  name: Name;
  /** State before any action, which the reducer gives for an `undefined` state. */
  initialState: State;
  /** Reducers of the actions of the slice, by the name of their action. */
  reducers: Reducers;
  /** Adds the reducers of actions that other slices create. */
  extraReducers?: (builder: PlainReducerBuilder<State>) => void;
}

/** A slice made by {@link createPlainSlice}, shaped as the one `createSlice` returns. */
export interface PlainSlice<
  State,
  Reducers extends PlainSliceReducers<State>,
  Name extends string
> {
  /** Name of the slice. */
  name: Name;
  /** Reducer of the slice, which the store holds under its key. */
  reducer: (state: State | undefined, action: UnknownAction) => State;
  /** Action creators, one per reducer, typed as those of `createSlice`. */
  actions: CaseReducerActions<Reducers, Name>;
  /** Gives the state before any action. */
  getInitialState: () => State;
}
