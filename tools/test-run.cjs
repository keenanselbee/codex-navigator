'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { finished } = require('node:stream/promises');

function createTestRun(scratch, prefix) {
  fs.mkdirSync(scratch, { recursive: true });
  const resolvedScratch = fs.realpathSync(scratch);
  if (resolvedScratch !== path.join(fs.realpathSync(path.dirname(scratch)), path.basename(scratch))) {
    throw new Error('Test scratch must be inside the repository: ' + scratch);
  }
  const directory = fs.mkdtempSync(path.join(scratch, prefix));
  const resolvedDirectory = fs.realpathSync(directory);
  const owned = fs.lstatSync(directory);

  function verifyRun() {
    const current = fs.lstatSync(directory);
    if (!current.isDirectory() || current.dev !== owned.dev || current.ino !== owned.ino
        || fs.realpathSync(directory) !== resolvedDirectory || path.dirname(resolvedDirectory) !== resolvedScratch) {
      throw new Error('Test output moved outside its original scratch directory: ' + directory);
    }
  }

  function clean(keep, evidence = []) {
    verifyRun();
    for (const [source, destination] of evidence) {
      const original = path.join(directory, source);
      const relative = path.relative(directory, original);
      if (!relative || relative === '..' || relative.startsWith('..' + path.sep)
          || destination !== path.basename(destination) || ['.', '..', ''].includes(destination)
          || fs.realpathSync(path.dirname(original)) !== path.join(resolvedDirectory, path.dirname(relative))) {
        throw new Error('Test evidence escaped its run: ' + original);
      }
      // Windows can briefly hold VS Code logs open after the host exits.
      const target = path.join(directory, destination);
      const logs = source === path.join('profile', 'logs') && destination === 'vscode-logs';
      for (let attempt = 0; ; attempt++) {
        try {
          fs.renameSync(original, target);
          break;
        } catch (error) {
          if (!logs || attempt >= 5 || !['EPERM', 'EBUSY'].includes(error.code)) throw error;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200 * (attempt + 1));
          verifyRun();
          if (fs.realpathSync(original) !== original || fs.existsSync(target)) throw error;
        }
      }
    }
    for (const name of fs.readdirSync(directory)) {
      if (keep.includes(name) || evidence.some(([, destination]) => destination === name)) continue;
      // Remove entries inside this run only. Junctions and symlinks are unlinked.
      fs.rmSync(path.join(directory, name), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  }

  return { directory, clean };
}

async function runLoggedHost(child, logPath, timeout, description) {
  const log = fs.createWriteStream(logPath);
  const written = finished(log);
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  const closed = new Promise((resolve, reject) => {
    let failure;
    const timer = setTimeout(() => {
      child.kill();
      child.stdout.destroy();
      child.stderr.destroy();
      log.end();
      reject(new Error(description + ' exceeded ' + timeout / 1000 + ' seconds.'));
    }, timeout);
    child.once('error', error => { failure ??= error; });
    child.once('close', code => {
      clearTimeout(timer);
      if (!log.writableEnded) log.end();
      if (failure) reject(failure);
      else if (code !== 0) reject(new Error(description + ' exited with ' + code + '.'));
      else resolve();
    });
  });
  try {
    await Promise.all([closed, written]);
  } catch (error) {
    // On an ordinary host failure the log may still be flushing.
    await written.catch(() => child.kill());
    throw error;
  }
}

function hostLogEvidence(directory) {
  const logs = path.join('profile', 'logs');
  return fs.existsSync(path.join(directory, logs)) ? [[logs, 'vscode-logs']] : [];
}

module.exports = { createTestRun, runLoggedHost, hostLogEvidence };
