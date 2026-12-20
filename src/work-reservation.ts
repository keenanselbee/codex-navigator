import { createHash, randomUUID } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { prepareReservationHelper } from './agent-helper';
import { checkoutIdentity, folderKey, listWorktrees } from './dashboard-data';
import { codexHome, SessionIndex } from './scope-store';

const database = (home: string) => path.join(home, 'codex-navigator', 'work-reservations.sqlite');
const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const key = (root: string) => folderKey(realpathSync(root));
type Reservation = { folder: string; generation: string; checkout?: string };
type Location = { root: string; checkout?: string };
type Review = {
  generation: string; started: number; title?: string; moved: boolean;
  replaced?: { folder: string; root: string; checkout: string };
};

// Outside the dashboard's status limit, read only checkout identities. An
// unreadable checkout must prevent a "missing" verdict.
async function allLocations(repo: string, registered: Map<string, string>, known: readonly Location[], signal?: AbortSignal) {
  const locations = new Map(known.map(item => [folderKey(item.root), item]));
  for (const [id, root] of registered) {
    if (locations.get(id)?.checkout) continue;
    signal?.throwIfAborted();
    const identity = await checkoutIdentity(root, signal);
    if (identity.repo !== repo) throw Error('Work folder changed. Refresh Work folders.');
    locations.set(id, { root, checkout: identity.checkout });
  }
  return [...locations.values()];
}

// Never create a database or expose a release token while reading a snapshot.
function readReservations(home: string, repo: string, chats: readonly { id: string; title: string }[]) {
  if (!existsSync(database(home))) return [];
  const db = new DatabaseSync(database(home), { readOnly: true });
  try {
    // Older databases can still be reviewed before their first new reservation.
    const rows = db.prepare('SELECT * FROM reservations WHERE repo = ?').all(repo);
    if (!rows.length) return [];
    const names = new Map(chats.map(chat => [digest(chat.id.replace(/^local\//, '').toLowerCase()), chat.title]));
    return rows.map(row => ({
      folder: String(row.folder), checkout: typeof row.checkout === 'string' ? row.checkout : undefined,
      generation: String(row.generation), started: Number(row.started), title: names.get(String(row.owner)),
    }));
  } finally { db.close(); }
}

function matchReservations(rows: ReturnType<typeof readReservations>, locations: readonly Location[]) {
  const result = new Map<string, Review>();
  const paths = new Map(locations.map(item => [folderKey(item.root), item]));
  const checkouts = new Map(locations.map(item => [item.checkout, item]));
  for (const { folder, checkout, ...record } of rows) {
    const current = checkout && checkouts.get(checkout);
    const replacement = paths.get(folder);
    if (checkout && !current && replacement?.checkout) {
      // The new occupant might have its own reservation. Keep the two reviews distinct.
      result.set('replaced-' + folder, { ...record, moved: false,
        replaced: { folder, root: replacement.root, checkout: replacement.checkout } });
    } else {
      const id = current ? folderKey(current.root) : folder;
      result.set(id, { ...record, moved: id !== folder });
    }
  }
  return result;
}

export function reservations(home: string, repo: string, chats: readonly { id: string; title: string }[] = [],
  locations: readonly Location[] = []) {
  return matchReservations(readReservations(home, repo, chats), locations);
}

export async function reviewReservations(home: string, state: { key: string; states: Location[]; registered: Map<string, string> },
  chats: readonly { id: string; title: string }[], signal?: AbortSignal) {
  const rows = readReservations(home, state.key, chats);
  const known = new Set(state.states.map(location => location.checkout));
  const unresolved = rows.some(row => row.checkout && !known.has(row.checkout));
  const locations = unresolved ? await allLocations(state.key, state.registered, state.states, signal) : state.states;
  return matchReservations(rows, locations);
}

// Only the host calls this after a user confirms the specific reservation.
export async function clearReservation(home: string, repo: string, root: string, generation: string,
  missingFolder?: string, replacement?: string) {
  if (!existsSync(database(home))) return false;
  const identity = await checkoutIdentity(root);
  if (identity.repo !== repo) return false;
  if (missingFolder !== undefined) {
    // Rebuild the full identity map after confirmation. A moved checkout, a
    // restored original, or another change of occupant invalidates this review.
    const { registered } = await listWorktrees(root);
    if (!registered.has(folderKey(root))) return false;
    const locations = await allLocations(repo, registered, [{ root, checkout: identity.checkout }]);
    const id = replacement ? 'replaced-' + missingFolder : missingFolder;
    const reviewed = reservations(home, repo, [], locations).get(id);
    if (registered.has(id) || reviewed?.generation !== generation || reviewed.replaced?.checkout !== replacement) return false;
  }
  const db = new DatabaseSync(database(home));
  try {
    const row = db.prepare('SELECT * FROM reservations WHERE repo = ? AND generation = ?')
      .get(repo, generation) as Reservation | undefined;
    if (!row) return false;
    if (missingFolder !== undefined) {
      if (missingFolder !== row.folder) return false;
    } else if (row.checkout ? row.checkout !== identity.checkout : row.folder !== key(root)) return false;
    return db.prepare('DELETE FROM reservations WHERE repo = ? AND folder = ? AND generation = ?')
      .run(repo, row.folder, generation).changes === 1;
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
  if (!path.isAbsolute(home) || !id || !(await SessionIndex.lookup(home, id))) {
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
  const { repo, checkout } = await checkoutIdentity(canonical);
  const owner = digest(id.toLowerCase());
  if (key(root) !== folder) throw Error('Folder changed. Check the checkout.');
  if (action !== 'reserve' && !existsSync(database(home))) throw Error('No matching reservation.');
  const db = new DatabaseSync(database(home));
  try {
    db.exec('PRAGMA busy_timeout = 1500');
    if (action === 'reserve') {
      // Serialize the upgrade with inserts. Old path-only claims must be released
      // or reviewed before we can know which checkouts in this repo are free.
      db.exec('BEGIN IMMEDIATE');
      db.exec(`CREATE TABLE IF NOT EXISTS reservations (
        repo TEXT NOT NULL, folder TEXT NOT NULL, owner TEXT NOT NULL, generation TEXT NOT NULL,
        started INTEGER NOT NULL, checkout TEXT, PRIMARY KEY (repo, folder), UNIQUE (repo, owner))`);
      if (!db.prepare('PRAGMA table_info(reservations)').all().some(column => column.name === 'checkout')) {
        db.exec('ALTER TABLE reservations ADD COLUMN checkout TEXT');
      }
      db.exec('CREATE UNIQUE INDEX IF NOT EXISTS reserved_checkout ON reservations(repo, checkout)');
      if (db.prepare('SELECT 1 FROM reservations WHERE repo = ? AND checkout IS NULL').get(repo)) {
        throw Error('Release or review the older reservation in Work folders before continuing.');
      }
      const next = randomUUID();
      const inserted = db.prepare('INSERT INTO reservations VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
        .run(repo, folder, owner, digest(next), Date.now(), checkout);
      db.exec('COMMIT');
      if (inserted.changes) return { status: 'reserved', root: canonical, token: next };
    }
    const row = db.prepare('SELECT * FROM reservations WHERE repo = ? AND owner = ?').get(repo, owner) as Reservation | undefined;
    if (action === 'release') {
      if (row?.checkout && row.checkout !== checkout) throw Error('Checkout changed. Review Work folders.');
      const removed = db.prepare('DELETE FROM reservations WHERE repo = ? AND folder = ? AND owner = ? AND generation = ?')
        .run(repo, folder, owner, digest(token));
      if (!removed.changes) throw Error('Reservation changed. Review Work folders.');
      return { status: 'released' };
    }
    if (action === 'check' && row?.folder === folder && row.checkout === checkout && row.generation === digest(token)) {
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
