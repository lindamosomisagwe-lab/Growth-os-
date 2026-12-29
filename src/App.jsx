import { Component, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import { Loading } from './components/ui';
import { rememberArrival } from './lib/tracking';
import { wasSignedIn } from './lib/remember';

// Accounts and the database load only when someone leaves the homepage.
const Session = lazy(() => import('./Session'));
const PrivacyPolicyPage = lazy(() => import('./components/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./components/TermsOfServicePage'));
const DevNotes = import.meta.env.DEV ? lazy(() => import('agentation').then((m) => ({ default: m.Agentation }))) : null;

const HOME_TITLE = document.title;
const TITLES = { '/': HOME_TITLE, '/privacy': 'Privacy · Ever in Draft', '/terms': 'Terms · Ever in Draft', '/founder': 'Founder · Ever in Draft' };

function Front() {
  const { pathname } = useLocation();
  useEffect(() => { if (TITLES[pathname]) document.title = TITLES[pathname]; }, [pathname]);
  useEffect(() => { if (!window.location.hash) window.scrollTo(0, 0); }, [pathname]);
  if (pathname === '/' && !wasSignedIn()) return <LandingPage />;
  if (pathname === '/privacy') return <PrivacyPolicyPage />;
  if (pathname === '/terms') return <TermsOfServicePage />;
  return <Session />;
}

// If a page can't be drawn, say so instead of leaving the screen empty.
class Safety extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) { console.error('Page failed:', error); }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="auth">
        <main>
          <h1>This page needs a refresh</h1>
          <p className="lead">Ever in Draft may have just been updated. Everything you’ve saved is safe.</p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>Refresh</button>
        </main>
      </div>
    );
  }
}

export default function App() {
  useEffect(rememberArrival, []);
  return (
    <Safety>
      <BrowserRouter>
        <Suspense fallback={<Loading />}><Front /></Suspense>
      </BrowserRouter>
      {DevNotes && <Suspense fallback={null}><DevNotes /></Suspense>}
    </Safety>
  );
}
