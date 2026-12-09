import { useState } from 'react';
import { todayStr, weekDates, formatDate, shortDay, weekdayOf, approvedTotal, pendingTotal, committedTotal, choreStatusToday } from '../utils';
import ReadingModal from './ReadingModal';

export default function KidView({ chores, entries, checks, schedule, readingLogs, onSubmitChore, onToggleCheck, onLogReading, onParentBtn }) {
  const today = todayStr();
  const todayWd = weekdayOf(today);
  const [selectedDay, setSelectedDay] = useState(todayWd >= 1 && todayWd <= 5 ? todayWd : 1);
  const [expanded, setExpanded] = useState(new Set());
  const [readingModalOpen, setReadingModalOpen] = useState(false);

  const hasLoggedReadingToday = readingLogs.some(l => l.date === today);

  const dates = weekDates();
  const selectedDate = dates[selectedDay - 1];
  const isToday = selectedDay === todayWd;
  const dailyPay = schedule.dailyPay || 10;

  // VG banner uses today's status
  const appr = approvedTotal(today, entries);
  const pend = pendingTotal(today, entries);

  // Status card totals
  const weekMax = 5 * dailyPay;
  const weekApproved = dates.reduce((sum, d) => sum + approvedTotal(d, entries), 0);
  const weekCommitted = dates.reduce((sum, d) => sum + committedTotal(d, entries), 0);
  const weekPct = Math.min(100, (weekCommitted / weekMax) * 100);

  const currentMonth = (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
  })();
  const monthApproved = entries
    .filter(e => e.status === 'approved' && e.date.startsWith(currentMonth))
    .reduce((s, e) => s + e.value, 0);
  const allTimeApproved = entries
    .filter(e => e.status === 'approved')
    .reduce((s, e) => s + e.value, 0);

  let vgClass = 'vg-banner locked';
  let vgText;
  if (appr > 0 && hasLoggedReadingToday) {
    vgClass = 'vg-banner unlocked';
    vgText = '🎮 Video games unlocked for today!';
  } else if (pend > 0 && hasLoggedReadingToday) {
    vgClass = 'vg-banner pending-approval';
    vgText = '⏳ Waiting for parent approval to unlock video games';
  } else if ((appr > 0 || pend > 0) && !hasLoggedReadingToday) {
    vgText = 'Log your reading to unlock video games';
  } else if (appr === 0 && pend === 0 && hasLoggedReadingToday) {
    vgText = 'Complete at least one chore to unlock video games';
  } else {
    vgText = 'Complete a chore and log your reading to unlock video games';
  }

  // Chores for selected day
  const assignedIds = schedule.days[selectedDay] || [];
  // Free-pick mode only applies to an optional day with nothing assigned
  const isOptionalDay = schedule.optionalDays.includes(selectedDay) && assignedIds.length === 0;

  function toggleExpanded(choreId) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(choreId) ? next.delete(choreId) : next.add(choreId);
      return next;
    });
  }

  function isItemChecked(choreId, idx) {
    const row = checks.find(c => c.chore_id === choreId && c.item_index === idx);
    return row?.checked_date === today;
  }

  function handleSubmit(chore) {
    if (!isToday) return;
    const status = choreStatusToday(chore.id, entries, today);
    if (status) return;
    if (isOptionalDay && committedTotal(today, entries) + chore.value > dailyPay) return;
    onSubmitChore(chore);
  }

  function renderChoreCard(chore) {
    const status = choreStatusToday(chore.id, entries, selectedDate);
    const isExpanded = expanded.has(chore.id);
    const hasChecklist = chore.checklist?.length > 0;

    let btn = null;
    let cardClass = '';

    if (status === 'approved') {
      btn = <button className="chore-btn done" disabled>Done ✓</button>;
      cardClass = 'done';
    } else if (status === 'pending') {
      btn = <button className="chore-btn pending" disabled>Pending…</button>;
      cardClass = 'done';
    } else if (status === 'rejected') {
      btn = <button className="chore-btn reject" disabled>Rejected</button>;
      cardClass = 'done';
    } else if (isToday) {
      const overCap = isOptionalDay && committedTotal(today, entries) + chore.value > dailyPay;
      if (overCap) {
        btn = <button className="chore-btn add" disabled style={{ opacity: .3 }}>Over cap</button>;
        cardClass = 'over-cap';
      } else {
        btn = <button className="chore-btn add" onClick={() => handleSubmit(chore)}>Mark Done</button>;
      }
    }

    return (
      <div key={chore.id} className={`chore-card-wrapper${isExpanded ? ' expanded' : ''}`}>
        <div className={`chore-card ${cardClass}`}>
          <span className="chore-name">{chore.name}</span>
          {hasChecklist && (
            <button
              className={`drawer-toggle${isExpanded ? ' open' : ''}`}
              onClick={() => toggleExpanded(chore.id)}
            >
              {chore.checklist.length} steps {isExpanded ? '▴' : '▾'}
            </button>
          )}
          {btn}
        </div>
        {hasChecklist && isExpanded && (
          <div className="chore-drawer">
            {chore.checklist.map((item, idx) => {
              const isChecked = isItemChecked(chore.id, idx);
              return (
                <button
                  key={idx}
                  className={`drawer-check-row${isChecked ? ' checked' : ''}`}
                  onClick={() => onToggleCheck(chore.id, idx, isChecked)}
                >
                  <span className="drawer-check-box">{isChecked ? '✓' : ''}</span>
                  <span className="drawer-check-text">{item}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const EXPECTATIONS = [
    'Homework first, always.',
    'Read for at least 30 minutes every day.',
    'Keep your room and your bathroom clean and tidy.',
    'If you fill a garbage can, empty it and put a new bag in.',
    'Tasks must be completed before game time is awarded.',
  ];

  const cats = [
    { key: 'big',    label: 'Big Tasks',    badge: 'badge-big' },
    { key: 'medium', label: 'Medium Tasks', badge: 'badge-medium' },
    { key: 'small',  label: 'Small Tasks',  badge: 'badge-small' },
  ];

  // Ordered chore list for assigned days
  const dayChores = assignedIds.map(id => chores.find(c => c.id === id)).filter(Boolean);

  return (
    <div id="kidView">
      <div id="topbar">
        <div>
          <h1>Chore Tracker</h1>
          <div className="date">{formatDate(today)}</div>
        </div>
        <button id="parentBtn" onClick={onParentBtn}>Parent</button>
      </div>

      <div id="statusCard">
        <div className="status-row">
          <span className="status-label">This Week</span>
          <span className="status-value">${weekApproved} earned</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: weekPct + '%' }} />
        </div>
        <div className={vgClass}>{vgText}</div>
        <hr className="status-divider" />
        <div className="earnings-summary">
          <div className="earnings-item">
            <span className="earnings-label">This Month</span>
            <span className="earnings-amount">${monthApproved}</span>
          </div>
          <div className="earnings-item">
            <span className="earnings-label">All Time</span>
            <span className="earnings-amount">${allTimeApproved}</span>
          </div>
        </div>
      </div>

      <div id="expectations">
        <div className="expectations-header">
          <div className="expectations-title">Weekly Expectations</div>
          <button
            className={`reading-log-btn${hasLoggedReadingToday ? ' done' : ''}`}
            onClick={() => setReadingModalOpen(true)}
          >
            {hasLoggedReadingToday ? '✓ Log More Reading' : 'Log Reading'}
          </button>
        </div>
        <ul className="expectations-list">
          {EXPECTATIONS.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>

      <div id="dayTabs">
        {dates.map((d, i) => {
          const wd = i + 1;
          const a = approvedTotal(d, entries);
          const p = pendingTotal(d, entries);
          const isSelected = wd === selectedDay;
          const isTodayTab = d === today;
          return (
            <button
              key={d}
              className={`day-tab${isSelected ? ' selected' : ''}${isTodayTab ? ' today' : ''}`}
              onClick={() => setSelectedDay(wd)}
            >
              <span className="tab-day">{shortDay(d)}</span>
              <span className={`tab-earned${a > 0 ? ' approved' : p > 0 ? ' pending' : ''}`}>
                {a > 0 ? `$${a}` : p > 0 ? `$${p}` : '–'}
              </span>
            </button>
          );
        })}
      </div>

      <div id="choreContainer">
        {isOptionalDay ? (
          cats.map(({ key, label, badge }) => {
            const catChores = chores.filter(c => c.cat === key);
            if (!catChores.length) return null;
            return (
              <div key={key}>
                <div className="section-header">
                  <h2>{label}</h2>
                </div>
                <div className="chore-list">
                  {catChores.map(renderChoreCard)}
                </div>
              </div>
            );
          })
        ) : dayChores.length === 0 ? (
          <div className="empty-state">No chores scheduled for this day</div>
        ) : (
          <div className="chore-list" style={{ marginTop: 16 }}>
            {dayChores.map(renderChoreCard)}
          </div>
        )}
      </div>
      {readingModalOpen && (
        <ReadingModal
          onSave={async (entry) => { await onLogReading(entry); setReadingModalOpen(false); }}
          onClose={() => setReadingModalOpen(false)}
        />
      )}
    </div>
  );
}
