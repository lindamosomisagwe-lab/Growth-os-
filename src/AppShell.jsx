import { useEffect } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import CheckIn from './pages/CheckIn';
import Goals from './pages/Goals';
import Wheel from './pages/Wheel';
import Library from './pages/Library';
import Archive from './pages/Archive';
import You from './pages/You';

const MENU = [
  { to: '/today', label: 'Today', also: ['/check-in'] },
  { to: '/discover', label: 'Discover', also: ['/library'] },
  { to: '/goals', label: 'Goals', also: [] },
  { to: '/archive', label: 'Archive', also: [] },
  { to: '/you', label: 'You', also: [] },
];
const SECTIONS = [
  { label: 'Today', links: [['/today', 'Overview'], ['/check-in', 'Check-in']] },
  { label: 'Discover', links: [['/discover', 'Wheel of Life'], ['/library', 'Library']] },
];
const TITLES = {
  '/today': 'Today', '/check-in': 'Check-in', '/discover': 'Wheel of Life', '/library': 'Library',
  '/goals': 'Goals', '/archive': 'Archive', '/you': 'You',
};
const MOVED = {
  '/home': '/today', '/balance': '/discover', '/experiments': '/goals', '/vault': '/archive',
  '/profile': '/you', '/settings': '/you',
};

export default function AppShell({ user, profile, onProfile }) {
  const { pathname } = useLocation();
  const section = SECTIONS.find((s) => s.links.some(([to]) => to === pathname));

  useEffect(() => {
    window.scrollTo(0, 0);
    if (TITLES[pathname]) document.title = `${TITLES[pathname]} · Ever in Draft`;
  }, [pathname]);

  const page = { user, profile, onProfile };
  return (
    <div className="app">
      <header className="app-bar">
        <NavLink to="/today" className="wordmark">Ever in Draft</NavLink>
        <nav className="menu" aria-label="Main">
          {MENU.map(({ to, label, also }) => {
            const here = pathname === to || also.includes(pathname);
            return <NavLink key={to} to={to} className={here ? 'is-here' : ''} aria-current={here ? 'page' : undefined}><span>{label}</span></NavLink>;
          })}
        </nav>
      </header>
      <main className="page" key={pathname}>
        {section && (
          <nav className="tabs" aria-label={section.label}>
            {section.links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </nav>
        )}
        <Routes>
          <Route path="/today" element={<Home {...page} />} />
          <Route path="/check-in" element={<CheckIn {...page} />} />
          <Route path="/discover" element={<Wheel {...page} />} />
          <Route path="/library" element={<Library {...page} />} />
          <Route path="/goals" element={<Goals {...page} />} />
          <Route path="/archive" element={<Archive {...page} />} />
          <Route path="/you" element={<You {...page} />} />
          {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </main>
    </div>
  );
}
