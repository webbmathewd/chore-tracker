const BASE = '/api';

// ── Admin session ─────────────────────────────────
// The token lives in memory only, so a page refresh returns to the kid view.
let authToken = null;
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

function adminFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  return fetch(url, { ...options, headers }).then(res => {
    if (res.status === 401) {
      authToken = null;
      onUnauthorized();
    }
    return res;
  });
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export async function login(pin) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ pin }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error || 'Login failed' };
  authToken = data.token;
  return { ok: true };
}

export async function logout() {
  if (!authToken) return;
  await adminFetch(`${BASE}/auth/logout`, { method: 'POST' }).catch(() => {});
  authToken = null;
}

export async function changePin(currentPin, newPin) {
  const res = await adminFetch(`${BASE}/auth/change-pin`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ currentPin, newPin }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not change PIN');
}

// ── Chores ────────────────────────────────────────
export async function fetchChores() {
  return fetch(`${BASE}/chores`).then(r => r.json());
}

export async function createChore(chore) {
  return adminFetch(`${BASE}/chores`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(chore),
  }).then(r => r.json());
}

export async function updateChore(id, data) {
  return adminFetch(`${BASE}/chores/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(data),
  }).then(r => r.json());
}

export async function deleteChore(id) {
  await adminFetch(`${BASE}/chores/${id}`, { method: 'DELETE' });
}

// ── Entries ───────────────────────────────────────
export async function fetchEntries() {
  return fetch(`${BASE}/entries`).then(r => r.json());
}

export async function createEntry(entry) {
  return fetch(`${BASE}/entries`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(entry),
  }).then(r => r.json());
}

export async function updateEntry(id, status) {
  await adminFetch(`${BASE}/entries/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ status }),
  });
}

export async function deleteEntriesForDates(dates) {
  await adminFetch(`${BASE}/entries?dates=${dates.join(',')}`, { method: 'DELETE' });
}

// ── Checklist checks ──────────────────────────────
export async function fetchChecklistChecks() {
  return fetch(`${BASE}/checklist-checks`).then(r => r.json());
}

export async function checkItem(chore_id, item_index, checked_date) {
  await fetch(`${BASE}/checklist-checks`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ chore_id, item_index, checked_date }),
  });
}

export async function uncheckItem(chore_id, item_index) {
  await fetch(`${BASE}/checklist-checks`, {
    method: 'DELETE',
    headers: JSON_HEADERS,
    body: JSON.stringify({ chore_id, item_index }),
  });
}

// ── Schedule ──────────────────────────────────────
export async function fetchSchedule() {
  return fetch(`${BASE}/schedule`).then(r => r.json());
}

export async function updateSchedule(weekday, choreIds) {
  const res = await adminFetch(`${BASE}/schedule/${weekday}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ choreIds }),
  });
  return res.json();
}

// ── Reading logs ──────────────────────────────────
export async function fetchReadingLogs() {
  return fetch(`${BASE}/reading-logs`).then(r => r.json());
}

export async function createReadingLog(entry) {
  return fetch(`${BASE}/reading-logs`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(entry),
  }).then(r => r.json());
}

// ── Settings ──────────────────────────────────────
export async function fetchSettings() {
  return fetch(`${BASE}/settings`).then(r => r.json());
}

export async function updateSetting(key, value) {
  await adminFetch(`${BASE}/settings/${key}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ value }),
  });
}
