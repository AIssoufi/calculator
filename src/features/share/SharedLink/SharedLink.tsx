import { useState } from 'react';

import { LazyChunk } from '../../../components/LazyChunk';
import { LazySharedCard } from '../SharedCard';
import { hasSharedLink } from '../utils/address';

/**
 * Loads the card of a shared calculation when the address of the page carries one, read once on
 * opening, and renders it in its place, above the body of the calculator. The card reads the link
 * itself, so that the main script holds nothing more than this test; a card that fails to load
 * renders nothing and leaves the link in the address, which a reload opens again (journal J83).
 */
export function SharedLink() {
  const [isShared] = useState(() => hasSharedLink(window.location.search));

  return isShared ? <LazyChunk chunk={LazySharedCard} /> : null;
}
