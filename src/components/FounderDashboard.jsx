import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword,
  signInWithPopup, signOut,
} from 'firebase/auth';
import {
  collection, doc, getDocs, limit, orderBy, query, serverTimestamp,
  setDoc, updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase-config';
import { within } from '../lib/save';
import {
  BETA_COHORT_SIZE, BETA_WEEKS, PARTICIPANT_STATUSES,
  generateInviteCode, isFounderEmail, normaliseEmail,
} from '../lib/beta';
import {
  activationRate, countBy, featureAdoption, registrationsByDay,
  retentionAt, utmBreakdown, waitlistCsv, weeklyActiveUsers,
} from '../lib/metrics';

// Private founder dashboard. Access is enforced in firestore.rules by a
// founder email allowlist; this component only renders what the rules
// already allowed it to read. Ordinary accounts get no applicant data.
const ink = '#181817';
const muted = '#62645B';
const card = {
  background: '#fff', border: '1px solid #DDD5C5',
  borderRadius: '12px', padding: '20px',
};
const heading = { fontFamily: "'Newsreader Variable', Georgia, serif", color: ink };
const button = {
  background: '#70172C', color: '#F7F1E5', border: 'none', borderRadius: '8px',
  padding: '10px 16px', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
};
const input = {
  padding: '10px 12px', border: '1px solid rgba(24,24,23,0.15)',
  borderRadius: '8px', fontSize: '14px', background: '#fff', color: ink,
};

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function Stat({ label, value, note }) {
  return (
    <div style={card}>
      <div style={{ fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase', color: muted }}>{label}</div>
      <div style={{ ...heading, fontSize: '32px', fontWeight: 700, margin: '6px 0 2px' }}>{value}</div>
      {note && <div style={{ fontSize: '13px', color: muted }}>{note}</div>}
    </div>
  );
}

export default function FounderDashboard() {
  const [user, setUser] = useState(undefined);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [waitlist, setWaitlist] = useState([]);
  const [invites, setInvites] = useState([]);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadState, setLoadState] = useState('idle');
  const [inviteEmail, setInviteEmail] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const founder = user && isFounderEmail(user.email);

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      const [waitSnap, inviteSnap, eventSnap, userSnap] = await Promise.all([
        getDocs(query(collection(db, 'waitlist'), orderBy('createdAt', 'desc'), limit(2000))),
        getDocs(query(collection(db, 'beta_invites'), orderBy('createdAt', 'desc'), limit(500))),
        getDocs(query(collection(db, 'analytics_events'), orderBy('createdAt', 'desc'), limit(5000))),
        getDocs(query(collection(db, 'users'), limit(2000))),
      ]);
      setWaitlist(waitSnap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: toDate(d.data().createdAt) })));
      setInvites(inviteSnap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: toDate(d.data().createdAt), acceptedAt: toDate(d.data().acceptedAt) })));
      setEvents(eventSnap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: toDate(d.data().createdAt) })));
      setUsers(userSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadState('ready');
    } catch (err) {
      console.error('Founder dashboard load failed:', err);
      setLoadState(err?.code === 'permission-denied' ? 'rules_pending' : 'error');
    }
  }, []);

  useEffect(() => { if (founder) load(); }, [founder, load]);

  const stats = useMemo(() => {
    const now = new Date();
    return {
      byDay: registrationsByDay(waitlist, 30, now),
      byStatus: countBy(waitlist, (e) => e.status || 'Waitlisted'),
      bySource: utmBreakdown(waitlist),
      betaInterest: waitlist.filter((e) => e.betaInterest).length,
      wau: weeklyActiveUsers(events, now),
      adoption: featureAdoption(events),
      activation: activationRate(events),
      retention7: retentionAt(events, 7, now),
      retention28: retentionAt(events, 28, now),
      activeUsers: users.filter((u) => u.onboardingComplete).length,
    };
  }, [waitlist, events, users]);

  const maxDay = Math.max(1, ...stats.byDay.map((d) => d.count));

  // Runs a change and says so if it didn't work.
  const tryTo = async (work) => {
    setNotice('');
    try { await work(); } catch (err) {
      console.error('Founder change failed:', err);
      setNotice('That didn’t work. Check your connection, then reload this page to see where things stand.');
    }
  };

  const changeStatus = (entry, status) => tryTo(async () => {
    await within(updateDoc(doc(db, 'waitlist', entry.id), { status, updatedAt: serverTimestamp() }));
    setWaitlist((prev) => prev.map((e) => (e.id === entry.id ? { ...e, status } : e)));
  });

  const createInvite = () => tryTo(async () => {
    const code = generateInviteCode();
    await within(setDoc(doc(db, 'beta_invites', code), {
      code,
      email: normaliseEmail(inviteEmail),
      status: 'pending',
      revoked: false,
      acceptedBy: '',
      acceptedAt: null,
      createdAt: serverTimestamp(),
    }));
    setInviteEmail('');
    setNotice(`Invite created: ${code}. Copy its link from the list below.`);
    load();
  });

  const revokeInvite = (invite) => tryTo(async () => {
    await within(updateDoc(doc(db, 'beta_invites', invite.id), { status: 'revoked', revoked: true }));
    load();
  });

  const copyLink = (code) => tryTo(async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/signup?code=${code}`);
    setNotice(`Invite link for ${code} copied. Paste it into a message.`);
  });

  const exportCsv = () => {
    const blob = new Blob([waitlistCsv(waitlist)], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'everindraft-waitlist.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const shell = (children) => (
    <div className="eid-founder" style={{ background: '#F7F1E5', minHeight: '100vh', padding: '32px 20px 64px', fontFamily: "'Figtree Variable', system-ui, sans-serif" }}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
          <div>
            <div style={{ ...heading, fontSize: '30px', fontWeight: 700 }}>Ever in Draft<span style={{ color: '#A6213F' }}>.</span></div>
            <div style={{ color: muted, fontSize: '14px' }}>Founder dashboard. Private beta, {BETA_COHORT_SIZE} testers over {BETA_WEEKS} weeks.</div>
          </div>
          <nav style={{ display: 'flex', gap: '16px', fontSize: '14px' }}>
            <Link to="/" style={{ color: '#70172C', fontWeight: 600 }}>Site</Link>
            {user && <button onClick={() => signOut(auth)} style={{ ...button, background: 'transparent', color: '#70172C', padding: 0 }}>Sign out</button>}
          </nav>
        </header>
        {children}
      </div>
    </div>
  );

  if (user === undefined) return shell(<p style={{ color: muted }}>Loading...</p>);

  if (!user) {
    return shell(
      <div style={{ ...card, maxWidth: '420px', margin: '40px auto' }}>
        <h1 style={{ ...heading, fontSize: '24px', marginBottom: '8px' }}>Founder sign in</h1>
        <p style={{ color: muted, fontSize: '14px', marginBottom: '20px' }}>
          Sign in with a founder Google account. Access is checked in the
          database rules, not just on this page.
        </p>
        {authError && <p style={{ color: '#70172C', fontSize: '14px' }}>{authError}</p>}
        <button style={{ ...button, width: '100%', marginBottom: '16px' }} onClick={async () => {
          try { await signInWithPopup(auth, new GoogleAuthProvider()); }
          catch (err) { setAuthError(err.message); }
        }}>Continue with Google</button>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await signInWithEmailAndPassword(auth, email, password); }
          catch (err) { setAuthError(err.message); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input style={input} type="email" placeholder="Founder email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input style={input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button style={button} type="submit">Sign in</button>
        </form>
      </div>,
    );
  }

  if (!founder) {
    return shell(
      <div style={{ ...card, maxWidth: '480px', margin: '40px auto' }}>
        <h1 style={{ ...heading, fontSize: '24px', marginBottom: '8px' }}>Private area</h1>
        <p style={{ color: muted, fontSize: '14px' }}>
          This dashboard is for the founder only. The account you are signed
          in with cannot see waitlist or beta information.
        </p>
      </div>,
    );
  }

  if (loadState === 'rules_pending') {
    return shell(
      <div style={{ ...card, maxWidth: '640px', margin: '40px auto' }}>
        <h1 style={{ ...heading, fontSize: '24px', marginBottom: '8px' }}>One setup step left</h1>
        <p style={{ color: muted, fontSize: '14px', lineHeight: 1.6 }}>
          The updated database rules are in the repository but not published
          yet, so the dashboard cannot read the waitlist. Publish
          firestore.rules in the Firebase Console for project
          growth-os-c892b, then reload this page. Waitlist signups keep
          saving in the meantime.
        </p>
        <button style={{ ...button, marginTop: '16px' }} onClick={load}>Try again</button>
      </div>,
    );
  }

  const pct = (value) => (value === null ? 'Not enough data yet' : `${Math.round(value.rate * 100)}% (${value.retained ?? value.activated} of ${value.cohort ?? value.created})`);

  return shell(
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {notice && <div style={{ ...card, borderColor: '#A6213F', fontSize: '14px' }}>{notice}</div>}
      {loadState === 'loading' && <p style={{ color: muted }}>Loading registrations...</p>}
      {loadState === 'error' && <p style={{ color: '#70172C' }}>Something failed while loading. Please reload.</p>}

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <Stat label="Waitlist registrations" value={waitlist.length} note={`${stats.betaInterest} interested in the beta`} />
        <Stat label="Registered accounts" value={users.length} note={`${stats.activeUsers} completed onboarding`} />
        <Stat label="Weekly active users" value={stats.wau} note="Signed-in activity, last 7 days" />
        <Stat label="Activation" value={stats.activation ? `${Math.round(stats.activation.rate * 100)}%` : 'No data yet'} note="Accounts reaching a first meaningful action" />
        <Stat label="7-day retention" value={pct(stats.retention7)} />
        <Stat label="28-day retention" value={pct(stats.retention28)} />
      </section>

      <section style={card}>
        <h2 style={{ ...heading, fontSize: '20px', marginBottom: '16px' }}>Registrations, last 30 days</h2>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '120px' }} role="img" aria-label="Bar chart of waitlist registrations per day">
          {stats.byDay.map(({ day, count }) => (
            <div key={day} title={`${day}: ${count}`} style={{
              flex: 1, minWidth: '4px', height: `${Math.max(3, (count / maxDay) * 100)}%`,
              background: count ? '#70172C' : 'rgba(24,24,23,0.12)', borderRadius: '3px 3px 0 0',
            }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: muted, fontSize: '12px', marginTop: '8px' }}>
          <span>{stats.byDay[0]?.day}</span><span>{stats.byDay[stats.byDay.length - 1]?.day}</span>
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <div style={card}>
          <h2 style={{ ...heading, fontSize: '18px', marginBottom: '12px' }}>Participants by status</h2>
          {PARTICIPANT_STATUSES.map((status) => (
            <div key={status} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', padding: '4px 0' }}>
              <span>{status}</span><strong>{stats.byStatus[status] || 0}</strong>
            </div>
          ))}
        </div>
        <div style={card}>
          <h2 style={{ ...heading, fontSize: '18px', marginBottom: '12px' }}>Registrations by source</h2>
          {Object.entries(stats.bySource).length === 0 && <p style={{ color: muted, fontSize: '14px' }}>No registrations yet.</p>}
          {Object.entries(stats.bySource).sort((a, b) => b[1] - a[1]).map(([source, count]) => (
            <div key={source} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', padding: '4px 0' }}>
              <span>{source}</span><strong>{count}</strong>
            </div>
          ))}
          <p style={{ color: muted, fontSize: '12px', marginTop: '10px' }}>From utm_source on the signup link, for example ?utm_source=instagram.</p>
        </div>
        <div style={card}>
          <h2 style={{ ...heading, fontSize: '18px', marginBottom: '12px' }}>Feature adoption</h2>
          {Object.keys(stats.adoption).length === 0 && <p style={{ color: muted, fontSize: '14px' }}>No product events yet. Events appear as people use the app.</p>}
          {Object.entries(stats.adoption).sort((a, b) => b[1] - a[1]).map(([event, count]) => (
            <div key={event} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', padding: '4px 0' }}>
              <span>{event.replace(/_/g, ' ')}</span><strong>{count}</strong>
            </div>
          ))}
        </div>
      </section>

      <section style={card}>
        <h2 style={{ ...heading, fontSize: '20px', marginBottom: '8px' }}>Beta invitations</h2>
        <p style={{ color: muted, fontSize: '14px', marginBottom: '16px' }}>
          Create an individual code per participant, then send them its
          invite link. The link fills in the code for them. Revoking a code stops it being used; it does not
          delete an account that already accepted.
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <input style={{ ...input, flex: '1 1 240px' }} type="email" placeholder="Participant email (optional)" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
          <button style={button} onClick={createInvite}>Create invite code</button>
        </div>
        {invites.length === 0 && <p style={{ color: muted, fontSize: '14px' }}>No invitations yet.</p>}
        {invites.map((invite) => (
          <div key={invite.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '14px', padding: '8px 0', borderTop: '1px solid rgba(24,24,23,0.08)' }}>
            <span><strong>{invite.code}</strong>{invite.email ? ` for ${invite.email}` : ''}</span>
            <span style={{ color: muted }}>
              {invite.status}
              {invite.acceptedAt ? ` on ${invite.acceptedAt.toLocaleDateString()}` : ''}
            </span>
            {invite.status === 'pending' && (
              <button onClick={() => copyLink(invite.code)} style={{ ...button, padding: '6px 12px' }}>Copy invite link</button>
            )}
            {invite.status === 'pending' && (
              <button onClick={() => revokeInvite(invite)} style={{ ...button, background: 'transparent', color: '#70172C', padding: '4px 8px' }}>Revoke</button>
            )}
          </div>
        ))}
      </section>

      <section style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h2 style={{ ...heading, fontSize: '20px' }}>Waitlist</h2>
          <button style={button} onClick={exportCsv} disabled={waitlist.length === 0}>Export CSV</button>
        </div>
        {waitlist.length === 0 && <p style={{ color: muted, fontSize: '14px' }}>No registrations yet. Share the waitlist link with utm_source tags to see attribution here.</p>}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ textAlign: 'left', color: muted }}>
                <th style={{ padding: '8px' }}>Email</th><th style={{ padding: '8px' }}>Beta</th>
                <th style={{ padding: '8px' }}>News</th><th style={{ padding: '8px' }}>Source</th>
                <th style={{ padding: '8px' }}>Registered</th><th style={{ padding: '8px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((entry) => (
                <tr key={entry.id} style={{ borderTop: '1px solid rgba(24,24,23,0.08)' }}>
                  <td style={{ padding: '8px' }}>{entry.email}</td>
                  <td style={{ padding: '8px' }}>{entry.betaInterest ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '8px' }}>{entry.marketingConsent ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '8px' }}>{entry.utmSource || 'direct'}</td>
                  <td style={{ padding: '8px' }}>{entry.createdAt ? entry.createdAt.toLocaleDateString() : ''}</td>
                  <td style={{ padding: '8px' }}>
                    <select value={entry.status || 'Waitlisted'} onChange={(e) => changeStatus(entry, e.target.value)} style={{ ...input, padding: '6px 8px' }} aria-label={`Status for ${entry.email}`}>
                      {PARTICIPANT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>,
  );
}
