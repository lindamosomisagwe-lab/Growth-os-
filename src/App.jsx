import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase-config';
import LandingPage from './components/LandingPage';
import { Loading } from './components/ui';
import { isFounderEmail } from './lib/beta';
import { trackReturningUser } from './lib/analytics';
import { waitForAccess } from './lib/access';

const AppShell = lazy(() => import('./AppShell'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const authPage = (name) => lazy(() => import('./components/AuthPages').then((m) => ({ default: m[name] })));
const LoginPage = authPage('LoginPage');
const SignupPage = authPage('SignupPage');
const InviteGate = authPage('InviteGate');
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./components/TermsOfServicePage'));
const FounderDashboard = lazy(() => import('./components/FounderDashboard'));
const DevNotes = import.meta.env.DEV ? lazy(() => import('agentation').then((m) => ({ default: m.Agentation }))) : null;

// Remembers whether someone was signed in last time, so visitors see the
// homepage straight away while returning people don't see it flash past.
const SIGNED_IN_KEY = 'eid_was_signed_in';
const wasSignedIn = () => {
  try { return localStorage.getItem(SIGNED_IN_KEY) === '1'; } catch { return false; }
};
const rememberSignedIn = (signedIn) => {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_KEY, '1');
    else localStorage.removeItem(SIGNED_IN_KEY);
  } catch { /* storage unavailable */ }
};

const HOME_TITLE = document.title;
const cleanName = (name) => (!name || name === 'Traveler' ? '' : name);

async function loadAccount(user) {
  const snap = await getDoc(doc(db, 'users', user.uid));
  const data = snap.exists() ? snap.data() : {};
  let still = false;
  try {
    const prefs = await getDoc(doc(db, 'users', user.uid, 'preferences', 'settings'));
    still = prefs.exists() && prefs.data().reducedMotion === true;
  } catch { /* the default is fine */ }
  return {
    onboarded: data.onboardingComplete === true,
    // Founders and people already inside always pass; new accounts need an invite.
    access: isFounderEmail(user.email) || data.betaAccess === true || data.onboardingComplete === true,
    profile: { name: cleanName(user.displayName) || cleanName(data.name), mark: user.photoURL || '', still },
  };
}

function Screens() {
  // state: checking | out | in | failed
  const [session, setSession] = useState({ state: 'checking' });
  const { pathname } = useLocation();
  const current = useRef(null);

  const enter = async (user) => {
    setSession({ state: 'checking', user });
    const message = await waitForAccess();
    try {
      const account = await loadAccount(user);
      if (current.current !== user.uid) return;
      setSession({ state: 'in', user, message, ...account });
      trackReturningUser(user.uid);
    } catch (err) {
      console.error('Could not load the account:', err);
      if (current.current === user.uid) setSession({ state: 'failed', user });
    }
  };

  useEffect(() => onAuthStateChanged(auth, (user) => {
    rememberSignedIn(Boolean(user));
    if (!user) { current.current = null; setSession({ state: 'out' }); return; }
    if (current.current === user.uid) return;
    current.current = user.uid;
    enter(user);
  }), []);

  const still = Boolean(session.profile?.still);
  useEffect(() => { document.documentElement.dataset.reducedMotion = String(still); }, [still]);
  useEffect(() => { if (['/', '/login', '/signup', '/onboarding'].includes(pathname)) document.title = HOME_TITLE; }, [pathname]);

  const setProfile = (changes) => setSession((prev) => ({ ...prev, profile: { ...prev.profile, ...changes } }));
  const { state, user, onboarded, access, profile } = session;

  const open = ['/privacy', '/terms', '/founder'].includes(pathname);
  if (!open) {
    if (state === 'checking') {
      // Sign-up stays on screen while it finishes, so its messages aren't lost.
      const keepPage = !user && ((pathname === '/' && !wasSignedIn()) || pathname === '/login' || pathname === '/signup');
      if (!keepPage) return <Loading />;
    }
    if (state === 'failed') {
      return <div className="auth"><main><h1>We couldn’t open your draft</h1><p className="lead">Everything you’ve written is safe. Check your connection and try again.</p><button type="button" className="btn" onClick={() => enter(user)}>Try again</button></main></div>;
    }
    if (state === 'in' && !access) {
      return <InviteGate user={user} message={session.message} onAccess={() => setSession((prev) => ({ ...prev, access: true }))} />;
    }
  }
  const inside = state === 'in';
  const home = onboarded ? '/today' : '/onboarding';
  const visitor = (page) => (inside ? <Navigate to={home} replace /> : page);

  return (
    <Routes>
      <Route path="/" element={visitor(<LandingPage />)} />
      <Route path="/login" element={visitor(<LoginPage />)} />
      <Route path="/signup" element={visitor(<SignupPage />)} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsOfServicePage />} />
      <Route path="/founder" element={<FounderDashboard />} />
      <Route path="/onboarding" element={!inside ? <Navigate to="/signup" replace /> : onboarded ? <Navigate to="/today" replace />
        : <Onboarding user={user} profile={profile} onComplete={({ name }) => setSession((prev) => ({ ...prev, onboarded: true, profile: { ...prev.profile, name } }))} />} />
      <Route path="/*" element={!inside ? <Navigate to="/login" replace /> : !onboarded ? <Navigate to="/onboarding" replace />
        : <AppShell user={user} profile={profile} onProfile={setProfile} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <>
      <BrowserRouter>
        <Suspense fallback={<Loading />}><Screens /></Suspense>
      </BrowserRouter>
      {DevNotes && <Suspense fallback={null}><DevNotes /></Suspense>}
    </>
  );
}
