import { useState, useEffect, useRef } from 'react';

export default function ChoreModal({ chore, onSave, onClose }) {
  const [name, setName] = useState(chore?.name || '');
  const [value, setValue] = useState(chore?.value || '');
  const [cat, setCat] = useState(chore?.cat || 'medium');
  const [checklist, setChecklist] = useState(chore?.checklist || []);
  const [newItem, setNewItem] = useState('');
  const [error, setError] = useState('');
  const nameRef = useRef(null);
  const newItemRef = useRef(null);

  useEffect(() => {
    setTimeout(() => nameRef.current?.focus(), 100);
  }, []);

  function addItem() {
    const text = newItem.trim();
    if (!text) return;
    setChecklist(items => [...items, text]);
    setNewItem('');
    newItemRef.current?.focus();
  }

  function removeItem(idx) {
    setChecklist(items => items.filter((_, i) => i !== idx));
  }

  function handleSave() {
    if (!name.trim()) { setError('Name is required'); return; }
    const v = parseInt(value, 10);
    if (!v || v < 1) { setError('Enter a valid dollar amount'); return; }
    onSave({ name: name.trim(), value: v, cat, checklist });
  }

  return (
    <div className="modal-overlay open">
      <div className="modal">
        <h2>{chore ? 'Edit Chore' : 'Add Chore'}</h2>
        <input
          ref={nameRef}
          type="text"
          className="chore-modal-input"
          placeholder="Chore name"
          maxLength={80}
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSave()}
        />
        <input
          type="number"
          className="chore-modal-input"
          placeholder="Dollar value (e.g. 5)"
          min={1}
          max={999}
          value={value}
          onChange={e => setValue(e.target.value)}
        />
        <select className="chore-modal-input" value={cat} onChange={e => setCat(e.target.value)}>
          <option value="big">Big Task</option>
          <option value="medium">Medium Task</option>
          <option value="small">Small Task</option>
        </select>

        <div className="checklist-section">
          <div className="checklist-label">Checklist <span>(optional)</span></div>
          {checklist.map((item, idx) => (
            <div key={idx} className="checklist-item-row">
              <span className="checklist-item-text">{item}</span>
              <button className="checklist-remove" onClick={() => removeItem(idx)}>×</button>
            </div>
          ))}
          <div className="checklist-add-row">
            <input
              ref={newItemRef}
              type="text"
              className="checklist-add-input"
              placeholder="Add a step…"
              value={newItem}
              onChange={e => setNewItem(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addItem())}
            />
            <button className="checklist-add-btn" onClick={addItem}>Add</button>
          </div>
        </div>

        <div className="modal-error">{error}</div>
        <div className="modal-btn-row">
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
