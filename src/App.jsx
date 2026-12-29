import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Agentation } from 'agentation';
import Dashboard from './Dashboard';
import OnboardingFlow from './components/OnboardingFlow';
import LandingPage from './components/LandingPage';
import LoginPage from './components/LoginPage';
import SignupPage from './components/SignupPage';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import FounderDashboard from './components/FounderDashboard';
import InviteGate from './components/InviteGate';
import { isFounderEmail } from './lib/beta';
import { trackReturningUser } from './lib/analytics';
import TermsOfServicePage from './components/TermsOfServicePage';
import { auth, db } from './firebase-config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

const ProtectedRoute = ({ user, authChecked, loadingData, onboardingComplete, children }) => {
  if (!authChecked || loadingData) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" />;
  if (!onboardingComplete) return <Navigate to="/onboarding" />;
  return children;
};

const PublicOnlyRoute = ({ user, authChecked, loadingData, onboardingComplete, children }) => {
  if (!authChecked || loadingData) return <LoadingScreen />;
  if (user && onboardingComplete) return <Navigate to="/home" />;
  if (user && !onboardingComplete) return <Navigate to="/onboarding" />;
  return children;
};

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

const LoadingScreen = () => (
  <div style={{ background: 'var(--bg-app)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading...</div>
  </div>
);

const App = () => {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [betaAccess, setBetaAccess] = useState(false);
  const [accessPending, setAccessPending] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      rememberSignedIn(Boolean(currentUser));
      if (currentUser) {
        setUser(currentUser);
        try {
          const docRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(docRef);
          const data = snap.exists() ? snap.data() : {};
          setOnboardingComplete(data.onboardingComplete === true);
          // Private beta: founder accounts and already-onboarded
          // participants always pass; new accounts need an invite.
          setBetaAccess(
            isFounderEmail(currentUser.email)
            || data.betaAccess === true
            || data.onboardingComplete === true,
          );
          trackReturningUser(currentUser.uid);
          // Signup and onboarding set this flag before creating the
          // account, while the invite redemption and first user record
          // are still being written. Recheck once instead of flashing
          // the invite gate at a participant who just joined.
          let pending = false;
          try { pending = sessionStorage.getItem('eid_beta_pending') === '1'; } catch { pending = false; }
          if (pending && !isFounderEmail(currentUser.email)
              && data.betaAccess !== true && data.onboardingComplete !== true) {
            setAccessPending(true);
            setTimeout(async () => {
              try {
                const retry = await getDoc(doc(db, 'users', currentUser.uid));
                const retryData = retry.exists() ? retry.data() : {};
                setOnboardingComplete(retryData.onboardingComplete === true);
                setBetaAccess(retryData.betaAccess === true || retryData.onboardingComplete === true);
              } catch { /* gate will show; invite can be entered there */ }
              try { sessionStorage.removeItem('eid_beta_pending'); } catch { /* ignore */ }
              setAccessPending(false);
            }, 2500);
          }
        } catch (err) {
          console.error("Failed to fetch onboarding status", err);
          setOnboardingComplete(false);
          setBetaAccess(isFounderEmail(currentUser.email));
          setAuthError('We could not load your beta access. Please refresh or sign in again.');
        }
      } else {
        setUser(null);
        setOnboardingComplete(false);
        setBetaAccess(false);
      }
      setAuthChecked(true);
      setLoadingData(false);
    });
    return () => unsubscribe();
  }, []);

  const path = window.location.pathname;
  const checking = !authChecked || loadingData;
  const showHomepageNow = checking && !user && path === '/' && !wasSignedIn();
  if (checking && !showHomepageNow) return <BrowserRouter><LoadingScreen /></BrowserRouter>;

  if (user && accessPending && path !== '/founder') {
    return <BrowserRouter><LoadingScreen /></BrowserRouter>;
  }
  if (user && !betaAccess && path !== '/founder' && path !== '/privacy' && path !== '/terms') {
    return <BrowserRouter>{authError && <p role="alert">{authError}</p>}<InviteGate user={user} onAccess={() => setBetaAccess(true)} /></BrowserRouter>;
  }

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicOnlyRoute user={user} authChecked={authChecked || showHomepageNow} loadingData={loadingData && !showHomepageNow} onboardingComplete={onboardingComplete}><LandingPage /></PublicOnlyRoute>} />
          <Route path="/login" element={<PublicOnlyRoute user={user} authChecked={authChecked} loadingData={loadingData} onboardingComplete={onboardingComplete}><LoginPage /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute user={user} authChecked={authChecked} loadingData={loadingData} onboardingComplete={onboardingComplete}><SignupPage /></PublicOnlyRoute>} />
          
          <Route path="/founder" element={<FounderDashboard />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          
          <Route path="/onboarding" element={
            (!user || !onboardingComplete) ? (
              <OnboardingFlow onComplete={() => setOnboardingComplete(true)} />
            ) : (
              <Navigate to="/home" />
            )
          } />

          <Route path="/*" element={
            <ProtectedRoute user={user} authChecked={authChecked} loadingData={loadingData} onboardingComplete={onboardingComplete}>
              <Dashboard user={user} />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
      {import.meta.env.DEV && (
        <Agentation
          endpoint="http://localhost:4747"
          onSessionCreated={(sessionId) => {
            console.log("Session started:", sessionId);
          }}
        />
      )}
    </>
  );
};

export default App;
