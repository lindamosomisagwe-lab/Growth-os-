import { useEffect, useId, useRef } from 'react';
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
      <p>This page didn’t load. Nothing you’ve written is lost.</p>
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

// A sheet that rises from the bottom on phones and sits centred on
// larger screens. The browser's own dialog handles focus and Escape.
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('sheet-open');
    return () => { document.documentElement.classList.remove('sheet-open'); dialog.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="link" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
