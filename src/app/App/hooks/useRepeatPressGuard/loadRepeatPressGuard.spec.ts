import { guardRepeatPresses } from './guardRepeatPresses';
import { loadRepeatPressGuard } from './loadRepeatPressGuard';

describe('loadRepeatPressGuard', () => {
  it('loads the function that starts the guard', async () => {
    await expect(loadRepeatPressGuard()).resolves.toBe(guardRepeatPresses);
  });
});
