import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import useDraft from '../lib/useDraft';
import useToday from '../lib/useToday';
import { within } from '../lib/save';
import { saveDay } from '../lib/checkin';
import { daysBetween, entryDay, keyToDate, longDay, relativeDay, sortEntries, timeOf } from '../lib/dates';
import { goalState, joinSteps, nextStep } from '../lib/goals';
import { letterState } from '../lib/letters';
import { track } from '../lib/analytics';
import { Field, LoadError, Loading, Paper, Problem, Revised } from '../components/ui';

const NAMES = ['daily_logs', 'goals', 'subgoals', 'vault_letters'];
const FAILED = 'That isn’t saved yet. Check your connection and try again.';

export default function Home({ user, profile }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const today = useToday();
  const [draft, setDraft, clearDraft] = useDraft(`${user.uid}_line`, { text: '', day: '' });
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const [heldProblem, setHeldProblem] = useState('');

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const entries = sortEntries(data.daily_logs);
  const todays = entries.find((entry) => entryDay(entry) === today);
  const last = entries.find((entry) => entryDay(entry) < today);
  const planned = last?.intention && daysBetween(entryDay(last), today) < 7 ? last : null;
  const active = joinSteps(data.goals, data.subgoals).filter((g) => goalState(g) === 'active')
    .sort((a, b) => timeOf(b.updatedAt || b.createdAt) - timeOf(a.updatedAt || a.createdAt));
  const goal = active[0];
  const next = goal && nextStep(goal.steps);
  const letter = data.vault_letters.filter((l) => l.status !== 'opened').map((l) => ({ ...l, ...letterState(l, today) }))
    .sort((a, b) => a.wait - b.wait)[0];
  const isNew = !entries.length && !goal && !letter;

  const keep = async (event) => {
    event.preventDefault();
    if (!draft.text.trim() || saving) return;
    setSaving(true);
    setProblem('');
    try {
      // The day it was written, even if midnight has passed since.
      const day = draft.day || today;
      const entry = entries.find((e) => entryDay(e) === day);
      const win = entry?.win && day !== today ? `${entry.win}\n${draft.text.trim()}` : draft.text.trim();
      const saved = await saveDay(user.uid, entries, { win }, day);
      change('daily_logs', (list) => [saved, ...list.filter((e) => e.id !== saved.id)]);
      clearDraft({ text: '', day: '' });
    } catch {
      setProblem(FAILED);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (step) => {
    const mark = (completed) => change('subgoals', (list) => list.map((s) => (s.id === step.id ? { ...s, completed } : s)));
    mark(!step.completed);
    setProblem('');
    try {
      await within(updateDoc(doc(db, 'subgoals', step.id), { completed: !step.completed }));
      track('goal_progress_updated', { completed: !step.completed });
    } catch {
      mark(step.completed);
      setProblem('That tick isn’t saved. Check your connection and try again.');
    }
  };

  const answer = async (held) => {
    const mark = (value) => change('daily_logs', (list) => list.map((e) => (e.id === planned.id ? { ...e, held: value } : e)));
    const before = planned.held || null;
    mark(held);
    setHeldProblem('');
    try {
      await within(updateDoc(doc(db, 'daily_logs', planned.id), { held }));
    } catch {
      mark(before);
      setHeldProblem(FAILED);
    }
  };
  const replies = { yes: 'it held. nice', partly: 'partly counts', no: 'that’s fine. it was only a draft' };

  return (
    <>
      <p className="over">{longDay(keyToDate(today))}</p>
      <h1>{isNew ? `Hello${profile.name ? `, ${profile.name.split(' ')[0]}` : ''}` : 'Where you left off'}</h1>

      {goal ? (
        <section className="card goal">
          <h2><Link to="/goals" className="plain"><Revised before={goal.previousTitle} after={goal.title} /></Link></h2>
          {goal.steps.length > 0 ? (
            <ul className="steps">
              {goal.steps.slice(0, 5).map((step) => (
                <li key={step.id}>
                  <label className={step.completed ? 'is-done' : step === next ? 'is-next' : ''}>
                    <input type="checkbox" checked={!!step.completed} onChange={() => toggle(step)} />
                    <span>{step.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : <p className="soft">No steps yet. <Link to="/goals">Add a small one</Link></p>}
          {(goal.steps.length > 5 || active.length > 1) && (
            <p className="soft card-foot"><Link to="/goals">{active.length > 1 ? `See your other ${active.length === 2 ? 'goal' : `${active.length - 1} goals`}` : `See all ${goal.steps.length} steps`}</Link></p>
          )}
        </section>
      ) : (
        <section className="card">
          <h2>What would you like to try?</h2>
          <p className="soft">One small thing is plenty. You can change it as you go.</p>
          <Link to="/goals?new" className="btn">Add a goal</Link>
        </section>
      )}

      <section className="block">
        {todays?.win && !draft.text ? (
          <>
            <h2 className="label">You’re keeping</h2>
            <p className="own">{todays.win}</p>
            <Link to="/check-in">{todays.mood || todays.intention ? 'Change today’s check-in' : 'Finish today’s check-in'}</Link>
          </>
        ) : (
          <form onSubmit={keep}>
            <Field label="What would you keep from today?" as="textarea" rows={2} placeholder="One line is enough" value={draft.text}
              onChange={(e) => setDraft({ text: e.target.value, day: draft.text ? draft.day || today : today })} />
            {draft.text.trim() && <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : 'Keep it'}</button>}
          </form>
        )}
        <Problem>{problem}</Problem>
      </section>

      {planned && (
        <section aria-label="What you planned">
          <Paper>
            {relativeDay(entryDay(planned), today).toLowerCase()} you planned: “{planned.intention}”<br />
            {planned.held ? replies[planned.held] : 'did that hold?'}
          </Paper>
          {!planned.held && (
            <div className="choices" role="group" aria-label="Did that hold?">
              <button type="button" onClick={() => answer('yes')}>Yes</button>
              <button type="button" onClick={() => answer('partly')}>Partly</button>
              <button type="button" onClick={() => answer('no')}>No</button>
            </div>
          )}
          <Problem>{heldProblem}</Problem>
        </section>
      )}

      {letter && (
        <p className="block">
          {letter.wait > 0
            ? `Your letter “${letter.subject}” opens in ${letter.wait} ${letter.wait === 1 ? 'day' : 'days'}. `
            : `Your letter “${letter.subject}” is ready to open. `}
          <Link to="/archive">Open the archive</Link>
        </p>
      )}
    </>
  );
}
