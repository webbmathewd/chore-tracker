import { useState } from 'react';
import { DndContext, useDraggable, useDroppable, DragOverlay } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const CAT_STYLE = {
  big:    { bg: 'rgba(245,158,11,.18)', color: '#f59e0b', border: 'rgba(245,158,11,.35)' },
  medium: { bg: 'rgba(59,130,246,.18)',  color: '#3b82f6', border: 'rgba(59,130,246,.35)' },
  small:  { bg: 'rgba(16,185,129,.18)',  color: '#10b981', border: 'rgba(16,185,129,.35)' },
};

function ChoreCloudBtn({ chore }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `cloud-${chore.id}`,
    data: { chore },
  });
  const s = CAT_STYLE[chore.cat] ?? CAT_STYLE.small;
  return (
    <button
      ref={setNodeRef}
      className="chore-cloud-btn"
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.35 : 1,
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
      {...listeners}
      {...attributes}
    >
      {chore.name}
    </button>
  );
}

function ChoreChipOverlay({ chore }) {
  const s = CAT_STYLE[chore.cat] ?? CAT_STYLE.small;
  return (
    <button
      className="chore-cloud-btn"
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        cursor: 'grabbing',
        boxShadow: '0 10px 30px rgba(0,0,0,.5)',
      }}
    >
      {chore.name}
    </button>
  );
}

function DayLane({ weekday, dayName, assignedIds, chores, onRemove }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${weekday}` });
  const assigned = assignedIds.map(id => chores.find(c => c.id === id)).filter(Boolean);

  return (
    <div ref={setNodeRef} className={`schedule-day-lane${isOver ? ' is-over' : ''}`}>
      <div className="schedule-day-label">{dayName}</div>
      <div className="schedule-day-chips">
        {assigned.length === 0 && (
          <span className="schedule-empty-hint">Drop chores here</span>
        )}
        {assigned.map(chore => {
          const s = CAT_STYLE[chore.cat] ?? CAT_STYLE.small;
          return (
            <span
              key={chore.id}
              className="schedule-chore-chip"
              style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}
            >
              {chore.name}
              <button
                className="chip-remove"
                onClick={() => onRemove(weekday, chore.id)}
                aria-label={`Remove ${chore.name}`}
              >×</button>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function ScheduleEditor({ chores, schedule, onSaveDay }) {
  const [activeChore, setActiveChore] = useState(null);

  const days = {};
  for (let i = 1; i <= 5; i++) days[i] = schedule.days[i] || [];

  function handleDragEnd({ active, over }) {
    setActiveChore(null);
    if (!over || !active.data.current) return;
    const chore = active.data.current.chore;
    const weekday = Number(over.id.replace('day-', ''));
    if (!weekday || weekday < 1 || weekday > 5) return;
    const existing = days[weekday];
    if (!existing.includes(chore.id)) {
      onSaveDay(weekday, [...existing, chore.id]);
    }
  }

  function handleRemove(weekday, choreId) {
    onSaveDay(weekday, days[weekday].filter(id => id !== choreId));
  }

  const cats = [
    { key: 'big',    label: 'Big Tasks' },
    { key: 'medium', label: 'Medium Tasks' },
    { key: 'small',  label: 'Small Tasks' },
  ];

  return (
    <DndContext
      onDragStart={({ active }) => setActiveChore(active.data.current?.chore ?? null)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveChore(null)}
    >
      <div className="schedule-editor">
        <div className="schedule-days-col">
          {DAY_NAMES.map((name, i) => (
            <DayLane
              key={i + 1}
              weekday={i + 1}
              dayName={name}
              assignedIds={days[i + 1]}
              chores={chores}
              onRemove={handleRemove}
            />
          ))}
        </div>

        <div className="schedule-chore-cloud">
          {cats.map(({ key, label }) => {
            const group = chores.filter(c => c.cat === key);
            if (!group.length) return null;
            return (
              <div key={key} className="cloud-group">
                <div className="cloud-group-label">{label}</div>
                <div className="cloud-group-chips">
                  {group.map(chore => <ChoreCloudBtn key={chore.id} chore={chore} />)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeChore && <ChoreChipOverlay chore={activeChore} />}
      </DragOverlay>
    </DndContext>
  );
}
