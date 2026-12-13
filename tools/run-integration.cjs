'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { vscodeExecutable } = require('./vscode-runtime.cjs');
const { createTestRun, runLoggedHost, hostLogEvidence } = require('./test-run.cjs');

async function main() {
  // VS Code terminals may inherit this from a CLI launcher. The test host is Electron.
  delete process.env.ELECTRON_RUN_AS_NODE;
  const root = path.resolve(__dirname, '..');
  const run = createTestRun(path.join(root, '.codex-temp'), 'integration-');
  const testRoot = run.directory;
  console.log(`Isolated integration profile: ${testRoot}`);
  const parent = path.join(testRoot, 'parent');
  const nested = path.join(parent, 'private');
  for (const directory of [parent, nested]) {
    fs.mkdirSync(directory, { recursive: true });
    execFileSync('git', ['init', '--quiet', directory], { windowsHide: true });
  }
  fs.writeFileSync(path.join(parent, '.gitignore'), 'private/\n');
  fs.writeFileSync(path.join(parent, 'parent.txt'), 'Parent test input\n');
  fs.writeFileSync(path.join(nested, 'private.txt'), 'Nested test input\n');
  const codexHome = path.join(testRoot, 'codex-home');
  const sessions = path.join(codexHome, 'sessions', '2026', '09', '11');
  fs.mkdirSync(sessions, { recursive: true });
  for (const [id, cwd] of [['00000000-0000-0000-0000-000000000001', parent], ['00000000-0000-0000-0000-000000000002', nested]]) {
    fs.writeFileSync(path.join(sessions, `rollout-${id}.jsonl`), JSON.stringify({ type: 'session_meta', payload: { id, cwd, source: 'vscode' } }) + '\n');
  }
  const workspace = path.join(testRoot, 'test.code-workspace');
  fs.writeFileSync(workspace, JSON.stringify({ folders: [{ path: parent, name: 'Parent' }, { path: nested, name: 'Parent - Private' }], settings: {
    'git.openRepositoryInParentFolders': 'never', 'git.autofetch': false,
    'scm.repositories.selectionMode': 'multiple', 'security.workspace.trust.enabled': false,
    'telemetry.telemetryLevel': 'off', 'window.restoreWindows': 'none',
    'codexNavigator.instructionRouting': false,
    'codexNavigator.highlightOnlyLastViewedChat': false,
  } }, null, 2));
  const executable = vscodeExecutable();
  const userDirectory = path.join(testRoot, 'profile', 'User');
  fs.mkdirSync(userDirectory, { recursive: true });
  fs.writeFileSync(path.join(userDirectory, 'settings.json'), JSON.stringify({
    'window.confirmBeforeClose': 'never', 'window.confirmSaveUntitledWorkspace': false,
    'window.restoreWindows': 'none', 'window.closeWhenEmpty': true,
    'telemetry.telemetryLevel': 'off', 'update.mode': 'none',
    'codexNavigator.notificationSounds': false, 'codexNavigator.notificationsOnlyWhenUnfocused': false,
  }, null, 2));
  const evidence = ['free-window-passed.json'];
  for (const phase of ['initial', 'restart']) {
    // --extensionTestsPath deliberately forces in-memory VS Code storage. A normal
    // isolated development host is required to test real restart persistence.
    const child = spawn(executable, [workspace,
      '--extensionDevelopmentPath=' + root,
      '--extensionDevelopmentPath=' + path.join(root, 'tests', 'fixture'),
      '--user-data-dir=' + path.join(testRoot, 'profile'),
      '--extensions-dir=' + path.join(testRoot, 'extensions'),
      '--disable-extensions', '--disable-telemetry', '--disable-updates',
      '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--new-window',
    ], {
      windowsHide: process.env.REPO_COMPANION_VISIBLE_TEST_HOST !== '1', stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, CODEX_HOME: codexHome, REPO_COMPANION_ISOLATED_HOST: '1',
        REPO_COMPANION_TEST_SUITE: 'sidebar', REPO_COMPANION_TEST_ROOT: testRoot, REPO_COMPANION_TEST_PHASE: phase },
    });
    const log = `host-${phase}.log`, result = `result-${phase}.json`;
    await runLoggedHost(child, path.join(testRoot, log), 150000, 'Isolated test host');
    const resultPath = path.join(testRoot, result);
    const failure = path.join(testRoot, 'failure.txt');
    if (fs.existsSync(failure)) throw new Error(fs.readFileSync(failure, 'utf8'));
    if (!fs.existsSync(resultPath)) throw new Error(`No test result; inspect ${testRoot}`);
    console.log(fs.readFileSync(resultPath, 'utf8'));
    evidence.push(log, result);
  }
  run.clean(evidence, hostLogEvidence(testRoot));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
