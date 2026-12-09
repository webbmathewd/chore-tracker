import { useState } from 'react';

const HINTS = [
  'Who are the main characters in what you read?',
  'What happened? What was the most important event?',
  'Was anything surprising, funny, or exciting?',
  'How did a character feel? How did it make you feel?',
  'Where did things get left off — what do you think happens next?',
];

export default function ReadingModal({ onSave, onClose }) {
  const [startPage, setStartPage] = useState('');
  const [endPage, setEndPage] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [error, setError] = useState('');

  const start = parseInt(startPage, 10);
  const end = parseInt(endPage, 10);
  const pagesRead = start > 0 && end >= start ? end - start + 1 : null;

  function handleSave() {
    if (!start || start < 1) { setError('Enter a valid start page'); return; }
    if (!end || end < start) { setError('End page must be at least the start page'); return; }
    if (synopsis.trim().length < 10) { setError('Write a little more — just a few sentences is great!'); return; }
    onSave({ start_page: start, end_page: end, synopsis: synopsis.trim() });
  }

  return (
    <div className="modal-overlay open">
      <div className="modal reading-modal">
        <h2>Log Your Reading</h2>
        <div className="reading-pages-row">
          <div className="reading-page-field">
            <label className="reading-page-label">Start Page</label>
            <input
              type="number"
              className="chore-modal-input"
              min={1}
              placeholder="e.g. 42"
              value={startPage}
              onChange={e => setStartPage(e.target.value)}
            />
          </div>
          <div className="reading-page-field">
            <label className="reading-page-label">End Page</label>
            <input
              type="number"
              className="chore-modal-input"
              min={1}
              placeholder="e.g. 58"
              value={endPage}
              onChange={e => setEndPage(e.target.value)}
            />
          </div>
        </div>
        {pagesRead && (
          <div className="reading-pages-count">
            {pagesRead} page{pagesRead !== 1 ? 's' : ''} read — nice work!
          </div>
        )}
        <div className="reading-hints">
          <div className="reading-hints-label">What to write about:</div>
          <ul className="reading-hints-list">
            {HINTS.map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        </div>
        <textarea
          className="reading-synopsis-input"
          placeholder="Write your summary here…"
          rows={4}
          value={synopsis}
          onChange={e => setSynopsis(e.target.value)}
        />
        <div className="modal-error">{error}</div>
        <div className="modal-btn-row">
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
