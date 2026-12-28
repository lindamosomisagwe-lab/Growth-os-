import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase-config';

const PILLARS = [
  { title: 'The Edit', colour: '#70172C', text: 'A curious look at the culture of becoming. What is worth keeping, and what can be revised?' },
  { title: 'Field Notes', colour: '#F4BC39', text: 'Treat life as a series of small experiments. Notice what happens. Keep what helps.' },
  { title: 'The Archive', colour: '#4969BA', text: 'Letters, check-ins and chapters you can return to, in your own time and your own words.' },
];

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [betaInterest, setBetaInterest] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const joinWaitlist = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      setError('Please enter a valid email address.');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      await addDoc(collection(db, 'waitlist'), {
        email: cleanEmail,
        betaInterest,
        marketingConsent,
        source: 'landing',
        createdAt: serverTimestamp(),
      });
      setStatus('done');
      setEmail('');
      setBetaInterest(false);
      setMarketingConsent(false);
    } catch (err) {
      console.error('Waitlist signup failed:', err);
      setStatus('error');
      setError('That did not save. Please try again, or write to everindraft@gmail.com.');
    }
  };

  return (
    <div className="landing-body">
      <header className="landing-header">
        <Link to="/" className="landing-logo" aria-label="Ever in Draft home">
          Ever in Draft<span className="landing-logo-dot" aria-hidden="true">.</span>
        </Link>
        <nav className="landing-nav" aria-label="Public">
          <a href="#first-draft" className="landing-signin">Join the First Draft</a>
          <Link to="/login" className="landing-signin">Sign in</Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} className="landing-eyebrow">
            Always curious. Never finished.
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }} className="landing-title">
            No new you.<br />Just a new draft.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }} className="landing-description">
            Ever in Draft is a guided personal development platform for curious
            people who want to understand themselves, discover what matters and
            act on their own terms. Grow at your own pace, in your own direction.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }} className="landing-actions">
            <a href="#first-draft" className="landing-btn">Join the First Draft</a>
            <Link to="/signup" className="landing-btn landing-btn-secondary">Start your draft</Link>
          </motion.div>
          <p className="landing-subtext">Pick up where you left off. Gaps are part of the draft, not a reason to start over.</p>
          <div className="landing-dots" aria-hidden="true">
            <span style={{ background: '#70172C' }} /><span style={{ background: '#173D32' }} />
            <span style={{ background: '#F4BC39' }} /><span style={{ background: '#DCA2C2' }} />
            <span style={{ background: '#E56D3D' }} /><span style={{ background: '#4969BA' }} />
          </div>
        </section>

        <section className="landing-pillars" aria-label="How Ever in Draft works">
          {PILLARS.map((pillar) => (
            <article key={pillar.title} className="landing-pillar">
              <span className="landing-pillar-dot" style={{ background: pillar.colour }} aria-hidden="true" />
              <h2>{pillar.title}</h2>
              <p>{pillar.text}</p>
            </article>
          ))}
        </section>

        <section id="first-draft" className="landing-waitlist" aria-labelledby="waitlist-heading">
          <div className="landing-waitlist-copy">
            <p className="landing-eyebrow landing-eyebrow-left">The First Draft</p>
            <h2 id="waitlist-heading">Be first to read the next draft.</h2>
            <p>
              Join the waitlist for launch news and early access. The first
              private beta will be small, free and invite only, starting with
              students figuring out independence.
            </p>
          </div>
          {status === 'done' ? (
            <div className="landing-waitlist-done" role="status">
              <h3>You are on the list.</h3>
              <p>Thank you for your curiosity. We will write when the First Draft opens.</p>
            </div>
          ) : (
            <form className="landing-waitlist-form" onSubmit={joinWaitlist} noValidate>
              <label htmlFor="waitlist-email">Email address</label>
              <input id="waitlist-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label className="landing-check">
                <input type="checkbox" checked={betaInterest} onChange={(event) => setBetaInterest(event.target.checked)} />
                <span>I am interested in the private beta.</span>
              </label>
              <label className="landing-check">
                <input type="checkbox" checked={marketingConsent} onChange={(event) => setMarketingConsent(event.target.checked)} />
                <span>Email me occasional Ever in Draft news. This is separate from waitlist updates.</span>
              </label>
              {status === 'error' && <p className="landing-form-error" role="alert">{error}</p>}
              <button type="submit" className="landing-btn landing-waitlist-submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Joining...' : 'Join the First Draft'}
              </button>
              <p className="landing-form-note">
                We use your email only for the waitlist and, if you tick the box
                above, occasional news. Read the <Link to="/privacy">privacy notice</Link>.
              </p>
            </form>
          )}
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-left">© Ever in Draft · Always curious. Never finished.</div>
        <div className="landing-footer-right">
          <a href="mailto:everindraft@gmail.com" className="landing-footer-link">everindraft@gmail.com</a>
          <Link to="/privacy" className="landing-footer-link">Privacy</Link>
          <Link to="/terms" className="landing-footer-link">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
