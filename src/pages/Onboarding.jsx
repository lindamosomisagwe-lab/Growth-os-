import { useEffect, useRef, useState } from 'react';
import useDraft from '../lib/useDraft';
import { within } from '../lib/save';
import { signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase-config';
import { AREAS } from '../lib/areas';
import { track } from '../lib/analytics';
import { Field, Problem } from '../components/ui';

const STEPS = 4;

export default function Onboarding({ user, profile, onComplete }) {
  const [form, setForm, clearForm] = useDraft(`${user.uid}_welcome`, { step: 1, name: profile.name, area: '', goal: '', plan: ['', ''], wellness: false });
  const { step, name, area, goal, plan, wellness } = form;
  const put = (key) => (value) => setForm({ ...form, [key]: value });
  const [setStep, setName, setArea, setGoal, setPlan, setWellness] = ['step', 'name', 'area', 'goal', 'plan', 'wellness'].map(put);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const heading = useRef(null);
  useEffect(() => { if (step > 1) heading.current?.focus(); window.scrollTo(0, 0); }, [step]);

  // The account record goes last. If anything before it fails, trying
  // again writes over the same first goal instead of making a second.
  const save = async () => {
    setBusy(true);
    setProblem('');
    try {
      await within(write(), 20000);
      track('onboarding_completed');
      clearForm(form);
      onComplete({ name: name.trim() });
    } catch (err) {
      console.error('Onboarding failed to save:', err);
      setProblem('That isn’t saved yet. Your answers are still here, so check your connection and try again.');
      setBusy(false);
    }
  };

  const write = async () => {
    if (goal.trim()) {
        const goalId = `first_${user.uid}`;
        await setDoc(doc(db, 'goals', goalId), {
          userId: user.uid, title: goal.trim(), lifeArea: area, description: '', tier: 1, progressPercent: 0, status: 'active', createdAt: serverTimestamp(),
        });
        const steps = plan.map((text) => text.trim()).filter(Boolean);
        await Promise.all(steps.map((title, order) => setDoc(doc(db, 'subgoals', `${goalId}_${order}`), {
          userId: user.uid, goalId, title, order, completed: false, createdAt: serverTimestamp(),
        })));
      }
      const progressRef = doc(db, 'user_progress', user.uid);
      if (!(await getDoc(progressRef)).exists()) {
        await setDoc(progressRef, { totalXp: 0, currentChapter: 1, streakDays: 0, goalsCompleted: 0, totalCheckIns: 0, lastActiveDate: null });
      }
      await setDoc(doc(db, 'consent_records', `consent_${user.uid}_${Date.now()}`), {
        userId: user.uid, consentVersion: '1.3-wellness-and-wheel', accountDataConsent: true, healthDataConsent: wellness, analyticsConsent: false,
        consentTimestamp: serverTimestamp()
      });
      if (name.trim() !== (user.displayName || '')) await updateProfile(user, { displayName: name.trim() });
      const userRef = doc(db, 'users', user.uid);
      const known = await getDoc(userRef);
      await setDoc(userRef, {
        email: user.email, name: name.trim(), displayName: name.trim(), onboardingComplete: true, wellnessConsent: wellness, primaryLifeArea: area,
        ...(known.exists() && known.data().createdAt ? {} : { createdAt: serverTimestamp() }),
      }, { merge: true });
  };

  const next = (event) => {
    event.preventDefault();
    if (step === STEPS) save(); else setStep(step + 1);
  };
  const titles = ['What should we call you?', 'Where would you like to start?', 'What would you like to try?', 'One last thing'];

  return (
    <div className="auth onboarding">
      <div className="auth-top"><span className="wordmark">Ever in Draft</span><span className="soft">{step} of {STEPS}</span></div>
      <main>
        <form onSubmit={next}>
          <h1 ref={heading} tabIndex={-1}>{titles[step - 1]}</h1>
          {step === 1 && <Field label="Your name" autoComplete="given-name" autoFocus maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />}
          {step === 2 && (
            <>
              <p className="lead">Pick the part of life that wants some attention. You can skip this.</p>
              <div className="choices" role="group" aria-label="Part of life">
                {AREAS.map(({ key, label }) => <button key={key} type="button" aria-pressed={area === key} onClick={() => setArea(area === key ? '' : key)}>{label}</button>)}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p className="lead">Something small is good. You can revise it, or let it go, whenever you like.</p>
              <Field label="Your first goal" placeholder="Run 5K without stopping" maxLength={200} value={goal} onChange={(e) => setGoal(e.target.value)} />
              {goal.trim() && plan.map((text, i) => (
                <Field key={i} label={i === 0 ? 'A first small step' : 'And maybe one after that'} hint="Optional" placeholder={i === 0 ? 'Find my running shoes' : 'Walk the route once'} maxLength={200}
                  value={text} onChange={(e) => setPlan(plan.map((p, n) => (n === i ? e.target.value : p)))} />
              ))}
            </>
          )}
          {step === 4 && (
            <>
              <p className="lead">Ever in Draft can keep your moods, sleep, energy, water, reflections and wheel scores. It’s private, it’s up to you, and you can change it any time.</p>
              <label className="tick"><input type="checkbox" checked={wellness} onChange={(e) => setWellness(e.target.checked)} /><span>Yes, store these when I choose to add them</span></label>
              <p className="soft">Leave it unticked and everything else still works.</p>
            </>
          )}
          <Problem>{problem}</Problem>
          <div className="row between">
            {step > 1 ? <button type="button" className="link" onClick={() => setStep(step - 1)}>Back</button>
              : <button type="button" className="link" onClick={() => signOut(auth)}>Sign out</button>}
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving…' : step === STEPS ? 'Open my draft' : (step === 2 && !area) || (step === 3 && !goal.trim()) ? 'Skip for now' : 'Next'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
