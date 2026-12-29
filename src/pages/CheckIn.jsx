import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import { saveToday } from '../lib/checkin';
import { getWellnessConsent, setWellnessConsent } from '../lib/consent';
import { entryDay, keyToDate, longDay, quietDays, sortEntries } from '../lib/dates';
import { MOODS, moodLabel } from '../lib/areas';
import { localDateKey } from '../lib/progress';
import { Field, LoadError, Loading, Paper, Problem, Sheet } from '../components/ui';

const NAMES = ['daily_logs'];
const wellnessOf = (entry) => ({
  mood: entry?.mood || null, sleep: entry?.sleep ?? null, energy: entry?.energy ?? null,
  hydration: entry?.hydration || 0, note: entry?.note || '',
});

// One form for today and for changing an earlier day.
export function EntryForm({ user, entry, consent, onConsent, onSave, saveLabel }) {
  const [win, setWin] = useState(entry?.win || '');
  const [intention, setIntention] = useState(entry?.intention || '');
  const [well, setWell] = useState(wellnessOf(entry));
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const set = (changes) => { setWell((prev) => ({ ...prev, ...changes })); setNote(''); };

  const pickMood = (id) => {
    set({ mood: well.mood === id ? null : id });
    if (!consent) setAsking(true);
  };
  const allow = async () => {
    setProblem('');
    try {
      await setWellnessConsent(user.uid, true);
      onConsent(true);
      setAsking(false);
    } catch {
      setProblem('That choice didn’t save. Please try again.');
    }
  };
  const decline = () => { setAsking(false); set({ mood: entry?.mood || null }); };

  const filled = win.trim() || intention.trim() || (consent && (well.mood || well.note.trim() || well.sleep || well.energy || well.hydration));
  const submit = async (event) => {
    event.preventDefault();
    if (!filled) { setProblem('Pick a word or write a line first.'); return; }
    setBusy(true);
    setProblem('');
    try {
      const changes = { win: win.trim(), intention: intention.trim() };
      if (consent) Object.assign(changes, { ...well, note: well.note.trim() });
      await onSave(changes);
      setNote('Saved');
    } catch {
      setProblem('Your check-in didn’t save. What you wrote is still here, so please try again.');
    } finally {
      setBusy(false);
    }
  };

  const slider = (key, label, max, unit) => (
    <div className="field">
      <label htmlFor={`w-${key}`}>{label}<span className="soft">{well[key] ? `${well[key]} ${unit}` : 'not set'}</span></label>
      <input id={`w-${key}`} type="range" min="0" max={max} value={well[key] || 0}
        aria-valuetext={well[key] ? `${well[key]} ${unit}` : 'not set'}
        onChange={(e) => set({ [key]: Number(e.target.value) || (key === 'hydration' ? 0 : null) })} />
    </div>
  );

  return (
    <form onSubmit={submit} className="entry-form">
      <div className="moods" role="group" aria-label="How it was">
        {MOODS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={well.mood === id} onClick={() => pickMood(id)}>{label}</button>
        ))}
      </div>
      {asking && !consent && (
        <div className="card ask">
          <p>Your mood is private and optional. Is it okay to store moods, sleep, energy, water and reflections with your check-ins? You can turn this off any time in You.</p>
          <div className="row">
            <button type="button" className="btn" onClick={allow}>Yes, store them</button>
            <button type="button" className="link" onClick={decline}>No, leave it out</button>
          </div>
        </div>
      )}
      <Field label="One thing to keep" as="textarea" rows={2} placeholder="Even a small one" value={win} onChange={(e) => { setWin(e.target.value); setNote(''); }} />
      <Field label="One thing for tomorrow" as="textarea" rows={2} placeholder="Leave it blank if you like" value={intention} onChange={(e) => { setIntention(e.target.value); setNote(''); }} />
      {consent && (
        <details className="more" open={Boolean(entry && (entry.sleep || entry.energy || entry.hydration || entry.note))}>
          <summary>Sleep, energy, water and reflections</summary>
          {slider('sleep', 'Sleep', 12, 'hours')}
          {slider('energy', 'Energy', 10, 'out of 10')}
          {slider('hydration', 'Water', 8, 'glasses')}
          <Field label="Anything else" as="textarea" rows={3} value={well.note} onChange={(e) => set({ note: e.target.value })} />
        </details>
      )}
      <Problem>{problem}</Problem>
      <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Saving…' : saveLabel}</button>
      <p className="saved" role="status">{note}</p>
    </form>
  );
}

export function EntryDetails({ entry }) {
  const extras = [
    entry.mood && `Felt ${moodLabel(entry.mood)}`, entry.sleep && `${entry.sleep} hours’ sleep`,
    entry.energy && `energy ${entry.energy} out of 10`, entry.hydration > 0 && `${entry.hydration} glasses of water`,
  ].filter(Boolean);
  return (
    <>
      {entry.win && <p className="own">{entry.win}</p>}
      {entry.intention && <p className="soft">For the next day: {entry.intention}</p>}
      {entry.note && <p className="soft">{entry.note}</p>}
      {extras.length > 0 && <p className="soft">{extras.join(', ')}</p>}
    </>
  );
}

export function EditEntry({ user, entry, onClose, onChange }) {
  const [consent, setConsent] = useState(null);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => { getWellnessConsent(user.uid).then(setConsent).catch(() => setConsent(false)); }, [user.uid]);

  const save = async (changes) => {
    await updateDoc(doc(db, 'daily_logs', entry.id), { ...changes, updatedAt: serverTimestamp() });
    onChange((list) => list.map((e) => (e.id === entry.id ? { ...e, ...changes } : e)));
    onClose();
  };
  const remove = async () => {
    setProblem('');
    try {
      await deleteDoc(doc(db, 'daily_logs', entry.id));
      onChange((list) => list.filter((e) => e.id !== entry.id));
      onClose();
    } catch {
      setProblem('That didn’t delete. Please try again.');
    }
  };
  return (
    <Sheet title={longDay(keyToDate(entryDay(entry)))} onClose={onClose}>
      {consent === null ? <Loading /> : <EntryForm user={user} entry={entry} consent={consent} onConsent={setConsent} onSave={save} saveLabel="Save changes" />}
      <div className="row end">
        {sure ? (
          <>
            <span>Delete this day for good?</span>
            <button type="button" className="link" onClick={remove}>Yes, delete it</button>
            <button type="button" className="link" onClick={() => setSure(false)}>Keep it</button>
          </>
        ) : <button type="button" className="link" onClick={() => setSure(true)}>Delete this check-in</button>}
      </div>
      <Problem>{problem}</Problem>
    </Sheet>
  );
}

export default function CheckIn({ user }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const [consent, setConsent] = useState(null);
  const [editing, setEditing] = useState(null);
  useEffect(() => { getWellnessConsent(user.uid).then(setConsent).catch(() => setConsent(false)); }, [user.uid]);

  if (status === 'loading' || consent === null) return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const today = localDateKey();
  const entries = sortEntries(data.daily_logs);
  const todays = entries.find((entry) => entryDay(entry) === today);
  const earlier = entries.filter((entry) => entryDay(entry) < today).slice(0, 7);
  const save = async (changes) => {
    const saved = await saveToday(user.uid, entries, changes);
    change('daily_logs', (list) => [saved, ...list.filter((entry) => entry.id !== saved.id)]);
  };

  return (
    <>
      <p className="over">{longDay(new Date())}</p>
      <h1>Today was</h1>
      <EntryForm user={user} entry={todays} consent={consent} onConsent={setConsent} onSave={save} saveLabel={todays ? 'Save changes' : 'Save today'} />

      {earlier.length > 0 && (
        <section className="days" aria-label="Earlier check-ins">
          {earlier.map((entry, i) => {
            const quiet = quietDays(i === 0 ? today : entryDay(earlier[i - 1]), entryDay(entry));
            return (
              <div key={entry.id}>
                {quiet && <Paper>{quiet}</Paper>}
                <article className="day">
                  <div className="day-head">
                    <h2>{longDay(keyToDate(entryDay(entry)))}</h2>
                    <button type="button" className="link" onClick={() => setEditing(entry)} aria-label={`Edit ${longDay(keyToDate(entryDay(entry)))}`}>Edit</button>
                  </div>
                  <EntryDetails entry={entry} />
                </article>
              </div>
            );
          })}
          <Link to="/archive">See every check-in in the archive</Link>
        </section>
      )}
      {editing && <EditEntry user={user} entry={editing} onClose={() => setEditing(null)} onChange={(fn) => change('daily_logs', fn)} />}
    </>
  );
}
