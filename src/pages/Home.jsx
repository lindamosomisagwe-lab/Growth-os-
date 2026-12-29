import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import { saveToday } from '../lib/checkin';
import { daysBetween, entryDay, longDay, relativeDay, sortEntries, toDate } from '../lib/dates';
import { goalState, joinSteps, nextStep } from '../lib/goals';
import { localDateKey } from '../lib/progress';
import { track } from '../lib/analytics';
import { Field, LoadError, Loading, Paper, Problem, Revised } from '../components/ui';

const NAMES = ['daily_logs', 'goals', 'subgoals', 'vault_letters'];

export default function Home({ user, profile }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const [line, setLine] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const today = localDateKey();
  const entries = sortEntries(data.daily_logs);
  const todays = entries.find((entry) => entryDay(entry) === today);
  const planned = entries.find((entry) => entryDay(entry) < today && daysBetween(entryDay(entry), today) < 7);
  const goal = joinSteps(data.goals, data.subgoals).find((g) => goalState(g) === 'active');
  const next = goal && nextStep(goal.steps);
  const sealed = data.vault_letters.filter((letter) => letter.status === 'sealed')
    .map((letter) => ({ ...letter, opens: toDate(letter.revealDate) || new Date() }))
    .sort((a, b) => a.opens - b.opens)[0];
  const wait = sealed ? Math.ceil((sealed.opens - Date.now()) / 86400000) : null;
  const isNew = !entries.length && !goal && !sealed;

  const keep = async (event) => {
    event.preventDefault();
    if (!line.trim()) return;
    setSaving(true);
    setProblem('');
    try {
      const saved = await saveToday(user.uid, entries, { win: line.trim() });
      change('daily_logs', (list) => [saved, ...list.filter((entry) => entry.id !== saved.id)]);
      setLine('');
    } catch {
      setProblem('That didn’t save. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (step) => {
    const mark = (completed) => change('subgoals', (list) => list.map((s) => (s.id === step.id ? { ...s, completed } : s)));
    mark(!step.completed);
    setProblem('');
    try {
      await updateDoc(doc(db, 'subgoals', step.id), { completed: !step.completed });
      track('goal_progress_updated', { completed: !step.completed });
    } catch {
      mark(step.completed);
      setProblem('That tick didn’t save. Please try again.');
    }
  };

  return (
    <>
      <p className="over">{longDay(new Date())}</p>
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
          {goal.steps.length > 5 && <p className="soft"><Link to="/goals">See all {goal.steps.length} steps</Link></p>}
        </section>
      ) : (
        <section className="card">
          <h2>What would you like to try?</h2>
          <p className="soft">One small thing is plenty. You can change it as you go.</p>
          <Link to="/goals?new" className="btn">Add a goal</Link>
        </section>
      )}

      <section className="block">
        {todays?.win ? (
          <>
            <h2 className="label">You’re keeping</h2>
            <p className="own">{todays.win}</p>
            <Link to="/check-in">{todays.mood || todays.intention ? 'Change today’s check-in' : 'Finish today’s check-in'}</Link>
          </>
        ) : (
          <form onSubmit={keep}>
            <Field label="What would you keep from today?" as="textarea" rows={2} placeholder="One line is enough" value={line} onChange={(e) => setLine(e.target.value)} />
            {line.trim() && <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : 'Keep it'}</button>}
          </form>
        )}
        <Problem>{problem}</Problem>
      </section>

      {planned?.intention && (
        <Paper>{relativeDay(entryDay(planned)).toLowerCase()} you planned: “{planned.intention}”<br />did that hold?</Paper>
      )}

      {sealed && (
        <p className="block">
          {wait > 0
            ? `Your letter “${sealed.subject}” opens in ${wait} ${wait === 1 ? 'day' : 'days'}. `
            : `Your letter “${sealed.subject}” is ready to open. `}
          <Link to="/archive">Open the archive</Link>
        </p>
      )}
    </>
  );
}
