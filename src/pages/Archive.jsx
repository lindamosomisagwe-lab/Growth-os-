import { useState } from 'react';
import { Timestamp, addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import { entryDay, fullDate, keyToDate, monthName, sortEntries, toDate } from '../lib/dates';
import { moodLabel } from '../lib/areas';
import { localDateKey } from '../lib/progress';
import { track } from '../lib/analytics';
import SealReceipt from '../components/SealReceipt';
import { EditEntry, EntryDetails } from './CheckIn';
import { Field, LoadError, Loading, Problem, Sheet } from '../components/ui';

const NAMES = ['vault_letters', 'daily_logs'];
const PRESETS = [[3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years']];

function monthsAhead(months) {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + months + 1, 0).getDate();
  return localDateKey(new Date(now.getFullYear(), now.getMonth() + months, Math.min(now.getDate(), last)));
}

function WriteLetter({ onSeal, onClose }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [opens, setOpens] = useState(monthsAhead(6));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const tomorrow = localDateKey(new Date(Date.now() + 86400000));
  const submit = async (event) => {
    event.preventDefault();
    if (!subject.trim() || !body.trim()) { setProblem('Add who it’s for and a few words first.'); return; }
    if (!opens || opens < tomorrow) { setProblem('Choose a day after today for it to open.'); return; }
    setBusy(true);
    setProblem('');
    try {
      await onSeal({ subject: subject.trim(), body: body.trim(), opens });
    } catch {
      setProblem('Your letter didn’t seal. Your words are still here, so please try again.');
      setBusy(false);
    }
  };
  return (
    <Sheet title="Write a letter" onClose={() => { if (!body.trim() || window.confirm('Close without sealing? Your letter won’t be kept.')) onClose(); }}>
      <form onSubmit={submit}>
        <Field label="Who it’s for" placeholder="To me, next summer" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
        <Field label="Your letter" hint="You won’t see it again until it opens." as="textarea" rows={8} className="letter-field" value={body} onChange={(e) => setBody(e.target.value)} />
        <fieldset className="field">
          <legend>When it opens</legend>
          <div className="choices">
            {PRESETS.map(([months, label]) => (
              <button key={months} type="button" aria-pressed={opens === monthsAhead(months)} onClick={() => setOpens(monthsAhead(months))}>{label}</button>
            ))}
          </div>
          <input type="date" aria-label="Opening date" min={tomorrow} value={opens} onChange={(e) => setOpens(e.target.value)} />
        </fieldset>
        <Problem>{problem}</Problem>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Sealing…' : 'Seal it'}</button>
      </form>
    </Sheet>
  );
}

function ReadLetter({ letter, onDelete, onClose }) {
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState('');
  return (
    <Sheet title={letter.subject} onClose={onClose}>
      {toDate(letter.createdAt) && <p className="soft">Written {fullDate(toDate(letter.createdAt))}</p>}
      <p className="letter-body">{letter.body}</p>
      <div className="row end">
        {sure ? (
          <>
            <span>Delete this letter for good?</span>
            <button type="button" className="link" onClick={() => onDelete(letter).catch(() => setProblem('That didn’t delete. Please try again.'))}>Yes, delete it</button>
            <button type="button" className="link" onClick={() => setSure(false)}>Keep it</button>
          </>
        ) : <button type="button" className="link" onClick={() => setSure(true)}>Delete this letter</button>}
      </div>
      <Problem>{problem}</Problem>
    </Sheet>
  );
}

export default function Archive({ user }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const [writing, setWriting] = useState(false);
  const [reading, setReading] = useState(null);
  const [editing, setEditing] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [problem, setProblem] = useState('');

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const letters = data.vault_letters.map((letter) => {
    const opens = toDate(letter.revealDate) || new Date();
    const wait = Math.ceil((opens - Date.now()) / 86400000);
    return { ...letter, opens, wait, state: letter.status === 'opened' ? 'opened' : wait <= 0 ? 'ready' : 'sealed' };
  });
  const waiting = letters.filter((l) => l.state !== 'opened').sort((a, b) => a.opens - b.opens);
  const opened = letters.filter((l) => l.state === 'opened').sort((a, b) => b.opens - a.opens);
  const months = [];
  sortEntries(data.daily_logs).forEach((entry) => {
    const name = monthName(keyToDate(entryDay(entry)));
    if (months[months.length - 1]?.name !== name) months.push({ name, entries: [] });
    months[months.length - 1].entries.push(entry);
  });

  const seal = async ({ subject, body, opens }) => {
    const openDate = keyToDate(opens);
    const letter = { userId: user.uid, subject, body, status: 'sealed', revealDateKey: opens };
    const ref = await addDoc(collection(db, 'vault_letters'), { ...letter, revealDate: Timestamp.fromDate(openDate), createdAt: serverTimestamp() });
    track('vault_used', { action: 'sealed' });
    change('vault_letters', (list) => [...list, { id: ref.id, ...letter, revealDate: openDate, createdAt: new Date() }]);
    setWriting(false);
    setReceipt({ title: subject, sealedDate: keyToDate(localDateKey()), openDate });
  };
  const open = async (letter) => {
    setProblem('');
    if (letter.state === 'ready') {
      try {
        await updateDoc(doc(db, 'vault_letters', letter.id), { status: 'opened' });
        change('vault_letters', (list) => list.map((l) => (l.id === letter.id ? { ...l, status: 'opened' } : l)));
      } catch {
        setProblem('That letter didn’t open. Check your connection and try again.');
        return;
      }
    }
    setReading(letter);
  };
  const remove = async (letter) => {
    await deleteDoc(doc(db, 'vault_letters', letter.id));
    change('vault_letters', (list) => list.filter((l) => l.id !== letter.id));
    setReading(null);
  };

  return (
    <>
      <h1>Earlier drafts</h1>
      <p className="lead">Letters and check-ins, kept as you wrote them.</p>
      {waiting.map((letter) => (
        <article key={letter.id} className={`card letter is-${letter.state}`}>
          <h2>{letter.subject}</h2>
          {letter.state === 'sealed' ? (
            <>
              <div className="bars" aria-hidden="true"><i /><i /><i /><i /></div>
              <p className="letter-foot"><span className="under">Opens {fullDate(letter.opens)}</span><span>{letter.wait} {letter.wait === 1 ? 'day' : 'days'}</span></p>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => open(letter)}>Open your letter</button>
          )}
        </article>
      ))}
      <Problem>{problem}</Problem>
      <button type="button" className="btn wide" onClick={() => setWriting(true)}>Write a letter</button>

      {opened.length > 0 && (
        <section className="month">
          <h2>Opened letters</h2>
          <ul>{opened.map((letter) => <li key={letter.id}><button type="button" onClick={() => open(letter)}><span className="own">{letter.subject}</span></button></li>)}</ul>
        </section>
      )}
      {months.map(({ name, entries }) => (
        <section key={name} className="month">
          <h2>{name}</h2>
          <ul>
            {entries.map((entry) => (
              <li key={entry.id}>
                <details>
                  <summary><b>{keyToDate(entryDay(entry)).getDate()}</b><span className="own">{entry.win || entry.note || entry.intention || (entry.mood ? `Felt ${moodLabel(entry.mood)}` : 'A quiet check-in')}</span></summary>
                  <div className="day-more">
                    <EntryDetails entry={entry} />
                    <button type="button" className="link" onClick={() => setEditing(entry)}>Edit</button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {months.length === 0 && <p className="block soft">Your check-ins will gather here, month by month.</p>}

      {writing && <WriteLetter onSeal={seal} onClose={() => setWriting(false)} />}
      {reading && <ReadLetter letter={reading} onDelete={remove} onClose={() => setReading(null)} />}
      {editing && <EditEntry user={user} entry={editing} onClose={() => setEditing(null)} onChange={(fn) => change('daily_logs', fn)} />}
      {receipt && <SealReceipt receipt={receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}
