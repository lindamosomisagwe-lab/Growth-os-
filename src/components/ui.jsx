import { useEffect, useId, useRef, useState } from 'react';
import { reviseWords } from '../lib/revise';

export function Paper({ children, className = '' }) {
  return <div className={`paper ${className}`}><div className="paper-face">{children}</div></div>;
}

export function Revised({ before, after }) {
  if (!before || before === after) return after;
  return reviseWords(before, after).map((part, i) => (
    <span key={i}>
      {i > 0 && ' '}
      {part.type === 'out' ? <del>{part.text}</del> : part.type === 'in' ? <ins>{part.text}</ins> : part.text}
    </span>
  ));
}

export function Loading({ children = 'One moment…' }) {
  return <p className="loading" role="status">{children}</p>;
}

export function LoadError({ onRetry }) {
  return (
    <div className="load-error" role="alert">
      <p>This page didn’t load, which usually means a weak connection. Everything you’ve saved is safe.</p>
      <button type="button" className="btn" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function Problem({ children }) {
  return children ? <p className="problem" role="alert">{children}</p> : null;
}

export function Field({ label, hint, as: Tag = 'input', className = '', ...props }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      <Tag id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
    </div>
  );
}

// Asks before keeping anything about health and wellbeing.
export function WellnessAsk({ onAllow, onDecline, declineLabel = 'No, leave it out' }) {
  const [problem, setProblem] = useState('');
  return (
    <div className="card ask" role="group" aria-label="Storing wellbeing details">
      <p>This is private and up to you. Is it okay for Ever in Draft to store your moods, sleep, energy, water, reflections and wheel scores? You can change your mind any time on the You page.</p>
      <div className="row">
        <button type="button" className="btn" onClick={async () => {
          setProblem('');
          try { await onAllow(); } catch { setProblem('That choice didn’t save. Check your connection and try again.'); }
        }}>Yes, store them</button>
        <button type="button" className="link" onClick={onDecline}>{declineLabel}</button>
      </div>
      <Problem>{problem}</Problem>
    </div>
  );
}

// A sheet that rises from the bottom on phones and sits centred on
// larger screens. The browser's own dialog handles focus and Escape.
// `unsaved` asks before closing, and says what would be lost.
export function Sheet({ title, onClose, unsaved = '', children }) {
  const ref = useRef(null);
  const id = useId();
  const [asking, setAsking] = useState(false);
  const leaving = useRef(false);
  const tryClose = () => { if (unsaved) setAsking(true); else onClose(); };

  useEffect(() => {
    const dialog = ref.current;
    leaving.current = false;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('sheet-open');
    return () => { leaving.current = true; document.documentElement.classList.remove('sheet-open'); dialog.close(); };
  }, []);
  useEffect(() => { if (asking) ref.current.querySelector('.keep')?.focus(); }, [asking]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); tryClose(); } }}
      onClose={(e) => {
        // Some browsers close it themselves after a second Escape or back
        // gesture. Open it again if there are words that would be lost.
        if (e.target !== ref.current || leaving.current || ref.current.open) return;
        if (unsaved) { ref.current.showModal(); setAsking(true); ref.current.querySelector('.keep')?.focus(); } else onClose();
      }}
      onMouseDown={(e) => {
        if (e.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        const outside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
        if (outside) tryClose();
      }}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="link" onClick={tryClose}>Close</button>
        </div>
        {asking && (
          <div className="card ask" role="alertdialog" aria-label="Close without saving?">
            <p>{unsaved}</p>
            <div className="row">
              <button type="button" className="btn keep" onClick={() => setAsking(false)}>Keep writing</button>
              <button type="button" className="link" onClick={onClose}>Close without saving</button>
            </div>
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
}
