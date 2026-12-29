import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import useDraft from '../lib/useDraft';
import { newId, within } from '../lib/save';
import { AREAS, areaKey, areaLabel } from '../lib/areas';
import { fullDate, toDate } from '../lib/dates';
import { goalState, joinSteps, nextStep, stepSummary } from '../lib/goals';
import { track } from '../lib/analytics';
import { Field, LoadError, Loading, Paper, Problem, Revised, Sheet } from '../components/ui';

const NAMES = ['goals', 'subgoals'];
const FAILED = 'That isn’t saved yet. Check your connection and try again.';

function GoalForm({ uid, goal, onSave, onClose }) {
  const start = { title: goal?.title || '', area: areaKey(goal?.lifeArea), why: goal?.description || '' };
  const [form, setForm, clearForm] = useDraft(`${uid}_goal_${goal?.id || 'new'}`, start);
  const { title, area, why } = form;
  const setTitle = (value) => setForm({ ...form, title: value });
  const setArea = (value) => setForm({ ...form, area: value });
  const setWhy = (value) => setForm({ ...form, why: value });
  const id = useRef(newId());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!title.trim()) { setProblem('Give your goal a few words first.'); return; }
    setBusy(true);
    try {
      // An area this version doesn't know is left as it was.
      const lifeArea = area || (start.area ? '' : goal?.lifeArea || '');
      await onSave({ title: title.trim(), lifeArea, description: why.trim() }, id.current);
      clearForm(start);
    } catch {
      setProblem(FAILED);
      setBusy(false);
    }
  };
  return (
    <Sheet title={goal ? 'Revise this goal' : 'A new goal'} onClose={onClose} unsaved={JSON.stringify(form) !== JSON.stringify(start) ? 'This isn’t saved yet. We’ll keep your words here while this tab is open.' : ''}>
      <form onSubmit={submit}>
        <Field label="What do you want to try?" hint={goal ? 'Your old words stay crossed out beside the new ones.' : undefined} placeholder="Run 5K without stopping" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
        <fieldset className="field">
          <legend>Part of life <span className="soft">optional</span></legend>
          <div className="choices">
            {AREAS.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={area === key} onClick={() => setArea(area === key ? '' : key)}>{label}</button>
            ))}
          </div>
        </fieldset>
        <Field label="Why it matters" hint="Optional" as="textarea" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Saving…' : goal ? 'Save the new draft' : 'Add goal'}</button>
      </form>
    </Sheet>
  );
}

function LetGo({ goal, onSave, onClose }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  return (
    <Sheet title="Let this one go" onClose={onClose} unsaved={note.trim() ? 'Your note isn’t saved yet.' : ''}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try { await onSave(note.trim()); } catch { setProblem(FAILED); setBusy(false); }
      }}>
        <p>“{goal.title}” stays here, crossed out. You can pick it up again whenever you like.</p>
        <Field label="A note to yourself" hint="Optional" placeholder="More time for music" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Saving…' : 'Let it go'}</button>
      </form>
    </Sheet>
  );
}

function Step({ step, next, onToggle, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(step.title);
  if (editing) {
    return (
      <li>
        <form className="inline-form" onSubmit={async (e) => {
          e.preventDefault();
          if (text.trim() && await onRename(step, text.trim())) setEditing(false);
        }}>
          <input aria-label="Step" autoFocus value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="link">Save</button>
          <button type="button" className="link" onClick={() => onDelete(step)}>Delete</button>
          <button type="button" className="link" onClick={() => { setText(step.title); setEditing(false); }}>Cancel</button>
        </form>
      </li>
    );
  }
  return (
    <li>
      <label className={step.completed ? 'is-done' : next ? 'is-next' : ''}>
        <input type="checkbox" checked={!!step.completed} onChange={() => onToggle(step)} />
        <span>{step.title}</span>
      </label>
      <button type="button" className="link quiet" onClick={() => setEditing(true)} aria-label={`Edit step: ${step.title}`}>Edit</button>
    </li>
  );
}

function AddStep({ onAdd }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useRef(newId());
  if (!open) return <button type="button" className="link" onClick={() => setOpen(true)}>Add a step</button>;
  return (
    <form className="inline-form" onSubmit={async (e) => {
      e.preventDefault();
      if (!text.trim() || busy) return;
      setBusy(true);
      if (await onAdd(text.trim(), id.current)) { setText(''); id.current = newId(); }
      setBusy(false);
    }}>
      <input aria-label="New step" autoFocus placeholder="One small step" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
      <button type="submit" className="link" disabled={busy}>{busy ? 'Adding…' : 'Add'}</button>
      <button type="button" className="link" onClick={() => setOpen(false)}>Done</button>
    </form>
  );
}

export default function Goals({ user }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(null);
  const [problem, setProblem] = useState({});

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const goals = joinSteps(data.goals, data.subgoals);
  const active = goals.filter((g) => goalState(g) === 'active');
  const finished = goals.filter((g) => goalState(g) === 'finished');
  const letGo = goals.filter((g) => goalState(g) === 'let_go');
  const adding = sheet?.type === 'add' || params.has('new');
  const close = () => { setSheet(null); if (params.has('new')) setParams({}, { replace: true }); };

  // Runs a save and shows the reason beside the goal if it fails.
  const attempt = async (goal, work) => {
    setProblem({});
    try { await work(); return true; } catch (err) {
      console.error('Goal change failed:', err);
      setProblem({ [goal.id]: FAILED });
      return false;
    }
  };
  const editGoal = async (goal, changes) => {
    await within(updateDoc(doc(db, 'goals', goal.id), { ...changes, updatedAt: serverTimestamp() }));
    change('goals', (list) => list.map((g) => (g.id === goal.id ? { ...g, ...changes, updatedAt: new Date() } : g)));
  };
  const addGoal = async (fields, id) => {
    const goal = { userId: user.uid, ...fields, status: 'active', progressPercent: 0, tier: 1 };
    await within(setDoc(doc(db, 'goals', id), { ...goal, createdAt: serverTimestamp() }));
    track('goal_created');
    change('goals', (list) => [{ id, ...goal, createdAt: new Date() }, ...list]);
    setTimeout(close, 0);
  };
  const revise = async (goal, fields) => {
    const changes = { ...fields };
    if (fields.title !== goal.title) changes.previousTitle = goal.title;
    await editGoal(goal, changes);
    setTimeout(close, 0);
  };
  const move = (goal, state, extra = {}) => editGoal(goal, { status: state, closedAt: state === 'active' ? null : new Date().toISOString(), ...extra });
  const remove = (goal) => attempt(goal, async () => {
    const batch = writeBatch(db);
    goal.steps.forEach((step) => batch.delete(doc(db, 'subgoals', step.id)));
    batch.delete(doc(db, 'goals', goal.id));
    await within(batch.commit());
    change('goals', (list) => list.filter((g) => g.id !== goal.id));
    change('subgoals', (list) => list.filter((s) => s.goalId !== goal.id));
    setSheet(null);
  });

  const editStep = (goal, step, changes) => attempt(goal, async () => {
    const show = (values) => change('subgoals', (list) => list.map((s) => (s.id === step.id ? { ...s, ...values } : s)));
    show(changes);
    try {
      await within(updateDoc(doc(db, 'subgoals', step.id), changes));
    } catch (err) {
      show({ title: step.title, completed: step.completed });
      throw err;
    }
    if ('completed' in changes) track('goal_progress_updated', { completed: changes.completed });
  });
  const deleteStep = (goal, step) => attempt(goal, async () => {
    await within(deleteDoc(doc(db, 'subgoals', step.id)));
    change('subgoals', (list) => list.filter((s) => s.id !== step.id));
  });
  const addStep = (goal, title, id) => attempt(goal, async () => {
    const step = { userId: user.uid, goalId: goal.id, title, completed: false };
    await within(setDoc(doc(db, 'subgoals', id), { ...step, createdAt: serverTimestamp() }));
    change('subgoals', (list) => [...list.filter((s) => s.id !== id), { id, ...step, createdAt: new Date() }]);
  });

  const past = (goal, note) => (
    <article key={goal.id} className="past-goal">
      <h3 className={goalState(goal) === 'let_go' ? 'is-crossed' : ''}>{goal.title}</h3>
      {note}
      <div className="row">
        <button type="button" className="link" onClick={() => attempt(goal, () => move(goal, 'active'))}>Pick it up again</button>
        <button type="button" className="link" onClick={() => setSheet({ type: 'delete', goal })}>Delete</button>
      </div>
      <Problem>{problem[goal.id]}</Problem>
    </article>
  );

  return (
    <>
      <div className="head">
        <h1>Goals</h1>
        <button type="button" className="btn" onClick={() => setSheet({ type: 'add' })}>Add a goal</button>
      </div>

      {active.length === 0 && (
        <section className="card">
          <h2>Nothing on the page right now</h2>
          <p className="soft">Start with one small thing you’d like to try. You can revise it, finish it, or let it go.</p>
        </section>
      )}
      {active.map((goal) => {
        const next = nextStep(goal.steps);
        const allDone = goal.steps.length > 0 && !next;
        return (
          <article key={goal.id} className="card goal">
            <h2><Revised before={goal.previousTitle} after={goal.title} /></h2>
            <p className="soft">{[areaLabel(goal.lifeArea), stepSummary(goal.steps)].filter(Boolean).join(', ')}</p>
            {goal.description && <p className="why">{goal.description}</p>}
            {goal.steps.length > 0 && (
              <ul className="steps">
                {goal.steps.map((step) => (
                  <Step key={step.id} step={step} next={step === next}
                    onToggle={(s) => editStep(goal, s, { completed: !s.completed })}
                    onRename={(s, title) => editStep(goal, s, { title })}
                    onDelete={(s) => deleteStep(goal, s)} />
                ))}
              </ul>
            )}
            {allDone && <Paper>that’s every step. finished, or one more?</Paper>}
            <Problem>{problem[goal.id]}</Problem>
            <div className="card-actions">
              <AddStep onAdd={(title, id) => addStep(goal, title, id)} />
              <button type="button" className="link" onClick={() => setSheet({ type: 'revise', goal })}>Revise</button>
              <button type="button" className="link" onClick={() => setSheet({ type: 'let-go', goal })}>Let it go</button>
              <button type="button" className="link push" onClick={() => attempt(goal, () => move(goal, 'completed'))}>Finish it</button>
            </div>
          </article>
        );
      })}

      {finished.length > 0 && (
        <section className="past">
          <h2 className="label">Finished</h2>
          {finished.map((goal) => past(goal, toDate(goal.closedAt) && <p className="soft">{fullDate(toDate(goal.closedAt))}</p>))}
        </section>
      )}
      {letGo.length > 0 && (
        <section className="past">
          <h2 className="label">Let go</h2>
          {letGo.map((goal) => past(goal, goal.letGoNote && <Paper>{goal.letGoNote}</Paper>))}
        </section>
      )}

      {adding && <GoalForm uid={user.uid} onSave={addGoal} onClose={close} />}
      {sheet?.type === 'revise' && <GoalForm uid={user.uid} goal={sheet.goal} onSave={(fields) => revise(sheet.goal, fields)} onClose={close} />}
      {sheet?.type === 'let-go' && (
        <LetGo goal={sheet.goal} onClose={close} onSave={async (letGoNote) => { await move(sheet.goal, 'let_go', { letGoNote }); close(); }} />
      )}
      {sheet?.type === 'delete' && (
        <Sheet title="Delete this goal?" onClose={close}>
          <p>“{sheet.goal.title}”{sheet.goal.steps.length > 0 && ' and its steps'} will be gone for good.</p>
          <Problem>{problem[sheet.goal.id]}</Problem>
          <div className="row">
            <button type="button" className="btn" onClick={() => remove(sheet.goal)}>Delete it</button>
            <button type="button" className="link" onClick={close}>Keep it</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
