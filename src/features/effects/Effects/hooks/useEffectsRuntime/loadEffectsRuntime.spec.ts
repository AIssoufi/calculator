import { createEffectsRuntime } from '../../../createEffectsRuntime';
import { loadEffectsRuntime } from './loadEffectsRuntime';

describe('loadEffectsRuntime', () => {
  it('loads the function that creates the engines of the page', async () => {
    await expect(loadEffectsRuntime()).resolves.toBe(createEffectsRuntime);
  });
});
