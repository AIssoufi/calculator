/** Parameters of {@link mergeState}. */
interface MergeStateParams<State extends object> {
  /** State of a slice, which is left as it is. */
  state: Readonly<State>;
  /** Fields to change, with their new values. */
  changes: Partial<State>;
}

/**
 * Gives the state of a slice with some fields changed, as a reducer of `createSlice` that assigns
 * them to its draft: the same state when every field already has its value, so that no selector
 * and no component sees a change, and a new object otherwise.
 *
 * @returns The state as it was, or a new state with the changes.
 *
 * @example
 * mergeState({ state: { open: true, id: 'a' }, changes: { open: true } }); // the same object
 * mergeState({ state: { open: true, id: 'a' }, changes: { id: 'b' } }); // { open: true, id: 'b' }
 */
export const mergeState = <State extends object>({
  state,
  changes
}: MergeStateParams<State>): State => {
  const isUnchanged = Object.entries(changes).every(([key, value]) =>
    Object.is(state[key as keyof State], value)
  );

  return isUnchanged ? (state as State) : { ...state, ...changes };
};
