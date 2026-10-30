'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { hash, revision, testSourceState, payload, inspectVsix } = require('./release-evidence.cjs');

async function packageExtension(root, { testBuild = false } = {}) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  if (!/^\d+\.\d\.\d$/.test(manifest.version) || manifest.version !== lock.version
      || manifest.version !== lock.packages?.['']?.version) {
    throw new Error('Set matching release versions in package.json and the lockfile root.');
  }
  const output = path.join(root, 'dist', `codex-navigator-${manifest.version}.vsix`);
  if (fs.existsSync(output) || fs.existsSync(output + '.json')) {
    throw new Error(`Version ${manifest.version} is already packaged. Keep that artifact and choose a new version for changed contents.`);
  }
  // An explicit local test keeps exact working-tree evidence; normal releases still require clean commits.
  const sourceState = testBuild ? testSourceState(root) : undefined;
  const revisions = { public: sourceState?.baseRevision ?? revision(root) };
  require('./build.cjs').build(root);
  const expected = payload(root);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  const temporary = path.join(path.dirname(output), `.package-${randomUUID()}.vsix`);
  try {
    const result = spawnSync(process.execPath, [require.resolve('@vscode/vsce/vsce'), 'package',
      '--no-dependencies', '--no-rewrite-relative-links', '--no-gitHubIssueLinking', '--no-gitLabIssueLinking',
      '--out', temporary], { cwd: root, windowsHide: true, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Packaging failed (${result.status ?? result.signal}).`);
    const files = await inspectVsix(temporary, expected, { universal: true });
    const publicChanged = testBuild ? JSON.stringify(testSourceState(root)) !== JSON.stringify(sourceState) : revision(root) !== revisions.public;
    if (publicChanged || JSON.stringify([...payload(root)]) !== JSON.stringify([...expected])) {
      throw new Error('Release inputs changed during packaging. Review and retry with stable inputs.');
    }
    const receipt = { version: manifest.version, target: 'universal', access: 'free',
      ...(testBuild ? { testBuild: true, sourceState } : {}),
      revisions, sha256: hash(fs.readFileSync(temporary)), files, createdAt: new Date().toISOString() };
    // Publish without overwriting an artifact produced by another package process.
    fs.linkSync(temporary, output);
    fs.writeFileSync(output + '.json', JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
    console.log(`${testBuild ? 'Uncommitted local test' : 'Release'} artifact: ${output}`);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

module.exports = { packageExtension };
if (require.main === module) {
  if (process.argv.slice(2).some(arg => arg !== '--test-build')) throw new Error('Unknown packaging option.');
  packageExtension(path.resolve(__dirname, '..'), { testBuild: process.argv.includes('--test-build') })
    .catch(error => { console.error(error.message); process.exitCode = 1; });
}
