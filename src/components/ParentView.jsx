import { useState } from 'react';
import ChoreModal from './ChoreModal';
import ScheduleEditor from './ScheduleEditor';
import { todayStr, weekDates, formatDate, approvedTotal, pendingTotal } from '../utils';

const PAGE_SIZE = 10;

function ReadingLogSection({ readingLogs, formatDate }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? readingLogs : readingLogs.slice(0, PAGE_SIZE);
  return (
    <div className="parent-section">
      <h2 className="section-title">Reading Log</h2>
      {readingLogs.length === 0 ? (
        <div className="empty-state">No reading logged yet</div>
      ) : (
        <>
          <div className="reading-log-list">
            {visible.map(log => (
              <div key={log.id} className="reading-log-card">
                <div className="reading-log-header">
                  <span className="reading-log-date">{formatDate(log.date)}</span>
                  <span className="reading-log-pages">pp. {log.start_page}–{log.end_page} · {log.end_page - log.start_page + 1} pages</span>
                </div>
                <p className="reading-log-synopsis">{log.synopsis}</p>
              </div>
            ))}
          </div>
          {readingLogs.length > PAGE_SIZE && (
            <button className="show-more-btn" onClick={() => setShowAll(v => !v)}>
              {showAll ? 'Show less' : `Show all ${readingLogs.length} entries`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function checklistProgress(choreId, chore, checks, today) {
  if (!chore?.checklist?.length) return null;
  const done = checks.filter(c => c.chore_id === choreId && c.checked_date === today).length;
  return { done, total: chore.checklist.length };
}

export default function ParentView({ chores, entries, checks, schedule, readingLogs, onResolveEntry, onSaveChore, onDeleteChore, onSavePin, onResetWeek, onSaveSchedule, onBack }) {
  const today = todayStr();
  const [choreModal, setChoreModal] = useState(null); // null | {} (add) | { chore } (edit)
  const [pinFormOpen, setPinFormOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const days = weekDates();
  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const allPending = entries.filter(e => e.status === 'pending');

  const cats = [
    { key: 'big',    label: 'Big Tasks' },
    { key: 'medium', label: 'Medium Tasks' },
    { key: 'small',  label: 'Small Tasks' },
  ];

  let weekApproved = 0, weekPending = 0;
  const dayRows = days.map((d, i) => {
    const a = approvedTotal(d, entries);
    const p = pendingTotal(d, entries);
    weekApproved += a;
    weekPending += p;
    return { d, i, a, p };
  });

  function resetPinForm() {
    setPinFormOpen(false);
    setCurrentPin(''); setNewPin(''); setConfirmPin(''); setPinError('');
  }

  async function handleSavePin() {
    if (!currentPin) { setPinError('Enter your current PIN'); return; }
    if (!/^\d{4,6}$/.test(newPin)) { setPinError('PIN must be 4-6 digits'); return; }
    if (newPin !== confirmPin) { setPinError('PINs do not match'); return; }
    try {
      await onSavePin(currentPin, newPin);
      resetPinForm();
    } catch (err) {
      setPinError(err.message);
    }
  }

  function handleResetWeek() {
    if (!confirm('Clear all chore entries for this week?')) return;
    onResetWeek();
  }

  function handleDeleteChore(id) {
    if (!confirm('Delete this chore?')) return;
    onDeleteChore(id);
  }

  return (
    <div id="parentView" className="open">
      <div id="parentBar">
        <h1>Parent Dashboard</h1>
        <button id="backBtn" onClick={onBack}>← Back</button>
      </div>

      {/* Pending Approval */}
      <div className="parent-section">
        <h2 className="section-title">Pending Approval</h2>
        {allPending.length === 0 ? (
          <div className="empty-state">No chores waiting for approval</div>
        ) : allPending.map(e => {
          const chore = chores.find(c => c.id === e.chore_id);
          const progress = checklistProgress(e.chore_id, chore, checks, today);
          return (
          <div key={e.id} className="approval-card">
            <div className="ac-top">
              <span className="ac-name">{e.chore_name}</span>
              <span className="ac-meta">
                {formatDate(e.date)} · ${e.value}
                {progress && <span className={`ac-progress${progress.done === progress.total ? ' complete' : ''}`}> · {progress.done}/{progress.total} steps</span>}
              </span>
            </div>
            <div className="ac-btn-row">
              <button className="ac-approve" onClick={() => onResolveEntry(e.id, 'approved')}>Approve</button>
              <button className="ac-reject" onClick={() => onResolveEntry(e.id, 'rejected')}>Reject</button>
            </div>
          </div>
          );
        })}
      </div>

      {/* Reading Log */}
      <ReadingLogSection readingLogs={readingLogs} formatDate={formatDate} />

      {/* Weekly Schedule */}
      <div className="parent-section">
        <h2 className="section-title">Weekly Schedule</h2>
        <ScheduleEditor chores={chores} schedule={schedule} onSaveDay={onSaveSchedule} />
      </div>

      {/* Week Earnings */}
      <div className="parent-section">
        <h2 className="section-title">This Week's Earnings</h2>
        <table className="week-table">
          <thead>
            <tr><th>Day</th><th>Approved</th><th>Pending</th></tr>
          </thead>
          <tbody>
            {dayRows.map(({ d, i, a, p }) => (
              <tr key={d} style={d === today ? { color: 'var(--medium)' } : {}}>
                <td>{DAY_NAMES[i]}{d === today ? ' (today)' : ''}</td>
                <td>{a > 0 ? `$${a}` : '–'}</td>
                <td style={{ color: 'var(--pending)' }}>{p > 0 ? `$${p}` : '–'}</td>
              </tr>
            ))}
            <tr className="week-total-row">
              <td>Total</td>
              <td>${weekApproved}</td>
              <td style={{ color: 'var(--pending)' }}>{weekPending > 0 ? `$${weekPending}` : '–'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Manage Chores */}
      <div className="parent-section">
        <div className="parent-section-header">
          <h2 className="section-title" style={{ marginBottom: 0 }}>Manage Chores</h2>
          <button className="settings-action" style={{ fontSize: '.75rem', padding: '5px 12px' }} onClick={() => setChoreModal({})}>
            + Add Chore
          </button>
        </div>
        {cats.map(({ key, label }) => {
          const group = chores.filter(c => c.cat === key);
          if (!group.length) return null;
          return (
            <div key={key}>
              <div className="manage-group-label">{label}</div>
              {group.map(c => (
                <div key={c.id} className="manage-chore-row">
                  <span className="manage-chore-name">{c.name}</span>
                  <button className="manage-btn edit" onClick={() => setChoreModal({ chore: c })}>Edit</button>
                  <button className="manage-btn del" onClick={() => handleDeleteChore(c.id)}>Delete</button>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Settings */}
      <div className="parent-section">
        <h2 className="section-title">Settings</h2>
        <div className="settings-box">
          <div className="settings-row">
            <div>
              <div className="settings-label">Change PIN</div>
              <div className="settings-sub">4-6 digit PIN used to access this dashboard</div>
            </div>
            <button className="settings-action" onClick={() => setPinFormOpen(f => !f)}>Change</button>
          </div>
          {pinFormOpen && (
            <div className="change-pin-form open">
              <input type="password" inputMode="numeric" maxLength={6} placeholder="Current PIN"
                value={currentPin} onChange={e => setCurrentPin(e.target.value)} />
              <input type="password" inputMode="numeric" maxLength={6} placeholder="New PIN"
                value={newPin} onChange={e => setNewPin(e.target.value)} />
              <input type="password" inputMode="numeric" maxLength={6} placeholder="Confirm PIN"
                value={confirmPin} onChange={e => setConfirmPin(e.target.value)} />
              <div className="modal-error">{pinError}</div>
              <div className="btn-row">
                <button className="btn btn-primary" onClick={handleSavePin}>Save</button>
                <button className="btn btn-ghost" onClick={resetPinForm}>Cancel</button>
              </div>
            </div>
          )}
          <div className="settings-row">
            <div>
              <div className="settings-label">Reset This Week</div>
              <div className="settings-sub">Clear all entries for the current week</div>
            </div>
            <button className="settings-action" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={handleResetWeek}>
              Reset
            </button>
          </div>
        </div>
      </div>

      {choreModal !== null && (
        <ChoreModal
          chore={choreModal.chore}
          onSave={async (data) => {
            await onSaveChore(data, choreModal.chore?.id);
            setChoreModal(null);
          }}
          onClose={() => setChoreModal(null)}
        />
      )}
    </div>
  );
}
