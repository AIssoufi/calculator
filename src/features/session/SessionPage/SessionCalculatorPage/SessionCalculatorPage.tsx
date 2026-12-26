import { useSyncExternalStore, type ComponentProps } from 'react';

import { CalculatorPage } from '../../../../app/App/CalculatorPage';
import { NO_KEY_LIGHTS } from '../../client/constants';
import type { KeyLightSource } from '../../client/types';
import { KeyLightsProvider } from '../KeyLightsProvider';

/** Props of {@link SessionCalculatorPage}: those of the page of the calculator, and the lights. */
interface SessionCalculatorPageProps extends ComponentProps<typeof CalculatorPage> {
  /** Where the keys that the session lights come from: its client. No lit key by default. */
  keyLights?: KeyLightSource;
}

/** A source without lights, for a calculator that no one shares yet, or any more. */
const NO_SOURCE: KeyLightSource = {
  getKeyLights: () => NO_KEY_LIGHTS,
  subscribeKeyLights: () => () => {}
};

/**
 * Renders the page of the calculator as a session shows it: the same page, whose keys light up when
 * the others press them. The session uses it before it starts and once it is over too, without
 * lights, so that the page stays the same one on screen and keeps its focus. It follows the lights
 * itself, so that a light renders the keys only, not the page of the session. Must be rendered
 * inside a react-redux `<Provider>`.
 */
export function SessionCalculatorPage({
  keyLights = NO_SOURCE,
  ...pageProps
}: SessionCalculatorPageProps) {
  const lights = useSyncExternalStore(keyLights.subscribeKeyLights, keyLights.getKeyLights);

  return (
    <KeyLightsProvider lights={lights}>
      <CalculatorPage {...pageProps} />
    </KeyLightsProvider>
  );
}
