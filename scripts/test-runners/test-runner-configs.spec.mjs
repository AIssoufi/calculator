import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// The settings that the configurations of the test runners read from the environment, cleared
// before each load, so that a test sees only the values it sets, on the CI as on a laptop.
const SETTINGS_FROM_THE_ENVIRONMENT = ['CI', 'E2E_DEV_SERVER', 'E2E_BASE_URL'];

const PLAYWRIGHT_CONFIG_URL = new URL('../../playwright.config.js', import.meta.url);
const VITE_CONFIG_URL = new URL('../../vite.config.js', import.meta.url);

const DEPLOYMENT_URL = 'https://calculator-preview.example.workers.dev/';

// Most workers of a local run: two for Vitest, one for Playwright.
const LOCAL_VITEST_MAX_WORKERS = 2;
const LOCAL_PLAYWRIGHT_WORKERS = 1;

let loadCount = 0;

/**
 * Loads a configuration file again, as a test runner would with the given environment, then puts
 * the environment of the process back.
 *
 * @param {{ url: URL, env?: Record<string, string> }} params - Address of the configuration file,
 * and the settings of the environment to load it with; the others of
 * `SETTINGS_FROM_THE_ENVIRONMENT` are unset.
 * @returns {Promise<Record<string, any>>} The configuration that the file exports.
 */
const loadConfig = async ({ url, env = {} }) => {
  const savedEnvironment = Object.fromEntries(
    SETTINGS_FROM_THE_ENVIRONMENT.map(name => [name, process.env[name]])
  );

  for (const name of SETTINGS_FROM_THE_ENVIRONMENT) {
    delete process.env[name];
  }

  Object.assign(process.env, env);
  loadCount += 1;

  try {
    // A new query makes Node.js evaluate the file again, with the environment of this load.
    const configModule = await import(`${url.href}?load=${loadCount}`);

    return configModule.default;
  } finally {
    for (const [name, value] of Object.entries(savedEnvironment)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  }
};

const getProjectNames = config => config.projects.map(({ name }) => name);

const getServerCommands = config => (config.webServer ?? []).map(({ command }) => command);

const isPreviewCommand = command => command.includes('pnpm preview');

const isDevServerCommand = command => command.includes('pnpm start');

describe('playwright.config.js', () => {
  it('runs one worker and the preview server alone outside the CI', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL });
    const commands = getServerCommands(config);

    assert.equal(config.workers, LOCAL_PLAYWRIGHT_WORKERS);
    assert.deepEqual(getProjectNames(config), ['chromium']);
    assert.equal(commands.length, 1);
    assert.ok(isPreviewCommand(commands[0]), commands[0]);
    assert.equal(config.forbidOnly, false);
  });

  it('keeps the default workers of Playwright and starts the dev server too on the CI', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { CI: 'true' } });
    const commands = getServerCommands(config);

    assert.equal(config.workers, undefined);
    assert.deepEqual(getProjectNames(config), ['chromium', 'dev-server']);
    assert.equal(commands.length, 2);
    assert.ok(isPreviewCommand(commands[0]), commands[0]);
    assert.ok(isDevServerCommand(commands[1]), commands[1]);
    assert.equal(config.forbidOnly, true);
  });

  it('reads any non-empty CI as the CI, as Playwright does', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { CI: 'false' } });

    assert.equal(config.workers, undefined);
    assert.equal(config.forbidOnly, true);
  });

  it('reads an empty CI as a local run', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { CI: '' } });

    assert.equal(config.workers, LOCAL_PLAYWRIGHT_WORKERS);
    assert.deepEqual(getProjectNames(config), ['chromium']);
  });

  it('starts the dev server and its spec locally with E2E_DEV_SERVER, on one worker', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { E2E_DEV_SERVER: '1' } });
    const commands = getServerCommands(config);

    assert.equal(config.workers, LOCAL_PLAYWRIGHT_WORKERS);
    assert.deepEqual(getProjectNames(config), ['chromium', 'dev-server']);
    assert.equal(commands.length, 2);
    assert.ok(isDevServerCommand(commands[1]), commands[1]);
  });

  it('leaves the dev server out with an empty E2E_DEV_SERVER', async () => {
    const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { E2E_DEV_SERVER: '' } });

    assert.deepEqual(getProjectNames(config), ['chromium']);
    assert.equal(getServerCommands(config).length, 1);
  });

  it('starts no server and leaves the dev server spec out against a deployment', async () => {
    const environments = [
      { E2E_BASE_URL: DEPLOYMENT_URL },
      { E2E_BASE_URL: DEPLOYMENT_URL, CI: 'true' },
      { E2E_BASE_URL: DEPLOYMENT_URL, E2E_DEV_SERVER: '1' }
    ];

    for (const env of environments) {
      const config = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env });

      assert.equal(config.webServer, undefined, JSON.stringify(env));
      assert.deepEqual(getProjectNames(config), ['chromium'], JSON.stringify(env));
      assert.equal(config.use.baseURL, DEPLOYMENT_URL, JSON.stringify(env));
    }
  });

  it('lets every test run beside the others of its file, so that the shards split by test', async () => {
    const localConfig = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL });
    const ciConfig = await loadConfig({ url: PLAYWRIGHT_CONFIG_URL, env: { CI: 'true' } });

    assert.equal(localConfig.fullyParallel, true);
    assert.equal(ciConfig.fullyParallel, true);
  });
});

describe('vite.config.js', () => {
  it('runs two Vitest workers at most outside the CI', async () => {
    const config = await loadConfig({ url: VITE_CONFIG_URL });

    assert.equal(config.test.maxWorkers, LOCAL_VITEST_MAX_WORKERS);
  });

  it('keeps the default workers of Vitest on the CI', async () => {
    const config = await loadConfig({ url: VITE_CONFIG_URL, env: { CI: 'true' } });

    assert.equal(config.test.maxWorkers, undefined);
  });

  it('reads an empty CI as a local run', async () => {
    const config = await loadConfig({ url: VITE_CONFIG_URL, env: { CI: '' } });

    assert.equal(config.test.maxWorkers, LOCAL_VITEST_MAX_WORKERS);
  });
});
