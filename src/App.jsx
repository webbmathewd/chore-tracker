import { useState, useEffect, useCallback, useRef } from 'react';
import KidView from './components/KidView';
import ParentView from './components/ParentView';
import PinModal from './components/PinModal';
import * as api from './api';
import { weekDates, todayStr } from './utils';

export default function App() {
  const [view, setView] = useState('kid');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [chores, setChores] = useState([]);
  const [entries, setEntries] = useState([]);
  const [checks, setChecks] = useState([]);
  const [schedule, setSchedule] = useState({ days: {}, optionalDays: [], dailyPay: 10 });
  const [readingLogs, setReadingLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const pollRef = useRef(null);

  const loadAll = useCallback(async () => {
    const [c, e, ch, sc, rl] = await Promise.all([
      api.fetchChores(),
      api.fetchEntries(),
      api.fetchChecklistChecks(),
      api.fetchSchedule(),
      api.fetchReadingLogs(),
    ]);
    setChores(c);
    setEntries(e);
    setChecks(ch);
    setSchedule(sc);
    setReadingLogs(rl);
    setLoading(false);
  }, []);

  const refreshEntries = useCallback(async () => {
    const [e, ch] = await Promise.all([api.fetchEntries(), api.fetchChecklistChecks()]);
    setEntries(e);
    setChecks(ch);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // If the server rejects the admin session (expired or PIN changed elsewhere), return to the kid view
  useEffect(() => {
    api.setUnauthorizedHandler(() => setView('kid'));
  }, []);

  useEffect(() => {
    if (view === 'parent') {
      pollRef.current = setInterval(refreshEntries, 30000);
    }
    return () => clearInterval(pollRef.current);
  }, [view, refreshEntries]);

  async function handleToggleCheck(choreId, itemIndex, isChecked) {
    if (isChecked) {
      await api.uncheckItem(choreId, itemIndex);
    } else {
      await api.checkItem(choreId, itemIndex, todayStr());
    }
    setChecks(await api.fetchChecklistChecks());
  }

  async function handleSubmitChore(chore) {
    await api.createEntry({
      date: todayStr(),
      chore_id: chore.id,
      chore_name: chore.name,
      value: chore.value,
      cat: chore.cat,
      submitted_at: new Date().toISOString(),
    });
    await refreshEntries();
  }

  async function handleResolveEntry(id, status) {
    await api.updateEntry(id, status);
    await refreshEntries();
  }

  async function handleSaveChore(data, editingId) {
    if (editingId) {
      await api.updateChore(editingId, data);
    } else {
      await api.createChore({ id: 'chore-' + Date.now(), ...data });
    }
    setChores(await api.fetchChores());
  }

  async function handleDeleteChore(id) {
    await api.deleteChore(id);
    setChores(await api.fetchChores());
  }

  async function handleSavePin(currentPin, newPin) {
    await api.changePin(currentPin, newPin); // throws with a readable message on failure
  }

  async function handleLogReading(entry) {
    await api.createReadingLog({ ...entry, date: todayStr() });
    setReadingLogs(await api.fetchReadingLogs());
  }

  async function handleSaveSchedule(weekday, choreIds) {
    await api.updateSchedule(weekday, choreIds);
    setSchedule(await api.fetchSchedule());
  }

  async function handleExitParent() {
    await api.logout();
    setView('kid');
  }

  async function handleResetWeek() {
    await api.deleteEntriesForDates(weekDates());
    await refreshEntries();
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--muted)' }}>
        Loading…
      </div>
    );
  }

  return (
    <>
      {view === 'kid' && (
        <KidView
          chores={chores}
          entries={entries}
          checks={checks}
          schedule={schedule}
          readingLogs={readingLogs}
          onSubmitChore={handleSubmitChore}
          onToggleCheck={handleToggleCheck}
          onLogReading={handleLogReading}
          onParentBtn={() => setPinModalOpen(true)}
        />
      )}
      {view === 'parent' && (
        <ParentView
          chores={chores}
          entries={entries}
          checks={checks}
          schedule={schedule}
          readingLogs={readingLogs}
          onResolveEntry={handleResolveEntry}
          onSaveChore={handleSaveChore}
          onDeleteChore={handleDeleteChore}
          onSavePin={handleSavePin}
          onResetWeek={handleResetWeek}
          onSaveSchedule={handleSaveSchedule}
          onBack={handleExitParent}
        />
      )}
      {pinModalOpen && (
        <PinModal
          onSuccess={() => { setPinModalOpen(false); setView('parent'); }}
          onCancel={() => setPinModalOpen(false)}
        />
      )}
    </>
  );
}
