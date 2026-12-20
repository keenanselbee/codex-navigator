import { createHash, randomUUID } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { prepareReservationHelper } from './agent-helper';
import { folderKey, listWorktrees, repositoryIdentity } from './dashboard-data';
import { codexHome, SessionIndex } from './scope-store';

const database = (home: string) => path.join(home, 'codex-navigator', 'work-reservations.sqlite');
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const key = (root: string) => folderKey(realpathSync(root));
type Reservation = { folder: string; generation: string };

// The dashboard can review interrupted work even after guidance is turned off.
// Never create a database or expose the release token while reading a snapshot.
export function reservations(home: string, repo: string, chats: readonly { id: string; title: string }[] = []) {
  const result = new Map<string, { generation: string; started: number; title?: string }>();
  if (!existsSync(database(home))) return result;
  const db = new DatabaseSync(database(home), { readOnly: true });
  try {
    const rows = db.prepare('SELECT folder, owner, generation, started FROM reservations WHERE repo = ?').all(repo);
    if (!rows.length) return result;
    const names = new Map(chats.map(chat => [digest(chat.id.replace(/^local\//, '').toLowerCase()), chat.title]));
    for (const row of rows) {
      result.set(String(row.folder), { generation: String(row.generation), started: Number(row.started),
        title: names.get(String(row.owner)) });
    }
    return result;
  } finally { db.close(); }
}

// Only the host calls this after a user confirms the specific reservation.
export async function clearReservation(home: string, repo: string, root: string, generation: string, missingFolder?: string) {
  if (!existsSync(database(home)) || await repositoryIdentity(root) !== repo) return false;
  if (missingFolder !== undefined) {
    // Use a surviving checkout to verify the repository and recheck after confirmation.
    const { registered } = await listWorktrees(root);
    if (!registered.has(folderKey(root)) || registered.has(missingFolder)) return false;
  }
  const db = new DatabaseSync(database(home));
  try {
    return db.prepare('DELETE FROM reservations WHERE repo = ? AND folder = ? AND generation = ?')
      .run(repo, missingFolder ?? key(root), generation).changes === 1;
  } finally { db.close(); }
}

const handoff = 'In Navigator, open Work folders to prepare a separate folder, then start a new chat there.';

export async function coordinate(args: string[], home = codexHome(), id = process.env.CODEX_THREAD_ID,
  workingDirectory = process.cwd()) {
  const [action, root, token] = args;
  if (!root || !path.isAbsolute(root) || /[\r\n\0]/.test(root) ||
      !(action === 'reserve' && args.length === 2 || ['check', 'release'].includes(action) && args.length === 3 && token)) {
    throw Error('Expected reserve <exact Git root>, check <root> <token>, or release <root> <token>.');
  }
  if (!path.isAbsolute(home) || !id || !(await new SessionIndex(home).get(id))) {
    throw Error('A verified local VS Code chat is required.');
  }
  if (action !== 'release') {
    const plan = prepareReservationHelper(home);
    if (!plan.present || plan.before !== plan.after || realpathSync(plan.destination) !== realpathSync(__dirname)) {
      throw Error('Check folder reservations in Navigator setup.');
    }
  }
  const canonical = realpathSync(root);
  const folder = folderKey(canonical);
  if (action !== 'release' && key(workingDirectory) !== folder) {
    throw Error('The current directory differs from the requested checkout. Verify the working folder.');
  }
  const repo = await repositoryIdentity(canonical), owner = digest(id.toLowerCase());
  if (key(root) !== folder) throw Error('Folder changed. Check the checkout.');
  if (action !== 'reserve' && !existsSync(database(home))) throw Error('No matching reservation.');
  const db = new DatabaseSync(database(home));
  try {
    db.exec('PRAGMA busy_timeout = 1500');
    if (action === 'release') {
      const removed = db.prepare('DELETE FROM reservations WHERE repo = ? AND folder = ? AND owner = ? AND generation = ?')
        .run(repo, folder, owner, digest(token));
      if (!removed.changes) throw Error('Reservation changed. Review Work folders.');
      return { status: 'released' };
    }
    if (action === 'reserve') {
      // Both uniqueness checks must happen in the same statement across processes.
      db.exec(`CREATE TABLE IF NOT EXISTS reservations (
        repo TEXT NOT NULL, folder TEXT NOT NULL, owner TEXT NOT NULL, generation TEXT NOT NULL,
        started INTEGER NOT NULL, PRIMARY KEY (repo, folder), UNIQUE (repo, owner))`);
      const next = randomUUID();
      const inserted = db.prepare('INSERT INTO reservations VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
        .run(repo, folder, owner, digest(next), Date.now());
      if (inserted.changes) return { status: 'reserved', root: canonical, token: next };
    }
    const row = db.prepare('SELECT folder, generation FROM reservations WHERE repo = ? AND owner = ?').get(repo, owner) as Reservation | undefined;
    if (action === 'check' && row?.folder === folder && row.generation === digest(token)) {
      return { status: 'verified', root: canonical };
    }
    if (row || action === 'check') throw Error('Check the original reservation and token. Review Work folders before continuing.');
    throw Error('Another chat reserved this folder. ' + handoff);
  } finally { db.close(); }
}

if (require.main === module) {
  coordinate(process.argv.slice(2)).then(result => {
    process.stdout.write(JSON.stringify(result) + '\n');
  }).catch(error => {
    process.stderr.write('Stop before editing. ' + error.message + '\n');
    process.exitCode = 1;
  });
}
