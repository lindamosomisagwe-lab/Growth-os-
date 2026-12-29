import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import useDraft from '../lib/useDraft';
import useToday from '../lib/useToday';
import { within } from '../lib/save';
import { saveDay } from '../lib/checkin';
import { getWellnessConsent, setWellnessConsent } from '../lib/consent';
import { entryDay, keyToDate, longDay, quietDays, sortEntries } from '../lib/dates';
import { MOODS, moodLabel } from '../lib/areas';
import { Field, LoadError, Loading, Paper, Problem, Sheet, WellnessAsk } from '../components/ui';

const NAMES = ['daily_logs'];
const blank = (entry) => ({
  win: entry?.win || '', intention: entry?.intention || '', mood: entry?.mood || null,
  sleep: entry?.sleep ?? null, energy: entry?.energy ?? null, hydration: entry?.hydration || 0, note: entry?.note || '',
});

// One form for today and for changing an earlier day.
export function EntryForm({ user, entry, draftKey, consent, onConsent, onSave, onDirty, saveLabel }) {
  const [form, setForm, clearForm] = useDraft(draftKey, blank(entry));
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const ask = useRef(null);
  const start = blank(entry);
  const dirty = JSON.stringify(form) !== JSON.stringify(start);
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);

  const set = (changes) => { setForm({ ...form, ...changes }); setNote(''); setProblem(''); };
  // Clearing a mood never needs permission. Keeping a new one does.
  const needsYes = !consent && form.mood && form.mood !== start.mood;
  const pickMood = (id) => {
    const mood = form.mood === id ? null : id;
    set({ mood });
    setAsking(Boolean(!consent && mood && mood !== start.mood));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (needsYes) {
      setAsking(true);
      setProblem('One question first: is it okay to store your mood?');
      ask.current?.scrollIntoView({ block: 'center' });
      return;
    }
    const some = form.win.trim() || form.intention.trim() || form.mood || form.note.trim() || form.sleep || form.energy || form.hydration;
    if (!some && !entry) { setProblem('Pick a word or write a line first.'); return; }
    setBusy(true);
    setProblem('');
    try {
      const changes = { win: form.win.trim(), intention: form.intention.trim() };
      if (consent) Object.assign(changes, { mood: form.mood, sleep: form.sleep, energy: form.energy, hydration: form.hydration, note: form.note.trim() });
      else if (form.mood !== start.mood) changes.mood = null;
      await onSave(changes);
      clearForm({ ...form, ...changes });
      setNote('Saved');
    } catch {
      setProblem('Your check-in isn’t saved yet. What you wrote is still here, so check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const slider = (key, label, max, unit) => (
    <div className="field">
      <label htmlFor={`w-${key}`}>{label}<span className="soft">{form[key] ? `${form[key]} ${unit}` : 'not set'}</span></label>
      <input id={`w-${key}`} type="range" min="0" max={max} value={form[key] || 0}
        aria-valuetext={form[key] ? `${form[key]} ${unit}` : 'not set'}
        onChange={(e) => set({ [key]: Number(e.target.value) || (key === 'hydration' ? 0 : null) })} />
    </div>
  );

  return (
    <form onSubmit={submit} className="entry-form">
      <div className="moods" role="group" aria-label="How it was">
        {MOODS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={form.mood === id} onClick={() => pickMood(id)}>{label}</button>
        ))}
      </div>
      <div ref={ask}>
        {asking && !consent && (
          <WellnessAsk
            onAllow={async () => { await setWellnessConsent(user.uid, true); onConsent(true); setAsking(false); setProblem(''); }}
            onDecline={() => { setAsking(false); set({ mood: start.mood }); }}
          />
        )}
      </div>
      <Field label="One thing to keep" as="textarea" rows={2} placeholder="Even a small one" value={form.win} onChange={(e) => set({ win: e.target.value })} />
      <Field label="One thing for tomorrow" as="textarea" rows={2} placeholder="Leave it blank if you like" value={form.intention} onChange={(e) => set({ intention: e.target.value })} />
      {consent && (
        <details className="more" open={Boolean(start.sleep || start.energy || start.hydration || start.note)}>
          <summary>Sleep, energy, water and reflections</summary>
          {slider('sleep', 'Sleep', 12, 'hours')}
          {slider('energy', 'Energy', 10, 'out of 10')}
          {slider('hydration', 'Water', 8, 'glasses')}
          <Field label="Anything else" as="textarea" rows={3} value={form.note} onChange={(e) => set({ note: e.target.value })} />
        </details>
      )}
      <Problem>{problem}</Problem>
      <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Saving…' : saveLabel}</button>
      <p className="saved" role="status">{note}</p>
    </form>
  );
}

const HELD = { yes: 'It held.', partly: 'It partly held.', no: 'It didn’t hold, and that’s fine.' };

export function EntryDetails({ entry }) {
  const extras = [
    entry.mood && `Felt ${moodLabel(entry.mood)}`, entry.sleep && `${entry.sleep} hours’ sleep`,
    entry.energy && `energy ${entry.energy} out of 10`, entry.hydration > 0 && `${entry.hydration} glasses of water`,
  ].filter(Boolean);
  return (
    <>
      {entry.win && <p className="own">{entry.win}</p>}
      {entry.intention && <p className="soft">For the next day: {entry.intention} {HELD[entry.held]}</p>}
      {entry.note && <p className="soft">{entry.note}</p>}
      {extras.length > 0 && <p className="soft">{extras.join(', ')}</p>}
    </>
  );
}

export function EditEntry({ user, entry, onClose, onChange }) {
  const [consent, setConsent] = useState(null);
  const [sure, setSure] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => { getWellnessConsent(user.uid).then(setConsent).catch(() => setConsent(false)); }, [user.uid]);

  const save = async (changes) => {
    await within(updateDoc(doc(db, 'daily_logs', entry.id), { ...changes, updatedAt: serverTimestamp() }));
    onChange((list) => list.map((e) => (e.id === entry.id ? { ...e, ...changes } : e)));
    setTimeout(onClose, 0);
  };
  const remove = async () => {
    setProblem('');
    try {
      await within(deleteDoc(doc(db, 'daily_logs', entry.id)));
      onChange((list) => list.filter((e) => e.id !== entry.id));
      onClose();
    } catch {
      setProblem('That didn’t delete. Check your connection and try again.');
    }
  };
  return (
    <Sheet title={longDay(keyToDate(entryDay(entry)))} onClose={onClose} unsaved={dirty ? 'You’ve changed this day but haven’t saved it. We’ll keep your words here while this tab is open.' : ''}>
      {consent === null ? <Loading /> : (
        <EntryForm user={user} entry={entry} draftKey={`${user.uid}_edit_${entry.id}`} consent={consent} onConsent={setConsent} onSave={save} onDirty={setDirty} saveLabel="Save changes" />
      )}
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

// The newest seven days. Older versions could save several on one day.
function latestDays(entries, count) {
  const days = [];
  return entries.filter((entry) => {
    const day = entryDay(entry);
    if (!days.includes(day)) days.push(day);
    return days.length <= count;
  });
}

export default function CheckIn({ user }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const [consent, setConsent] = useState(null);
  const [editing, setEditing] = useState(null);
  const [dirty, setDirty] = useState(false);
  const today = useToday();
  const [day, setDay] = useState(today);
  useEffect(() => { getWellnessConsent(user.uid).then(setConsent).catch(() => setConsent(false)); }, [user.uid]);
  // After midnight, move on to the new day unless there are unsaved words.
  useEffect(() => { if (!dirty && day !== today) setDay(today); }, [dirty, day, today]);

  if (status === 'loading' || consent === null) return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const entries = sortEntries(data.daily_logs);
  const current = entries.find((entry) => entryDay(entry) === day);
  const earlier = latestDays(entries.filter((entry) => entryDay(entry) < day), 7);
  const save = async (changes) => {
    const saved = await saveDay(user.uid, entries, changes, day);
    change('daily_logs', (list) => [saved, ...list.filter((entry) => entry.id !== saved.id)]);
  };

  return (
    <>
      <p className="over">{longDay(keyToDate(day))}</p>
      <h1>{day === today ? 'Today was' : 'Yesterday was'}</h1>
      <EntryForm key={day} user={user} entry={current} draftKey={`${user.uid}_day_${day}`} consent={consent} onConsent={setConsent} onSave={save} onDirty={setDirty} saveLabel={current ? 'Save changes' : 'Save today'} />

      {earlier.length > 0 && (
        <section className="days" aria-label="Earlier check-ins">
          {earlier.map((entry, i) => {
            const name = longDay(keyToDate(entryDay(entry)));
            const quiet = quietDays(i === 0 ? day : entryDay(earlier[i - 1]), entryDay(entry));
            return (
              <div key={entry.id}>
                {quiet && <Paper>{quiet}</Paper>}
                <article className="day">
                  <div className="day-head">
                    <h2>{name}</h2>
                    <button type="button" className="link" onClick={() => setEditing(entry)} aria-label={`Edit ${name}`}>Edit</button>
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
