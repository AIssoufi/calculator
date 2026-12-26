import { type RefObject, useLayoutEffect } from 'react';

import { EXPRESSION_CLASS, KEYS_CLASS, SCREEN_CLASS } from '../../../../calculator/constants';
import {
  CARD_GAP_PROPERTY,
  CARD_TOP_PROPERTY,
  OVER_HEADER_ATTRIBUTE,
  OVERLAY_POSITION,
  PAGE_HEADER_SELECTOR
} from './constants';
import { getOverlayTop } from './utils';

/** Parameters of {@link useOverlayPlacement}. */
interface UseOverlayPlacementParams {
  /** The card, a child of the main landmark. */
  cardRef: RefObject<HTMLElement | null>;
  /** Whether the card shows: a card that closes stops following the page. @default true */
  isShown?: boolean;
}

/**
 * Places the card of a shared calculation over the screen of the calculator, where the styles lay
 * it over the page because the card and the body do not fit in the window together: at the top of
 * the screen, or from the top of the header when the card is higher than the room down to the keys,
 * or down to the expression of the screen in landscape, so that both stay uncovered wherever the
 * window allows it, and the keys keep their place (see {@link getOverlayTop}). The styles read the
 * place as `--shared-card-top`, from the top of the main landmark that holds the card, and
 * `data-over-header` marks a card that rises over the header. It follows the size of the window, of
 * the card, of the landmark, of the screen and of the keys, but never the expression, which moves
 * as the user types while the card must not (#462); where the card sits above the body instead,
 * both are removed. It stops following them once the card closes or unmounts, and then removes the
 * mark. Without a card, its landmark, a screen or the header of the page, it does nothing.
 *
 * The observer of the sizes places the card once more before its first paint: by then, the screen
 * shows the shared calculation, whose expression the first place needs.
 *
 * @param params - The card, a child of the main landmark, and whether it shows.
 */
export const useOverlayPlacement = ({
  cardRef,
  isShown = true
}: UseOverlayPlacementParams): void => {
  useLayoutEffect(() => {
    const card = cardRef.current;
    const landmark = card?.parentElement;
    const screen = landmark?.querySelector(`.${SCREEN_CLASS}`);
    const keys = landmark?.querySelector(`.${KEYS_CLASS}`);
    const expression = screen?.querySelector(`.${EXPRESSION_CLASS}`);
    const header = document.querySelector(PAGE_HEADER_SELECTOR);

    if (!isShown || !card || !landmark || !screen || !header) {
      return undefined;
    }

    const place = () => {
      const style = getComputedStyle(card);
      const isOverlay = style.position === OVERLAY_POSITION;

      if (!isOverlay) {
        card.style.removeProperty(CARD_TOP_PROPERTY);
        card.removeAttribute(OVER_HEADER_ATTRIBUTE);

        return;
      }

      const headerBox = header.getBoundingClientRect();
      const top = getOverlayTop({
        screen: screen.getBoundingClientRect(),
        header: headerBox,
        keys: keys?.getBoundingClientRect(),
        expression: expression?.getBoundingClientRect(),
        cardHeight: card.getBoundingClientRect().height,
        gap: Number.parseFloat(style.getPropertyValue(CARD_GAP_PROPERTY))
      });

      if (top !== null) {
        const isOverHeader = top < headerBox.bottom;

        card.style.setProperty(
          CARD_TOP_PROPERTY,
          `${top - landmark.getBoundingClientRect().top}px`
        );
        card.toggleAttribute(OVER_HEADER_ATTRIBUTE, isOverHeader);
      }
    };

    place();

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;

    for (const element of [card, landmark, screen, keys]) {
      if (element) {
        observer?.observe(element);
      }
    }

    window.addEventListener('resize', place);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', place);
      card.removeAttribute(OVER_HEADER_ATTRIBUTE);
    };
  }, [cardRef, isShown]);
};
