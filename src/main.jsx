import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/figtree';
import '@fontsource/gochi-hand';
import './index.css';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { cleanUrl } from './lib/tracking';

// After an update, old page files are gone. Refresh once to get the new ones.
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem('eid_refreshed') || 0);
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem('eid_refreshed', String(Date.now()));
    event.preventDefault();
    window.location.reload();
  } catch { /* the page shows a refresh button instead */ }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Analytics beforeSend={(event) => ({ ...event, url: cleanUrl(event.url) })} />
  </React.StrictMode>
);
