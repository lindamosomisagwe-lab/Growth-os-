import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase-config';
import { INVITE_MESSAGES, bypassesInvite, checkInvite, redeemInvite } from '../lib/invites';
import { beginAccess } from '../lib/access';
import { track } from '../lib/analytics';
import { Field, Problem } from './ui';

const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match. Try again, or reset your password.',
  'auth/wrong-password': 'That email and password don’t match. Try again, or reset your password.',
  'auth/user-not-found': 'That email and password don’t match. Try again, or reset your password.',
  'auth/invalid-email': 'That email doesn’t look right. Please check it.',
  'auth/email-already-in-use': 'There’s already an account with that email. Try signing in instead.',
  'auth/weak-password': 'Please choose a longer password, at least 8 characters.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes, then try again.',
  'auth/network-request-failed': 'We couldn’t connect. Check your internet and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
};
const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const say = (err) => (QUIET.includes(err?.code) ? '' : MESSAGES[err?.code] || 'Something went wrong. Please try again.');

export function AuthPage({ title, children, foot }) {
  useEffect(() => { document.title = `${title} · Ever in Draft`; }, [title]);
  return (
    <div className="auth">
      <Link to="/" className="wordmark">Ever in Draft</Link>
      <main>
        <h1>{title}</h1>
        {children}
      </main>
      {foot && <p className="auth-foot">{foot}</p>}
    </div>
  );
}

// Google refuses to sign people in inside other apps' built-in browsers.
const INSIDE_APP = /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Snapchat/i.test(navigator.userAgent);

function GoogleButton({ onClick, disabled }) {
  if (INSIDE_APP) {
    return <p className="soft small">To use Google, open this page in your phone’s own browser. Look for “Open in browser” in the menu at the top.</p>;
  }
  return (
    <button type="button" className="btn ghost wide google" onClick={onClick} disabled={disabled}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      Continue with Google
    </button>
  );
}

function Password({ value, onChange, isNew }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <Field label="Password" hint={isNew ? 'At least 8 characters' : undefined} type={shown ? 'text' : 'password'} required minLength={isNew ? 8 : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'} value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="link" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}<span className="sr-only"> password</span></button>
    </div>
  );
}

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState('');
  // The app moves on by itself once someone is signed in.
  const run = async (work) => {
    setBusy(true); setProblem(''); setNote('');
    try { await work(); } catch (err) { setProblem(say(err)); } finally { setBusy(false); }
  };
  const reset = () => {
    if (!email.trim()) { setNote(''); setProblem('Type your email above first, then choose this again.'); return; }
    run(async () => {
      try { await sendPasswordResetEmail(auth, email.trim()); } catch (err) { if (err?.code !== 'auth/user-not-found') throw err; }
      setNote('If there’s an account with that email, a reset link is on its way.');
    });
  };
  return (
    <AuthPage title="Pick up where you left off" foot={<>New here? <Link to="/signup">Use your invite</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => signInWithEmailAndPassword(auth, email.trim(), password)); }}>
        <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Password value={password} onChange={setPassword} />
        <Problem>{problem}</Problem>
        <p className="saved" role="status">{note}</p>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'One moment…' : 'Sign in'}</button>
        <button type="button" className="link" onClick={reset} disabled={busy}>I’ve forgotten my password</button>
      </form>
      <p className="or">or</p>
      <GoogleButton disabled={busy} onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))} />
    </AuthPage>
  );
}

function AgeAndTerms({ checked, onChange }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>I meet the <Link to="/terms" target="_blank">minimum age for my country</Link>, and I agree to the <Link to="/terms" target="_blank">terms</Link> and <Link to="/privacy" target="_blank">privacy notice</Link></span>
    </label>
  );
}

export function SignupPage() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [oldEnough, setOldEnough] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  // Existing members and founders don't need a code. Returns a message
  // when access couldn't be given, which the invite page then shows.
  const giveAccess = async (user, isNew) => {
    if (bypassesInvite(user)) return '';
    const snap = await getDoc(doc(db, 'users', user.uid));
    const known = snap.exists() ? snap.data() : {};
    if (known.betaAccess === true || known.onboardingComplete === true) return '';
    const result = await checkInvite(code, user.uid);
    if (!result.ok) return INVITE_MESSAGES[result.reason] || INVITE_MESSAGES.invalid;
    await redeemInvite(result.code, user, result);
    if (isNew) track('account_created', { via: 'signup' });
    return '';
  };

  const join = async (signIn) => {
    if (!oldEnough) { setProblem('Please tick the box about age and terms first.'); return; }
    setBusy(true);
    setProblem('');
    if (code.trim()) {
      const result = await checkInvite(code);
      if (!result.ok) { setProblem(INVITE_MESSAGES[result.reason] || INVITE_MESSAGES.invalid); setBusy(false); return; }
    }
    const finish = beginAccess();
    let message = '';
    try {
      const { user, isNew } = await signIn();
      message = await giveAccess(user, isNew);
    } catch (err) {
      message = say(err);
      setProblem(message);
    } finally {
      finish(message);
      setBusy(false);
    }
  };
  const withEmail = async () => ({ user: (await createUserWithEmailAndPassword(auth, email.trim(), password)).user, isNew: true });
  const withGoogle = async () => {
    const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
    return { user, isNew: user.metadata?.creationTime === user.metadata?.lastSignInTime };
  };

  return (
    <AuthPage title="Start your first draft" foot={<>Already have an account? <Link to="/login">Sign in</Link></>}>
      <p className="lead">Ever in Draft is a small private beta. No invite yet? <a href="/#first-draft">Join the waitlist</a></p>
      <form onSubmit={(e) => { e.preventDefault(); join(withEmail); }}>
        <Field label="Invite code" placeholder="EID-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" className="code" value={code} onChange={(e) => setCode(e.target.value)} />
        <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Password isNew value={password} onChange={setPassword} />
        <AgeAndTerms checked={oldEnough} onChange={setOldEnough} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'One moment…' : 'Create my account'}</button>
      </form>
      <p className="or">or</p>
      <GoogleButton disabled={busy} onClick={() => join(withGoogle)} />
    </AuthPage>
  );
}

// For someone who is signed in but hasn't used an invite yet.
export function InviteGate({ user, message, onAccess }) {
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(message || '');
  const submit = async (event) => {
    event.preventDefault();
    if (!agreed) { setProblem('Please tick the box about age and terms first.'); return; }
    setBusy(true);
    setProblem('');
    const result = await checkInvite(code, user.uid);
    if (!result.ok) { setProblem(INVITE_MESSAGES[result.reason] || INVITE_MESSAGES.invalid); setBusy(false); return; }
    try {
      await redeemInvite(result.code, user, result);
      track('account_created', { via: 'invite_gate' });
      onAccess();
    } catch (err) {
      console.error('Invite redemption failed:', err);
      setProblem('That didn’t go through. Your code is still good, so please try again.');
      setBusy(false);
    }
  };
  return (
    <AuthPage title="The First Draft is private" foot={<button type="button" className="link" onClick={() => signOut(auth)}>Sign out</button>}>
      <p className="lead">Enter your invite code to come in. If you don’t have one yet, sign out and join the waitlist on the homepage.</p>
      <form onSubmit={submit}>
        <Field label="Invite code" placeholder="EID-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" className="code" value={code} onChange={(e) => setCode(e.target.value)} />
        <AgeAndTerms checked={agreed} onChange={setAgreed} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Checking…' : 'Come in'}</button>
      </form>
    </AuthPage>
  );
}
