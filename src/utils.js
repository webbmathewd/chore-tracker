export function weekdayOf(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 ? 7 : day;
}

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export function weekDates() {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  });
}

export function formatDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function shortDay(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-US', { weekday: 'short' });
}

export function approvedTotal(date, entries) {
  return entries.filter(e => e.date === date && e.status === 'approved').reduce((s, e) => s + e.value, 0);
}

export function pendingTotal(date, entries) {
  return entries.filter(e => e.date === date && e.status === 'pending').reduce((s, e) => s + e.value, 0);
}

export function committedTotal(date, entries) {
  return entries.filter(e => e.date === date && e.status !== 'rejected').reduce((s, e) => s + e.value, 0);
}

export function choreStatusToday(choreId, entries, date) {
  const entry = entries.find(e => e.date === date && e.chore_id === choreId);
  return entry ? entry.status : null;
}
