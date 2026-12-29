import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import HomeView from './components/HomeView';
import BalanceView from './components/BalanceView';
import GoalsView from './components/GoalsView';
import DailyLog from './components/DailyLog';
import VaultView from './components/VaultView';
import ProfileView from './components/ProfileView';
import SettingsView from './components/SettingsView';
import LibraryView from './components/LibraryView';

const ROUTES = {
  '/today': 'today', '/home': 'today', '/check-in': 'today',
  '/discover': 'discover', '/balance': 'discover', '/library': 'discover',
  '/experiments': 'experiments', '/goals': 'experiments',
  '/archive': 'archive', '/vault': 'archive',
  '/you': 'you', '/profile': 'you', '/settings': 'you',
};
const PATHS = { today:'/today', discover:'/discover', experiments:'/experiments', archive:'/archive', you:'/you',
  home:'/today', balance:'/discover', library:'/discover', goals:'/experiments', vault:'/archive', checkin:'/check-in', profile:'/you', settings:'/you' };

function SubNav({ options, value, onChange, label }) {
  return (
    <div className="sub-nav" role="tablist" aria-label={label}>
      {options.map(o => (
        <button key={o.id} type="button" role="tab" aria-selected={value===o.id}
          className={value===o.id ? 'sub-nav-btn active' : 'sub-nav-btn'}
          onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

export default function Dashboard({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const activePage = ROUTES[location.pathname] || 'today';
  const initialDiscover = location.pathname === '/library' ? 'library' : 'balance';
  const initialYou = location.pathname === '/settings' ? 'settings' : 'profile';
  const [discoverTab, setDiscoverTab] = useState(initialDiscover);
  const [youTab, setYouTab] = useState(initialYou);
  const [todayTab, setTodayTab] = useState(location.pathname === '/check-in' ? 'checkin' : 'focus');

  const setActivePage = (page) => navigate(PATHS[page] || '/today');

  const page = useMemo(() => {
    switch (activePage) {
      case 'discover': return <>
        <SubNav label="Discover" value={discoverTab} onChange={setDiscoverTab}
          options={[{id:'balance',label:'Wheel of Life'},{id:'library',label:'Library'}]} />
        {discoverTab === 'library' ? <LibraryView /> : <BalanceView user={user} setActivePage={setActivePage} />}
      </>;
      case 'experiments': return <GoalsView user={user} setActivePage={setActivePage} />;
      case 'archive': return <VaultView user={user} />;
      case 'you': return <>
        <SubNav label="You" value={youTab} onChange={setYouTab}
          options={[{id:'profile',label:'Profile'},{id:'settings',label:'Settings'}]} />
        {youTab === 'settings' ? <SettingsView user={user} /> : <ProfileView user={user} />}
      </>;
      case 'today':
      default: return <>
        <SubNav label="Today" value={todayTab} onChange={setTodayTab}
          options={[{id:'focus',label:'Focus'},{id:'checkin',label:'Check-in'}]} />
        {todayTab === 'checkin' ? <DailyLog user={user} /> : <HomeView user={user} setActivePage={setActivePage} />}
      </>;
    }
  }, [activePage, discoverTab, youTab, todayTab, user]);

  return (
    <div className="app-shell" style={{ background: 'var(--bg-app)' }}>
      <Sidebar activePage={activePage} setActivePage={setActivePage} user={user} />
      <main className="main-scroll" style={{ position: 'relative' }}>{page}</main>
    </div>
  );
}
