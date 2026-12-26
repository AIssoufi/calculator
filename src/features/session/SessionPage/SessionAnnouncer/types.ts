/** What a guest may do in the session at this moment. */
export interface Rights {
  /** Whether the connection of the session holds. */
  isOnline: boolean;
  /** Whether this browser may only watch, which holds only while online. */
  isReadOnly: boolean;
}

/** What the announcer remembers of the rights of this browser. */
export interface RightsMemory {
  /** Whether this browser could only watch the last time it was online. */
  wasReadOnly: boolean;
  /** What the live region says of the rights, empty when there is nothing to say. */
  announcement: string;
}
