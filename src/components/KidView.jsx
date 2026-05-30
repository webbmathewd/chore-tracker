import { useState } from 'react';
import { todayStr, weekDates, formatDate, shortDay, approvedTotal, pendingTotal, committedTotal, choreStatusToday, DAILY_MAX } from '../utils';

export default function KidView({ chores, entries, checks, onSubmitChore, onToggleCheck, onParentBtn }) {
  const [expanded, setExpanded] = useState(new Set());
  const today = todayStr();
  const appr = approvedTotal(today, entries);
  const pend = pendingTotal(today, entries);
  const committed = appr + pend;
  const pct = Math.min(100, (committed / DAILY_MAX) * 100);
  const weekApproved = weekDates().reduce((sum, d) => sum + approvedTotal(d, entries), 0);

  const cats = [
    { key: 'big',    label: 'Big Tasks',    badge: 'badge-big' },
    { key: 'medium', label: 'Medium Tasks', badge: 'badge-medium' },
    { key: 'small',  label: 'Small Tasks',  badge: 'badge-small' },
  ];

  let vgClass = 'vg-banner locked';
  let vgText = 'Complete at least one chore to unlock video games';
  if (appr > 0) {
    vgClass = 'vg-banner unlocked';
    vgText = '🎮 Video games unlocked for today!';
  } else if (pend > 0) {
    vgClass = 'vg-banner pending-approval';
    vgText = '⏳ Waiting for parent approval to unlock video games';
  }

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
    const status = choreStatusToday(chore.id, entries, today);
    if (status) return;
    if (committedTotal(today, entries) + chore.value > DAILY_MAX) return;
    onSubmitChore(chore);
  }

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
          <span className="status-label">Today's Earnings</span>
          <span className="status-value">${appr} approved / ${committed} submitted</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: pct + '%' }} />
        </div>
        <div className={vgClass}>{vgText}</div>
        <hr className="status-divider" />
        <div className="week-total-row">
          <span className="week-total-label">This Week</span>
          <span className="week-total-value">${weekApproved} earned</span>
        </div>
      </div>

      <div id="weekStrip">
        {weekDates().map(d => {
          const a = approvedTotal(d, entries);
          const cls = a === 0 ? 'zero' : a >= DAILY_MAX ? 'full' : 'partial';
          return (
            <div key={d} className={`day-pill${d === today ? ' today' : ''}`}>
              <div className="day-name">{shortDay(d)}</div>
              <div className={`day-earned ${cls}`}>{a > 0 ? `$${a}` : '–'}</div>
            </div>
          );
        })}
      </div>

      <div id="choreContainer">
        {cats.map(({ key, label, badge }) => {
          const catChores = chores.filter(c => c.cat === key);
          if (!catChores.length) return null;
          const values = [...new Set(catChores.map(c => c.value))];
          const desc = values.length === 1
            ? `$${values[0]} each`
            : `$${Math.min(...values)}–$${Math.max(...values)}`;
          return (
            <div key={key}>
              <div className="section-header">
                <h2>{label}</h2>
                <span className={`section-badge ${badge}`}>{desc}</span>
              </div>
              <div className="chore-list">
                {catChores.map(chore => {
                  const status = choreStatusToday(chore.id, entries, today);
                  const overCap = !status && committedTotal(today, entries) + chore.value > DAILY_MAX;
                  const isExpanded = expanded.has(chore.id);
                  const hasChecklist = chore.checklist?.length > 0;

                  let btn, cardClass = '';
                  if (status === 'approved') {
                    btn = <button className="chore-btn done" disabled>Done ✓</button>;
                    cardClass = 'done';
                  } else if (status === 'pending') {
                    btn = <button className="chore-btn pending" disabled>Pending…</button>;
                    cardClass = 'done';
                  } else if (status === 'rejected') {
                    btn = <button className="chore-btn reject" disabled>Rejected</button>;
                    cardClass = 'done';
                  } else if (overCap) {
                    btn = <button className="chore-btn add" disabled style={{ opacity: .3 }}>Over cap</button>;
                    cardClass = 'over-cap';
                  } else {
                    btn = <button className="chore-btn add" onClick={() => handleSubmit(chore)}>Mark Done</button>;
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
                        <span className={`chore-value ${chore.cat}`}>${chore.value}</span>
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
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
