import { useState, useEffect, useRef } from 'react';

export default function PinModal({ parentPin, onSuccess, onCancel }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  function handleSubmit() {
    if (pin === parentPin) {
      onSuccess();
    } else {
      setError('Incorrect PIN');
      setPin('');
      inputRef.current?.focus();
    }
  }

  return (
    <div className="modal-overlay open">
      <div className="modal">
        <h2>Enter Parent PIN</h2>
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          maxLength={6}
          className="pin-input"
          placeholder="••••"
          value={pin}
          onChange={e => setPin(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
        />
        <div className="modal-error">{error}</div>
        <div className="modal-btn-row">
          <button className="btn btn-primary" onClick={handleSubmit}>Enter</button>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
