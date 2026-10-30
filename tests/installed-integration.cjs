'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

exports.run = async function (_fixtureContext, vscode) {
  const root = process.env.REPO_COMPANION_TEST_ROOT, phase = process.env.REPO_COMPANION_TEST_PHASE;
  try {
    const extension = vscode.extensions.getExtension('keenanselbee.codex-navigator');
    assert.ok(extension.extensionPath.toLowerCase().startsWith(path.join(root, 'extensions').toLowerCase() + path.sep));
    const expected = JSON.parse(fs.readFileSync(path.join(root, 'archive-receipt.json'), 'utf8'));
    let verifiedFiles = 0;
    for (const [name, hash] of Object.entries(expected.files)) {
      if (!name.startsWith('extension/') || name === 'extension/package.json') continue;
      assert.equal(createHash('sha256').update(fs.readFileSync(path.join(extension.extensionPath, name.slice(10)))).digest('hex'), hash, 'installed ' + name);
      verifiedFiles++;
    }
    const expectedManifest = JSON.parse(fs.readFileSync(path.join(root, 'expected-package.json'), 'utf8'));
    assert.equal(extension.packageJSON.version, expected.version ?? '0.0.0');
    const installedManifest=JSON.parse(fs.readFileSync(path.join(extension.extensionPath, 'package.json'), 'utf8'));
    delete installedManifest.__metadata; // Added by VS Code's installer.
    assert.deepEqual(installedManifest, expectedManifest);
    // VS Code loads the entry point from its URI fsPath (lowercase drive on Windows).
    // Matching that spelling avoids observing a second CommonJS module instance.
    const { ChatSidebar } = require(path.join(extension.extensionUri.fsPath, 'dist/chat-sidebar'));
    const { ChatGoals } = require(path.join(extension.extensionUri.fsPath, 'dist/chat-goals'));
    ChatGoals.prototype.readRecency = async () => [];
    ChatGoals.prototype.read = async () => ({});
    const id = '00000000-0000-0000-0000-000000000001';
    const rows = [{ id, title: 'Free fixture chat', updatedAt: '2026-10-30T00:00:00.000Z', source: 'local' }];
    let context, profiles, sidebar;
    const original = ChatSidebar.prototype.resolveWebviewView;
    ChatSidebar.prototype.resolveWebviewView = function (view) {
      // Install bounded fixture inputs before resolve starts its asynchronous refresh.
      this.readStartup = async () => rows;
      this.readChats = async () => rows;
      this.activityReady = async () => ({ ready: true, message: 'Synthetic installed acceptance hooks are ready.' });
      original.call(this, view); context = this.context; profiles = this.profiles; sidebar = this;
    };
    await extension.activate();
    await vscode.commands.executeCommand('codexNavigator.chats.focus');
    const until = async check => {
      const end = Date.now() + 15000;
      while (Date.now() < end) { if (await check()) return; await new Promise(resolve => setTimeout(resolve, 60)); }
      throw new Error('Installed fixture timed out. ' + JSON.stringify({ active: extension.isActive, context: !!context }));
    };
    await until(() => context && profiles && sidebar.accounts);
    assert.equal(context.extensionMode, vscode.ExtensionMode.Production, 'loaded installed package, not development source');
    assert.equal(sidebar.license, undefined, 'free sidebar has no licensing service');
    assert.ok(!fs.existsSync(path.join(extension.extensionPath, 'dist', 'commercial')));
    assert.ok(!fs.readdirSync(path.join(extension.extensionPath, 'dist')).some(name => /^license.*\.js$/.test(name)));
    const keys = ['license.production.v1', 'license.sandbox.v1'];
    const recordsPath = path.join(root, 'obsolete-license-fixtures.json');
    const now = Date.now(), installationId = '00000000-0000-0000-0000-000000000002';
    const records = phase === 'installed' ? {
      expired: JSON.stringify({ version: 1, installationId, trialStartedAt: 1, observedAt: now, everActivated: false }),
      active: JSON.stringify({ version: 1, installationId, observedAt: now, everActivated: true,
        paid: { state: 'active', key: 'synthetic-obsolete-license', activationId: installationId, verifiedAt: now, expiresAt: now + 86400000 } }),
      damaged: '{obsolete-invalid-json',
    } : JSON.parse(fs.readFileSync(recordsPath, 'utf8'));
    if (phase === 'installed') fs.writeFileSync(recordsPath, JSON.stringify(records));
    const star = { 'local/00000000-0000-0000-0000-000000000001': 'Saved fixture chat' };
    const accountStore = sidebar.accounts.store;
    const claims = Buffer.from(JSON.stringify({ sub: 'fixture-user', email: 'fixture@example.invalid', chatgpt_account_id: 'fixture-workspace' })).toString('base64url');
    const auth = JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: 'header.' + claims + '.signature',
      access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', account_id: 'fixture-workspace' } });
    const preservedPath = path.join(root, 'expected-installation.json');
    if (phase === 'installed') {
      await profiles.update('starredChats.v1', star);
      await accountStore.enable();
      const account = await accountStore.capture(auth, true);
      assert.ok(account, 'saved synthetic account');
      fs.writeFileSync(preservedPath, JSON.stringify({ account }));
    } else {
      const prior = JSON.parse(fs.readFileSync(preservedPath, 'utf8'));
      assert.deepEqual(accountStore.list(), [prior.account], 'saved account survives restart and reinstall');
      assert.equal(await accountStore.load(prior.account.id), auth, 'saved credential survives');
      assert.deepEqual(profiles.get('starredChats.v1'), star, 'saved Navigator data survives');
      const record = phase === 'reinstalled' ? records.damaged : records[phase];
      for (const key of keys) assert.equal(await context.secrets.get(key), record, 'obsolete record survives activation untouched');
    }
    // Exercise a real row action while obsolete credentials remain present.
    await sidebar.refresh();
    await until(() => !sidebar.pending && !sidebar.setupRequired && sidebar.rows.some(row => row.id === id));
    await sidebar.receive({ type: 'action', action: 'pin', id, position: 0 });
    assert.ok(profiles.get('pinnedChats.v1', {})[id], 'free row action is available');
    await sidebar.receive({ type: 'action', action: 'pin', id, position: 0 });
    assert.equal(profiles.get('pinnedChats.v1', {})[id], undefined);
    if (phase !== 'installed') {
      const record = phase === 'reinstalled' ? records.damaged : records[phase];
      for (const key of keys) assert.equal(await context.secrets.get(key), record, 'row action leaves obsolete record untouched');
    }
    const next = { installed: 'expired', expired: 'active', active: 'damaged' }[phase];
    if (next) for (const key of keys) await context.secrets.store(key, records[next]);
    fs.writeFileSync(path.join(root, 'result-' + phase + '.json'), JSON.stringify({ phase, passed: true, vscode: vscode.version,
      verifiedFiles, manifestVerified: true, access: 'free', installedVersion: installedManifest.version, mode: 'Production',
      obsoleteLicenseRecord: phase === 'installed' ? 'seeded expired for restart' : phase === 'reinstalled' ? 'damaged' : phase,
      accountPreserved: true, navigatorDataPreserved: true, rowActionAvailable: true,
      scope: 'Receipt-verified VSIX in an isolated profile only. Synthetic hook readiness, chat rows, obsolete license records, and account credentials; no provider requests or normal installation changes.' }, null, 2));
  } catch (error) {
    fs.writeFileSync(path.join(root, 'failure.txt'), error.stack || String(error)); throw error;
  }
};
