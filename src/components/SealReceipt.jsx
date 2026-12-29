import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Receipt-printer pop-up shown after a letter is sealed.
// Adapted natively (plain React + CSS in index.css) from the 21st.dev
// ReceiptPrinter concept Linda shared. No new dependencies.
export default function SealReceipt({ receipt, onClose }) {
  const device = useReducedMotion();
  const reduce = device || document.documentElement.dataset.reducedMotion === 'true';
  const dialog = useRef(null);
  const [phase, setPhase] = useState('printing'); // printing | printed | torn
  const [dragY, setDragY] = useState(0);
  const drag = useRef(null);

  useEffect(() => {
    if (!receipt) return;
    setPhase(reduce ? 'printed' : 'printing');
    setDragY(0);
    if (reduce) return;
    const t = setTimeout(() => setPhase('printed'), 2400);
    return () => clearTimeout(t);
  }, [receipt, reduce]);

  // The browser's own dialog keeps the keyboard inside and handles Escape.
  useEffect(() => {
    const el = dialog.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);

  if (!receipt) return null;
  const fmt = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const days = Math.max(0, Math.ceil((new Date(receipt.openDate) - new Date(receipt.sealedDate)) / 86400000));

  const tear = () => {
    setPhase('torn');
    if (navigator.vibrate) navigator.vibrate([8, 14, 12]);
    setTimeout(onClose, reduce ? 50 : 650);
  };

  const onPointerDown = (e) => {
    if (phase !== 'printed') return;
    drag.current = { id: e.pointerId, sy: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - drag.current.sy);
    setDragY(dy * 0.35);
    if (dy > 90) { drag.current = null; tear(); }
  };
  const onPointerUp = () => { drag.current = null; if (phase === 'printed') setDragY(0); };

  const lines = [
    ['Letter', receipt.title || 'Untitled'],
    ['Sealed', fmt(receipt.sealedDate)],
    ['Opens', fmt(receipt.openDate)],
    ['Waits', days === 1 ? '1 day' : `${days} days`],
  ];

  return (
      <motion.dialog ref={dialog} className="eid-receipt-overlay" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}
        aria-label="Your letter is sealed" onCancel={(e) => { e.preventDefault(); onClose(); }}>
        <div className="eid-receipt-backdrop" onClick={onClose} />
        <motion.div className="eid-receipt-wrap"
          initial={reduce ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 24, stiffness: 260 }}>
          <div className={`eid-printer ${phase === 'printing' ? 'is-printing' : ''}`}>
            <div className="eid-printer-screen">
              <div>
                <p className="eid-printer-label">Your letter</p>
                <p className="eid-printer-total">{phase === 'printing' ? 'Sealing…' : 'Sealed'}</p>
              </div>
              <p className="eid-printer-status" role="status">
                {phase === 'printing' ? 'Printing' : phase === 'torn' ? 'Thank you' : 'Pull to tear'}
                <span className={`eid-printer-dot ${phase === 'printing' ? 'is-amber' : ''}`} aria-hidden="true" />
              </p>
            </div>
            <button type="button" className="eid-printer-button" onClick={phase === 'printed' ? tear : onClose}>
              {phase === 'printing' ? 'Printing receipt' : phase === 'torn' ? 'Done' : 'Tear off receipt'}
            </button>
            <div className="eid-printer-slot" aria-hidden="true" />
          </div>

          <div className="eid-receipt-paper-clip">
            <motion.div className={`eid-receipt-paper ${phase === 'torn' ? 'is-torn' : ''}`}
              onPointerDown={onPointerDown} onPointerMove={onPointerMove}
              onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
              animate={phase === 'torn'
                ? { y: reduce ? 0 : 120, rotate: reduce ? 0 : -3, opacity: 0 }
                : { y: dragY, rotate: dragY * 0.02, opacity: 1 }}
              transition={{ type: 'spring', damping: 22, stiffness: 240 }}>
              <motion.div className="eid-receipt-feed"
                initial={reduce ? false : { y: '-96%' }} animate={{ y: 0 }}
                transition={{ duration: reduce ? 0 : 2.3, ease: [0.3, 0, 0.7, 1] }}>
                <p className="eid-receipt-brand">Ever in Draft</p>
                <p className="eid-receipt-sub">Always curious. Never finished.</p>
                <div className="eid-receipt-rule" />
                {lines.map(([k, v], i) => (
                  <p key={k} className="eid-receipt-line" style={{ animationDelay: `${0.35 + i * 0.38}s` }}>
                    <span>{k}</span><span>{v}</span>
                  </p>
                ))}
                <div className="eid-receipt-rule" />
                <div className="eid-receipt-barcode" aria-hidden="true" />
                <p className="eid-receipt-message">see you on the other side</p>
              </motion.div>
            </motion.div>
          </div>
          <button type="button" className="eid-receipt-close" onClick={onClose}>Close</button>
        </motion.div>
      </motion.dialog>
  );
}
