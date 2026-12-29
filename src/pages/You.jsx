import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EmailAuthProvider, GoogleAuthProvider, deleteUser, reauthenticateWithCredential, reauthenticateWithPopup, signOut, updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase-config';
import { collectAccountData, deleteAccountData } from '../lib/account';
import { getWellnessConsent, setWellnessConsent } from '../lib/consent';
import { entryDay, toDate } from '../lib/dates';
import { goalState } from '../lib/goals';
import useMine from '../lib/useMine';
import { within } from '../lib/save';
import { Field, Problem, Sheet } from '../components/ui';

const NAMES = ['goals', 'daily_logs', 'vault_letters'];
const MARKS = ['🦉', '🦊', '🚀', '📖', '🐉'];

export function Mark({ value, name }) {
  if (value?.startsWith('http')) return <img className="mark" src={value} alt="" referrerPolicy="no-referrer" />;
  return <span className="mark" aria-hidden="true">{value || (name || '?').charAt(0).toUpperCase()}</span>;
}

function Switch({ label, hint, on, onChange, problem }) {
  return (
    <div className="setting">
      <label>
        <span><strong>{label}</strong><span className="hint">{hint}</span></span>
        <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
      </label>
      <Problem>{problem}</Problem>
    </div>
  );
}

function DeleteAccount({ user, onClose }) {
  const [text, setText] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const byPassword = user.providerData?.[0]?.providerId === 'password';
  const submit = async (event) => {
    event.preventDefault();
    if (text.trim().toUpperCase() !== 'DELETE') { setProblem('Type DELETE to confirm.'); return; }
    setBusy(true);
    setProblem('');
    try {
      // Sign in again first, so nothing is erased unless the account can be closed too.
      if (user.providerData?.[0]?.providerId === 'google.com') await reauthenticateWithPopup(user, new GoogleAuthProvider());
      else if (byPassword) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    } catch {
      setProblem(byPassword ? 'That password didn’t match. Nothing has been deleted.' : 'We couldn’t confirm it’s you. Nothing has been deleted.');
      setBusy(false);
      return;
    }
    try {
      await deleteAccountData(user.uid);
      await deleteUser(user);
    } catch (err) {
      console.error('Delete account failed:', err);
      setProblem('Your account couldn’t be deleted. Check your connection and try again, or write to everindraft@gmail.com.');
      setBusy(false);
    }
  };
  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <form onSubmit={submit}>
        <p>This permanently deletes your goals, check-ins, wheel, letters and settings. We can’t bring them back.</p>
        {byPassword && <Field label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        <Field label="Type DELETE to confirm" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
        <Problem>{problem}</Problem>
        <div className="row">
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Deleting…' : 'Delete everything'}</button>
          <button type="button" className="link" onClick={onClose}>Keep my account</button>
        </div>
      </form>
    </Sheet>
  );
}

export default function You({ user, profile, onProfile }) {
  const { status, data } = useMine(user.uid, NAMES);
  const [name, setName] = useState(profile.name);
  const [nameNote, setNameNote] = useState('');
  const [wellness, setWellness] = useState(false);
  const [problems, setProblems] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fail = (key, text = 'That didn’t save. Please try again.') => setProblems((prev) => ({ ...prev, [key]: text }));

  useEffect(() => { getWellnessConsent(user.uid).then(setWellness).catch(() => fail('wellness', 'We couldn’t load this setting.')); }, [user.uid]);

  const saveName = async (event) => {
    event.preventDefault();
    fail('name', '');
    try {
      await updateProfile(user, { displayName: name.trim() });
      await within(setDoc(doc(db, 'users', user.uid), { name: name.trim() }, { merge: true }));
      onProfile({ name: name.trim() });
      setNameNote('Saved');
    } catch { fail('name'); }
  };
  const pickMark = async (mark) => {
    fail('mark', '');
    // Letting go of a picture brings back the Google photo, if there is one.
    const photo = user.providerData?.find((p) => p.providerId === 'google.com')?.photoURL || '';
    const value = profile.mark === mark ? photo : mark;
    try {
      await updateProfile(user, { photoURL: value });
      onProfile({ mark: value });
    } catch { fail('mark'); }
  };
  const changeWellness = async (value) => {
    setWellness(value);
    fail('wellness', '');
    try { await setWellnessConsent(user.uid, value); } catch { setWellness(!value); fail('wellness'); }
  };
  const changeMotion = async (value) => {
    onProfile({ still: value });
    fail('still', '');
    try {
      await within(setDoc(doc(db, 'users', user.uid, 'preferences', 'settings'), { reducedMotion: value }, { merge: true }));
    } catch { onProfile({ still: !value }); fail('still'); }
  };
  const exportData = async () => {
    setExporting(true);
    fail('export', '');
    try {
      const everything = await collectAccountData(user.uid);
      const json = JSON.stringify(everything, (key, value) => (value && typeof value.toDate === 'function' ? value.toDate().toISOString() : value), 2);
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ever-in-draft-export.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch { fail('export', 'Your copy didn’t download. Please try again.'); } finally { setExporting(false); }
  };

  const since = toDate(user.metadata?.creationTime);
  const days = status === 'ready' ? new Set(data.daily_logs.map(entryDay)).size : 0;
  const finished = status === 'ready' ? data.goals.filter((g) => goalState(g) === 'finished').length : 0;
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  return (
    <>
      <div className="who">
        <Mark value={profile.mark} name={profile.name || user.email} />
        <div>
          <h1>{profile.name || 'You'}</h1>
          {since && <p className="soft">Here since {since.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>}
        </div>
      </div>
      {status === 'ready' && (
        <p className="lead">So far: {count(days, 'day', 'days')} checked in, {count(finished, 'goal', 'goals')} finished, {count(data.vault_letters.length, 'letter', 'letters')} written.</p>
      )}

      <section className="settings">
        <h2>About you</h2>
        <form className="name-form" onSubmit={saveName}>
          <Field label="Your name" autoComplete="given-name" maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setNameNote(''); }} />
          {name.trim() !== profile.name && name.trim() && <button type="submit" className="btn">Save</button>}
          <p className="saved" role="status">{nameNote}</p>
        </form>
        <Problem>{problems.name}</Problem>
        <div className="field" role="group" aria-label="Your picture">
          <span className="label">Your picture</span>
          <div className="marks">
            {MARKS.map((mark) => <button key={mark} type="button" aria-pressed={profile.mark === mark} aria-label={`Use ${mark}`} onClick={() => pickMark(mark)}>{mark}</button>)}
          </div>
          <Problem>{problems.mark}</Problem>
        </div>
        <p className="soft">Signed in as {user.email}</p>
      </section>

      <section className="settings">
        <h2>Settings</h2>
        <Switch label="Store wellness details" hint="Keeps your moods, sleep, energy, water, reflections and wheel scores. Turning it off keeps what you’ve already saved, and you can still clear or delete any of it." on={wellness} onChange={changeWellness} problem={problems.wellness} />
        <Switch label="Less movement" hint="Turns off animations." on={profile.still} onChange={changeMotion} problem={problems.still} />
      </section>

      <section className="settings">
        <h2>Your data</h2>
        <button type="button" className="link" onClick={exportData} disabled={exporting}>{exporting ? 'Getting your copy…' : 'Download a copy of everything'}</button>
        <Problem>{problems.export}</Problem>
        <Link to="/privacy">Privacy notice</Link>
        <Link to="/terms">Terms</Link>
        <button type="button" className="link" onClick={() => setDeleting(true)}>Delete my account</button>
      </section>
      <button type="button" className="btn ghost wide" onClick={() => signOut(auth)}>Sign out</button>
      {deleting && <DeleteAccount user={user} onClose={() => setDeleting(false)} />}
    </>
  );
}
