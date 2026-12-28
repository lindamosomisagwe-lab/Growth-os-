import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase-config';
import { checkInvite, INVITE_MESSAGES, redeemInvite } from '../lib/invites';
import { track } from '../lib/analytics';

// Shown to a signed-in account that has no beta access yet. Entering a
// valid invite code grants access; everyone else is pointed to the
// waitlist. Founder accounts and onboarded participants never see this.
export default function InviteGate({ user, onAccess }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await checkInvite(code);
    if (!result.ok) {
      setError(INVITE_MESSAGES[result.reason] || INVITE_MESSAGES.invalid);
      setBusy(false);
      return;
    }
    try {
      await redeemInvite(result.code, user);
      track('account_created', { via: 'invite_gate' });
      onAccess();
    } catch (err) {
      console.error('Invite redemption failed:', err);
      setError('That code could not be redeemed. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="eid-auth" style={{ background: '#EDE5D7', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" }}>
      <div style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.12)', borderTop: '3px solid #70172C', borderRadius: '12px', padding: '32px', width: '100%', maxWidth: '420px' }}>
        <div style={{ fontFamily: "'Noto Serif Display', Georgia, serif", fontSize: '28px', fontWeight: 700, color: '#181817', marginBottom: '8px' }}>
          The First Draft is private.
        </div>
        <p style={{ fontSize: '14px', color: '#4A4238', lineHeight: 1.6, marginBottom: '20px' }}>
          Ever in Draft is in a small private beta. Enter your invite code
          to continue, or join the waitlist and we will write when your
          place opens.
        </p>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EID-XXXX-XXXX"
            aria-label="Invite code"
            style={{ padding: '12px 14px', border: '1px solid rgba(24,24,23,0.15)', borderRadius: '8px', fontSize: '15px', letterSpacing: '0.06em', textTransform: 'uppercase' }}
          />
          {error && <p style={{ color: '#70172C', fontSize: '14px', margin: 0 }} role="alert">{error}</p>}
          <button type="submit" disabled={busy} style={{ background: '#173D32', color: '#F7F1E5', border: 'none', borderRadius: '8px', padding: '13px', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>
            {busy ? 'Checking...' : 'Enter the beta'}
          </button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', fontSize: '14px' }}>
          <button onClick={async () => { await signOut(auth); navigate('/#first-draft'); }} style={{ background: 'none', border: 'none', color: '#173D32', fontWeight: 600, cursor: 'pointer', fontSize: '14px', padding: 0 }}>Join the waitlist</button>
          <button onClick={() => signOut(auth)} style={{ background: 'none', border: 'none', color: '#70172C', fontWeight: 600, cursor: 'pointer', fontSize: '14px', padding: 0 }}>Sign out</button>
        </div>
      </div>
    </div>
  );
}
