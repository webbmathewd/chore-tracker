import express from 'express';
import Database from 'better-sqlite3';
import cors from 'cors';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const db = new Database(process.env.DB_PATH || 'chore-tracker.db');

app.use(cors());
app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS chores (
    id   TEXT    PRIMARY KEY,
    name TEXT    NOT NULL,
    value INTEGER NOT NULL,
    cat  TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS entries (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    date         TEXT    NOT NULL,
    chore_id     TEXT    NOT NULL,
    chore_name   TEXT    NOT NULL,
    value        INTEGER NOT NULL,
    cat          TEXT    NOT NULL,
    status       TEXT    NOT NULL DEFAULT 'pending',
    submitted_at TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checklist_checks (
    chore_id     TEXT    NOT NULL,
    item_index   INTEGER NOT NULL,
    checked_date TEXT    NOT NULL,
    PRIMARY KEY (chore_id, item_index)
  );
`);

const DEFAULT_CHORES = [
  { id: 'mow-lawn', name: 'Mow the lawn', value: 20, cat: 'big', checklist: [
    'Clear the yard of any toys, sticks, or debris',
    'Check that the mower has enough gas',
    'Mow in straight overlapping rows across the whole yard',
    'Edge along sidewalks and the driveway',
    'Blow or sweep clippings off all walkways',
  ]},
  { id: 'deep-clean-kitchen', name: 'Deep clean the kitchen', value: 20, cat: 'big', checklist: [
    'Clear and wipe down all countertops',
    'Clean the stovetop and oven exterior',
    'Wipe down all appliances (microwave, toaster, coffee maker)',
    'Clean the sink and faucet',
    'Wipe down cabinet fronts',
    'Sweep and mop the floor',
    'Empty and wipe out the trash can',
  ]},
  { id: 'scoop-poop', name: 'Scoop dog poop', value: 5, cat: 'medium', checklist: [
    'Grab bags and scooper',
    'Check the entire yard for waste',
    'Bag all waste and dispose in outdoor trash',
    'Wash hands thoroughly',
  ]},
  { id: 'clean-upstairs-bath', name: 'Clean upstairs bathroom', value: 5, cat: 'medium', checklist: [
    'Scrub the toilet bowl, then wipe seat, lid, and base',
    'Clean the sink and faucet',
    'Wipe down the mirror',
    'Wipe down countertops',
    'Sweep and mop the floor',
    'Empty the trash',
  ]},
  { id: 'laundry-load', name: 'Do a load of laundry', value: 5, cat: 'medium', checklist: [
    'Sort clothes by color',
    'Add detergent and start the washer',
    'Move clothes to the dryer when the cycle finishes',
    'Fold and put away all clean clothes',
  ]},
  { id: 'handwash-dishes', name: 'Hand wash dishes in the sink', value: 5, cat: 'medium', checklist: [
    'Scrape food off all dishes',
    'Fill the sink with hot soapy water',
    'Wash dishes and glasses first, then pots and pans',
    'Rinse each item thoroughly',
    'Dry and put everything away',
    'Wipe down the sink when done',
  ]},
  { id: 'weed-yard', name: 'Weed / yard work', value: 5, cat: 'medium', checklist: [
    'Put on gloves',
    'Pull weeds by the root throughout yard and garden beds',
    'Dispose of weeds in yard waste bag',
    'Tidy any other overgrowth or loose debris',
  ]},
  { id: 'sweep-laundry-room', name: 'Sweep / mop the laundry room', value: 5, cat: 'medium', checklist: [
    'Move any items off the floor',
    'Sweep all dust and debris',
    'Fill bucket with mop water',
    'Mop the entire floor',
    'Let dry before replacing items',
  ]},
  { id: 'wipe-appliances', name: 'Wipe down all kitchen appliances', value: 5, cat: 'medium', checklist: [
    'Wipe microwave inside and out',
    'Clean toaster / toaster oven and empty crumb tray',
    'Wipe down coffee maker and other countertop appliances',
    'Wipe exterior of refrigerator',
    'Wipe exterior of dishwasher',
  ]},
  { id: 'dust-living-room', name: 'Dust all surfaces in the living room', value: 5, cat: 'medium', checklist: [
    'Dust ceiling fan blades',
    'Dust all shelves and flat surfaces',
    'Wipe down electronics (TV, consoles, etc.)',
    'Wipe down picture frames',
    'Dust baseboards',
    'Fluff and straighten couch cushions',
  ]},
  { id: 'clean-porch', name: 'Clean the back porch / patio', value: 5, cat: 'medium', checklist: [
    'Move all furniture and items off the porch',
    'Sweep all dirt and debris',
    'Wipe down furniture',
    'Shake out any outdoor rugs',
    'Replace everything neatly',
  ]},
  { id: 'trash-cans', name: 'Take out all trash cans throughout the house', value: 5, cat: 'medium', checklist: [
    'Collect trash bags from every room (bedrooms, bathrooms, office)',
    'Replace liners in every can',
    'Bring all bags out to the outdoor trash bin',
  ]},
  { id: 'wipe-tables', name: 'Clear and wipe down all tables on the main floor', value: 5, cat: 'medium', checklist: [
    'Clear all items off each table',
    'Wipe down every table surface thoroughly',
    'Wipe down chairs and seat backs',
    'Replace items neatly',
  ]},
  { id: 'his-bathroom', name: 'Clean his bathroom (toilet + sink)', value: 2, cat: 'small', checklist: [
    'Scrub the toilet bowl',
    'Wipe down the toilet seat, lid, and base',
    'Clean the sink and faucet',
    'Rinse everything down',
  ]},
  { id: 'his-room', name: 'Clean his room', value: 2, cat: 'small', checklist: [
    'Make the bed',
    'Pick up all clothes off the floor and put them away',
    'Put away anything else that is out of place',
    'Vacuum or sweep the floor',
    'Empty the trash',
  ]},
  { id: 'litter-box', name: 'Clean the litter box', value: 2, cat: 'small', checklist: [
    'Scoop all clumps and waste into a bag',
    'Tie and dispose of the bag in the trash',
    'Add fresh litter if needed',
    'Wipe down the exterior of the box',
    'Wash hands thoroughly',
  ]},
  { id: 'load-dishwasher', name: 'Load the dishwasher', value: 2, cat: 'small', checklist: [
    'Scrape food off all dishes',
    'Load plates and bowls in the bottom rack',
    'Load cups and glasses in the top rack',
    'Add dishwasher detergent',
    'Start the dishwasher',
  ]},
  { id: 'wipe-counters', name: 'Wipe down kitchen counters', value: 2, cat: 'small', checklist: [
    'Clear all items off the counters',
    'Spray with cleaner',
    'Wipe down all counter surfaces',
    'Replace items neatly',
  ]},
  { id: 'sweep-front-porch', name: 'Sweep the front porch / entryway', value: 2, cat: 'small', checklist: [
    'Remove doormats',
    'Sweep dirt and debris off the porch',
    'Sweep the entryway floor inside',
    'Shake out and replace doormats',
  ]},
  { id: 'wipe-stovetop', name: 'Wipe down the stovetop', value: 2, cat: 'small', checklist: [
    'Remove grates or burner covers',
    'Spray with cleaner and let sit for a minute',
    'Scrub all food residue off',
    'Wipe clean and dry',
    'Replace grates or burner covers',
  ]},
  { id: 'sort-laundry', name: 'Collect and sort laundry into hampers', value: 2, cat: 'small', checklist: [
    'Go through all rooms collecting dirty clothes',
    'Check under beds and in closets',
    'Sort into hampers by color (lights and darks)',
  ]},
];

// Migrate: add checklist column if missing
const choreColumns = db.prepare('PRAGMA table_info(chores)').all().map(c => c.name);
if (!choreColumns.includes('checklist')) {
  db.exec("ALTER TABLE chores ADD COLUMN checklist TEXT NOT NULL DEFAULT '[]'");
}

if (db.prepare('SELECT COUNT(*) as c FROM chores').get().c === 0) {
  const ins = db.prepare('INSERT INTO chores (id, name, value, cat, checklist) VALUES (?, ?, ?, ?, ?)');
  DEFAULT_CHORES.forEach(c => ins.run(c.id, c.name, c.value, c.cat, JSON.stringify(c.checklist)));
}

// Migrate: seed checklists for any default chore that still has an empty one
const updateChecklist = db.prepare('UPDATE chores SET checklist=? WHERE id=? AND checklist=?');
DEFAULT_CHORES.forEach(c => updateChecklist.run(JSON.stringify(c.checklist), c.id, '[]'));
const parseChore = c => ({ ...c, checklist: JSON.parse(c.checklist || '[]') });

// ── Auth ──────────────────────────────────────────
// The PIN is stored only as a salted scrypt hash and is verified on the server.
// Logging in returns a random session token that must accompany every admin request.
function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pin, salt, 32);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

function verifyPin(pin, stored) {
  const [saltHex, hashHex] = stored.split(':');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(pin, Buffer.from(saltHex, 'hex'), 32);
  return crypto.timingSafeEqual(expected, actual);
}

const getPinHash = () => db.prepare("SELECT value FROM settings WHERE key='parentPinHash'").get()?.value;
const setPinHash = pin =>
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('parentPinHash', ?)").run(hashPin(pin));

// Migrate: convert a legacy plaintext PIN to a hash, or seed the default PIN
if (!getPinHash()) {
  const legacy = db.prepare("SELECT value FROM settings WHERE key='parentPin'").get();
  setPinHash(legacy ? legacy.value : '1234');
}
db.prepare("DELETE FROM settings WHERE key='parentPin'").run();

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map(); // token -> expiry timestamp
const attempts = new Map(); // ip -> { count, lockedUntil }
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;

function tokenFrom(req) {
  return (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
}

function requireAdmin(req, res, next) {
  const token = tokenFrom(req);
  const expires = sessions.get(token);
  if (!expires || expires < Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Not authorized' });
  }
  next();
}

app.post('/api/auth/login', (req, res) => {
  const state = attempts.get(req.ip) || { count: 0, lockedUntil: 0 };
  if (Date.now() < state.lockedUntil) {
    return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
  }
  const pin = String(req.body?.pin ?? '');
  if (verifyPin(pin, getPinHash())) {
    attempts.delete(req.ip);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_TTL_MS);
    return res.json({ token });
  }
  state.count += 1;
  if (state.count >= MAX_ATTEMPTS) {
    state.count = 0;
    state.lockedUntil = Date.now() + LOCKOUT_MS;
  }
  attempts.set(req.ip, state);
  res.status(401).json({ error: 'Incorrect PIN' });
});

app.post('/api/auth/logout', requireAdmin, (req, res) => {
  sessions.delete(tokenFrom(req));
  res.json({ ok: true });
});

app.post('/api/auth/change-pin', requireAdmin, (req, res) => {
  const currentPin = String(req.body?.currentPin ?? '');
  const newPin = String(req.body?.newPin ?? '');
  if (!verifyPin(currentPin, getPinHash())) {
    // 403, not 401: the session is still valid, so the client shouldn't log out
    return res.status(403).json({ error: 'Current PIN is incorrect' });
  }
  if (!/^\d{4,6}$/.test(newPin)) {
    return res.status(400).json({ error: 'PIN must be 4-6 digits' });
  }
  setPinHash(newPin);
  const keep = tokenFrom(req);
  for (const t of sessions.keys()) if (t !== keep) sessions.delete(t);
  res.json({ ok: true });
});

// ── Chores ────────────────────────────────────────
app.get('/api/chores', (req, res) => {
  res.json(db.prepare('SELECT * FROM chores ORDER BY cat, name').all().map(parseChore));
});

app.post('/api/chores', requireAdmin, (req, res) => {
  const { id, name, value, cat, checklist = [] } = req.body;
  const cl = JSON.stringify(checklist);
  db.prepare('INSERT INTO chores (id, name, value, cat, checklist) VALUES (?, ?, ?, ?, ?)').run(id, name, value, cat, cl);
  res.json({ id, name, value, cat, checklist });
});

app.put('/api/chores/:id', requireAdmin, (req, res) => {
  const { name, value, cat, checklist = [] } = req.body;
  const cl = JSON.stringify(checklist);
  db.prepare('UPDATE chores SET name=?, value=?, cat=?, checklist=? WHERE id=?').run(name, value, cat, cl, req.params.id);
  res.json({ id: req.params.id, name, value, cat, checklist });
});

app.delete('/api/chores/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM chores WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── Entries ────────────────────────────────────────
app.get('/api/entries', (req, res) => {
  res.json(db.prepare('SELECT * FROM entries ORDER BY submitted_at DESC').all());
});

app.post('/api/entries', (req, res) => {
  const { date, chore_id, chore_name, value, cat, submitted_at } = req.body;
  const result = db.prepare(
    "INSERT INTO entries (date, chore_id, chore_name, value, cat, status, submitted_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)"
  ).run(date, chore_id, chore_name, value, cat, submitted_at);
  res.json({ id: result.lastInsertRowid, date, chore_id, chore_name, value, cat, status: 'pending', submitted_at });
});

app.put('/api/entries/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE entries SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/entries', requireAdmin, (req, res) => {
  const dates = (req.query.dates || '').split(',').filter(Boolean);
  if (!dates.length) return res.status(400).json({ error: 'dates required' });
  const placeholders = dates.map(() => '?').join(',');
  db.prepare(`DELETE FROM entries WHERE date IN (${placeholders})`).run(...dates);
  res.json({ ok: true });
});

// ── Checklist Checks ──────────────────────────────
app.get('/api/checklist-checks', (req, res) => {
  res.json(db.prepare('SELECT * FROM checklist_checks').all());
});

app.post('/api/checklist-checks', (req, res) => {
  const { chore_id, item_index, checked_date } = req.body;
  db.prepare('INSERT OR REPLACE INTO checklist_checks (chore_id, item_index, checked_date) VALUES (?, ?, ?)')
    .run(chore_id, item_index, checked_date);
  res.json({ ok: true });
});

app.delete('/api/checklist-checks', (req, res) => {
  const { chore_id, item_index } = req.body;
  db.prepare('DELETE FROM checklist_checks WHERE chore_id=? AND item_index=?').run(chore_id, item_index);
  res.json({ ok: true });
});

// ── Settings ───────────────────────────────────────
const isSecretKey = key => key.toLowerCase().startsWith('parentpin');

app.get('/api/settings', (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all().filter(r => !isSecretKey(r.key));
  res.json(Object.fromEntries(rows.map(r => [r.key, r.value])));
});

app.put('/api/settings/:key', requireAdmin, (req, res) => {
  if (isSecretKey(req.params.key)) return res.status(400).json({ error: 'Use /api/auth/change-pin' });
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(req.params.key, req.body.value);
  res.json({ ok: true });
});

// Serve built React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Chore tracker running on :${PORT}`));
