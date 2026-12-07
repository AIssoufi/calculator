// The code of the share feature that loads on demand, in a single chunk: the card of a shared
// calculation and the Share dialog both read and write links, and a chunk of that code of its own,
// shared by two chunks, would make the bundler move modules of the main script into a chunk that
// the page loads at once.
export { SharedCard } from './SharedCard/SharedCard';
export { ShareDialog } from './ShareDialog/ShareDialog';
