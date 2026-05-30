const BASE = '/api';

export async function fetchChores() {
  return fetch(`${BASE}/chores`).then(r => r.json());
}

export async function createChore(chore) {
  return fetch(`${BASE}/chores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(chore),
  }).then(r => r.json());
}

export async function updateChore(id, data) {
  return fetch(`${BASE}/chores/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).then(r => r.json());
}

export async function deleteChore(id) {
  await fetch(`${BASE}/chores/${id}`, { method: 'DELETE' });
}

export async function fetchEntries() {
  return fetch(`${BASE}/entries`).then(r => r.json());
}

export async function createEntry(entry) {
  return fetch(`${BASE}/entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }).then(r => r.json());
}

export async function updateEntry(id, status) {
  await fetch(`${BASE}/entries/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
}

export async function deleteEntriesForDates(dates) {
  await fetch(`${BASE}/entries?dates=${dates.join(',')}`, { method: 'DELETE' });
}

export async function fetchChecklistChecks() {
  return fetch(`${BASE}/checklist-checks`).then(r => r.json());
}

export async function checkItem(chore_id, item_index, checked_date) {
  await fetch(`${BASE}/checklist-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chore_id, item_index, checked_date }),
  });
}

export async function uncheckItem(chore_id, item_index) {
  await fetch(`${BASE}/checklist-checks`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chore_id, item_index }),
  });
}

export async function fetchSettings() {
  return fetch(`${BASE}/settings`).then(r => r.json());
}

export async function updateSetting(key, value) {
  await fetch(`${BASE}/settings/${key}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
}
