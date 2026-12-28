import React from 'react';
import { Sun, Compass, FlaskConical, Archive, CircleUserRound } from 'lucide-react';

export const DESTINATIONS = [
  { id: 'today', path: '/today', icon: Sun, label: 'Today' },
  { id: 'discover', path: '/discover', icon: Compass, label: 'Discover' },
  { id: 'experiments', path: '/experiments', icon: FlaskConical, label: 'Experiments' },
  { id: 'archive', path: '/archive', icon: Archive, label: 'Archive' },
  { id: 'you', path: '/you', icon: CircleUserRound, label: 'You' },
];

export default function Sidebar({ activePage, setActivePage, user }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-wordmark">Ever in Draft</div>
        <div className="sidebar-tagline">Always curious. Never finished.</div>
      </div>
      <nav className="sidebar-nav" aria-label="Primary">
        {DESTINATIONS.map(item => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              type="button"
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setActivePage(item.id)}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="sidebar-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="sidebar-user" aria-hidden="true">
        {user?.displayName || user?.email || ''}
      </div>
    </aside>
  );
}
