'use strict';
const fs = require('node:fs'), path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { createTestPackage } = require('./test-package.cjs');
const { hash } = require('./release-evidence.cjs');
const { vscodeExecutable, vscodeCli } = require('./vscode-runtime.cjs');
const { createTestRun, runLoggedHost, hostLogEvidence } = require('./test-run.cjs');

async function testInstalledPackage(prepared, acceptance = {}) {
  const root = path.resolve(__dirname, '..'), scratch = path.join(root, '.codex-temp');
  const ownedPackage = prepared == null ? await createTestPackage() : undefined;
  const { fixture, archive, receipt } = prepared ?? ownedPackage;
  if (!fs.realpathSync(fixture).startsWith(fs.realpathSync(scratch) + path.sep)
      || path.dirname(fs.realpathSync(archive)) !== fs.realpathSync(fixture)) throw new Error('Prepared package escaped scratch.');
  if (hash(fs.readFileSync(archive)) !== receipt.sha256) throw new Error('Prepared archive no longer matches its receipt.');
  const developmentFixture = acceptance.fixture ?? path.join(root, 'tests', 'fixture');
  if (!fs.realpathSync(developmentFixture).startsWith(fs.realpathSync(root) + path.sep)) throw new Error('Acceptance fixture escaped the repository.');
  const run = createTestRun(scratch, 'installed-acceptance-');
  const testRoot = run.directory;
  console.log('Installed test profile: ' + testRoot);
  const profile = path.join(testRoot, 'profile'), extensions = path.join(testRoot, 'extensions');
  for (const directory of [profile, extensions]) {
    fs.mkdirSync(directory, { recursive: true });
    if (!fs.realpathSync(directory).startsWith(fs.realpathSync(scratch) + path.sep)) throw new Error('Installation fixture escaped scratch.');
  }
  const executable = vscodeExecutable();
  const cli = vscodeCli(executable);
  const scoped = ['--user-data-dir=' + profile, '--extensions-dir=' + extensions];
  const command = args => execFileSync(executable, [cli, ...scoped, ...args], { cwd: root, windowsHide: true, timeout: 60000,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', VSCODE_DEV: '' }, encoding: 'utf8', stdio: 'pipe' });
  const parent = path.join(testRoot, 'parent'); fs.mkdirSync(parent);
  execFileSync('git', ['init', '--quiet', parent], { windowsHide: true });
  const workspace = path.join(testRoot, 'test.code-workspace');
  fs.writeFileSync(workspace, JSON.stringify({ folders: [{ path: parent }], settings: { 'git.autofetch': false } }));
  fs.mkdirSync(path.join(profile, 'User'));
  const settingsPath = path.join(profile, 'User', 'settings.json');
  const settings = { 'window.confirmBeforeClose': 'never', 'window.confirmSaveUntitledWorkspace': false,
    'window.restoreWindows': 'none', 'window.closeWhenEmpty': true, 'telemetry.telemetryLevel': 'off',
    'update.mode': 'none', 'extensions.autoUpdate': false, 'codexNavigator.highlightDurationSeconds': 23 };
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  fs.writeFileSync(path.join(testRoot, 'archive-receipt.json'), JSON.stringify(receipt));
  fs.copyFileSync(path.join(fixture, 'package.json'), path.join(testRoot, 'expected-package.json'));
  const codexHome = path.join(testRoot, 'codex-home'); fs.mkdirSync(codexHome);
  const evidence = ['archive-receipt.json', 'expected-package.json'];
  for (const phase of acceptance.phases ?? ['installed', 'expired', 'active', 'damaged', 'reinstalled']) {
    if (phase === 'reinstalled') {
      console.log(command(['--uninstall-extension', 'keenanselbee.codex-navigator']));
      if (command(['--list-extensions']).split(/\r?\n/).includes('keenanselbee.codex-navigator')) throw new Error('Fixture uninstall did not remove the extension.');
      // Reset only ordinary Navigator settings, with every test host already closed.
      const current = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      for (const name of Object.keys(current)) if (name.startsWith('codexNavigator.')) delete current[name];
      fs.writeFileSync(settingsPath, JSON.stringify(current));
    }
    console.log(command(['--install-extension', archive, '--force']));
    const env = { ...process.env, ...acceptance.environment, CODEX_HOME: codexHome, REPO_COMPANION_ISOLATED_HOST: '1',
      REPO_COMPANION_TEST_ROOT: testRoot, REPO_COMPANION_TEST_SUITE: 'installed', REPO_COMPANION_TEST_PHASE: phase };
    delete env.ELECTRON_RUN_AS_NODE;
    const child = spawn(executable, [workspace, ...scoped, '--extensionDevelopmentPath=' + developmentFixture,
      '--disable-telemetry', '--disable-updates', '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--new-window'],
    { cwd: root, windowsHide: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const log = 'host-' + phase + '.log', resultName = 'result-' + phase + '.json';
    await runLoggedHost(child, path.join(testRoot, log), 90000, 'Installed test host');
    const result = path.join(testRoot, resultName);
    const failure = path.join(testRoot, 'failure.txt');
    if (fs.existsSync(failure)) throw new Error(fs.readFileSync(failure, 'utf8'));
    if (!fs.existsSync(result)) throw new Error('Installed fixture produced no result.');
    console.log(fs.readFileSync(result, 'utf8'));
    evidence.push(log, resultName);
  }
  console.log(command(['--uninstall-extension', 'keenanselbee.codex-navigator']));
  console.log('Disposable installed extension removed. Normal VS Code profile was not changed.');
  run.clean(evidence, hostLogEvidence(testRoot));
  ownedPackage?.clean();
  return testRoot;
}
module.exports = { testInstalledPackage };
if (require.main === module) testInstalledPackage().catch(error => { console.error(error.message); process.exitCode = 1; });
