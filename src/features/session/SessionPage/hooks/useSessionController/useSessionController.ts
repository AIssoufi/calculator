import { useEffect, useState, useSyncExternalStore } from 'react';

import type { SessionController, SessionView } from '../../../client/types';

/** Parameters of {@link useSessionController}. */
export interface UseSessionControllerParams {
  /**
   * Creates the client of the session, which must do nothing before it starts: called once, when
   * the page is first rendered.
   */
  create: () => SessionController;
}

/** What {@link useSessionController} gives. */
export interface UseSessionControllerResult {
  /** What the page shows. */
  view: SessionView;
  /** The client, which the buttons of the page drive. */
  controller: SessionController;
}

/**
 * Creates the client of a session with the page, starts it once the page is mounted, and stops
 * it, with its connection, its timers and its listeners, when the page goes. Under
 * `<StrictMode>`, the client stops and starts again.
 *
 * @returns What the page shows, and the client.
 */
export const useSessionController = ({
  create
}: UseSessionControllerParams): UseSessionControllerResult => {
  const [controller] = useState(create);

  useEffect(() => {
    controller.start();

    return () => {
      controller.stop();
    };
  }, [controller]);

  const view = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  return { view, controller };
};
