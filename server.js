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
  { id: 'scoop-poop', name: 'Scoop dog poop', value: 10, cat: 'medium', checklist: [
    'Grab bags and scooper',
    'Check the entire yard for waste',
    'Bag all waste and dispose in outdoor trash',
    'Wash hands thoroughly',
  ]},
  { id: 'vacuum-stairs', name: 'Vacuum / clean stairs and landings', value: 10, cat: 'medium', checklist: [
    'Get the vacuum and any attachments needed',
    'Vacuum each step from top to bottom',
    'Vacuum all landings',
    'Use attachment to get edges and corners',
    'Put vacuum away',
  ]},
  { id: 'clean-main-floor', name: 'Clean main floor', value: 10, cat: 'medium', checklist: [
    'Pick up and put away anything left on the floor',
    'Sweep or vacuum all main floor areas',
    'Mop hard floor surfaces',
    'Wipe down any visible baseboards or scuffs',
    'Let floor dry before walking on it',
  ]},
  { id: 'clean-kitchen', name: 'Clean kitchen', value: 10, cat: 'medium', checklist: [
    'Load all dirty dishes into the dishwasher and start it',
    'Hand wash any dishes that can\'t go in the dishwasher',
    'Clear and wipe down all countertops',
    'Wipe down the stovetop',
    'Wipe down all appliances (microwave, toaster, coffee maker)',
    'Clean the sink and faucet',
    'Wipe down cabinet fronts',
    'Sweep and mop the floor',
    'Empty and reline the trash can',
  ]},
  { id: 'unload-dishwasher', name: 'Unload the dishwasher', value: 10, cat: 'medium', checklist: [
    'Check that dishes are fully clean and dry',
    'Put away all plates and bowls',
    'Put away all cups and glasses',
    'Put away all silverware',
    'Put away any pots, pans, or other items',
  ]},
  { id: 'clear-tables', name: 'Clear off and wipe down tables', value: 10, cat: 'medium', checklist: [
    'Clear all items off every table on the main floor',
    'Wipe down each table surface thoroughly',
    'Wipe down chairs and seat backs',
    'Replace items neatly',
  ]},
];

const parseChore = c => ({ ...c, checklist: JSON.parse(c.checklist || '[]') });

// Schema migration: add checklist column if missing
const choreColumns = db.prepare('PRAGMA table_info(chores)').all().map(c => c.name);
if (!choreColumns.includes('checklist')) {
  db.exec("ALTER TABLE chores ADD COLUMN checklist TEXT NOT NULL DEFAULT '[]'");
}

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

// ── Weekly schedule ───────────────────────────────
// Each weekday (1=Mon … 7=Sun) can have a fixed set of assigned chores.
// Optional days have no set: he can pick any chores, up to the daily pay.
db.exec(`
  CREATE TABLE IF NOT EXISTS reading_logs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    date         TEXT    NOT NULL,
    start_page   INTEGER NOT NULL,
    end_page     INTEGER NOT NULL,
    synopsis     TEXT    NOT NULL,
    submitted_at TEXT    NOT NULL
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS schedule (
    weekday  INTEGER NOT NULL,
    chore_id TEXT    NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (weekday, chore_id)
  );
`);

const DEFAULT_SCHEDULE = {
  1: ['scoop-poop'],
  2: ['vacuum-stairs'],
  3: ['clean-main-floor'],
  4: ['clean-kitchen'],
  5: ['unload-dishwasher', 'clear-tables'],
};

// Bump this number whenever DEFAULT_CHORES or DEFAULT_SCHEDULE changes.
// On next startup the server will wipe chores + schedule and re-seed from the new defaults.
const CHORES_VERSION = 3;

const DEFAULT_SETTINGS = { dailyPay: '10', optionalDays: '4' };

for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

{
  const stored = Number(db.prepare("SELECT value FROM settings WHERE key='choreVersion'").get()?.value || 0);
  if (stored !== CHORES_VERSION) {
    db.exec('DELETE FROM chores; DELETE FROM schedule;');
    const ins = db.prepare('INSERT INTO chores (id, name, value, cat, checklist) VALUES (?, ?, ?, ?, ?)');
    DEFAULT_CHORES.forEach(c => ins.run(c.id, c.name, c.value, c.cat, JSON.stringify(c.checklist)));
    const seed = db.prepare('INSERT INTO schedule (weekday, chore_id, position) VALUES (?, ?, ?)');
    for (const [day, ids] of Object.entries(DEFAULT_SCHEDULE)) {
      ids.forEach((id, i) => seed.run(Number(day), id, i));
    }
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('choreVersion', ?)").run(String(CHORES_VERSION));
  }
}

const getSetting = key => db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value;
const dailyPay = () => Number(getSetting('dailyPay') || 10);
const optionalDays = () => (getSetting('optionalDays') || '').split(',').filter(Boolean).map(Number);

function weekdayOf(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day === 0 ? 7 : day;
}

const assignedFor = weekday =>
  db.prepare('SELECT chore_id FROM schedule WHERE weekday=? ORDER BY position').all(weekday).map(r => r.chore_id);

app.get('/api/schedule', (req, res) => {
  const days = {};
  for (let d = 1; d <= 7; d++) {
    const ids = assignedFor(d);
    if (ids.length) days[d] = ids;
  }
  res.json({ days, optionalDays: optionalDays(), dailyPay: dailyPay() });
});

app.put('/api/schedule/:weekday', requireAdmin, (req, res) => {
  const weekday = Number(req.params.weekday);
  const ids = req.body?.choreIds;
  if (!(weekday >= 1 && weekday <= 7) || !Array.isArray(ids)) {
    return res.status(400).json({ error: 'weekday 1-7 and choreIds[] required' });
  }
  const known = new Set(db.prepare('SELECT id FROM chores').all().map(r => r.id));
  const unknown = ids.filter(id => !known.has(id));
  if (unknown.length) return res.status(400).json({ error: `Unknown chores: ${unknown.join(', ')}` });
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM schedule WHERE weekday=?').run(weekday);
    const ins = db.prepare('INSERT INTO schedule (weekday, chore_id, position) VALUES (?, ?, ?)');
    [...new Set(ids)].forEach((id, i) => ins.run(weekday, id, i));
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ weekday, choreIds: assignedFor(weekday) });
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
  db.prepare('DELETE FROM schedule WHERE chore_id=?').run(req.params.id);
  res.json({ ok: true });
});

// ── Entries ────────────────────────────────────────
app.get('/api/entries', (req, res) => {
  res.json(db.prepare('SELECT * FROM entries ORDER BY submitted_at DESC').all());
});

// The server decides what can be submitted: today's assigned chores, or any chore
// up to the daily pay on an optional day. Name and value come from the chore record.
app.post('/api/entries', (req, res) => {
  const { date, chore_id } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'Invalid date' });
  // Allow for the tablet and server being in different time zones
  if (Math.abs(Date.parse(`${date}T12:00:00Z`) - Date.now()) > 36 * 60 * 60 * 1000) {
    return res.status(400).json({ error: 'Chores can only be submitted for today' });
  }
  const chore = db.prepare('SELECT * FROM chores WHERE id=?').get(chore_id);
  if (!chore) return res.status(404).json({ error: 'Unknown chore' });

  const weekday = weekdayOf(date);
  const assigned = assignedFor(weekday);
  // Any chore is allowed only on an optional day with no assigned chores
  const freePick = optionalDays().includes(weekday) && !assigned.length;
  if (!assigned.includes(chore.id) && !freePick) {
    return res.status(400).json({ error: "That chore isn't on today's list" });
  }
  if (db.prepare('SELECT 1 FROM entries WHERE date=? AND chore_id=?').get(date, chore.id)) {
    return res.status(409).json({ error: 'Already submitted today' });
  }
  if (!assigned.length) {
    const committed = db.prepare("SELECT COALESCE(SUM(value), 0) AS t FROM entries WHERE date=? AND status != 'rejected'").get(date).t;
    if (committed + chore.value > dailyPay()) {
      return res.status(400).json({ error: `That would go over today's $${dailyPay()}` });
    }
  }

  const submitted_at = new Date().toISOString();
  const result = db.prepare(
    "INSERT INTO entries (date, chore_id, chore_name, value, cat, status, submitted_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)"
  ).run(date, chore.id, chore.name, chore.value, chore.cat, submitted_at);
  res.json({ id: Number(result.lastInsertRowid), date, chore_id: chore.id, chore_name: chore.name, value: chore.value, cat: chore.cat, status: 'pending', submitted_at });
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

// ── Reading Logs ──────────────────────────────────
app.get('/api/reading-logs', (req, res) => {
  res.json(db.prepare('SELECT * FROM reading_logs ORDER BY submitted_at DESC').all());
});

app.post('/api/reading-logs', (req, res) => {
  const { date, start_page, end_page, synopsis } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'Invalid date' });
  if (!Number.isInteger(start_page) || start_page < 1) return res.status(400).json({ error: 'Invalid start page' });
  if (!Number.isInteger(end_page) || end_page < start_page) return res.status(400).json({ error: 'End page must be at least the start page' });
  if (!synopsis?.trim()) return res.status(400).json({ error: 'Synopsis is required' });
  const submitted_at = new Date().toISOString();
  const result = db.prepare(
    'INSERT INTO reading_logs (date, start_page, end_page, synopsis, submitted_at) VALUES (?, ?, ?, ?, ?)'
  ).run(date, start_page, end_page, synopsis.trim(), submitted_at);
  res.json({ id: Number(result.lastInsertRowid), date, start_page, end_page, synopsis: synopsis.trim(), submitted_at });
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
