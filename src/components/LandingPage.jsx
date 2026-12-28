import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { submitWaitlist } from '../lib/waitlist';
import { track } from '../lib/analytics';
import { Blob, BlobOutline, Squiggle, Starburst, Arch, DottedPath, Scallop, Sticker, ColourDots } from './decor';

const PILLARS = [
  {
    title: 'The Edit',
    colour: '#70172C',
    blob: '#DCA2C2',
    variant: 'bean',
    tilt: '-1.2deg',
    text: 'A curious look at the culture of becoming. What is worth keeping, and what can be revised?',
  },
  {
    title: 'Field Notes',
    colour: '#173D32',
    blob: '#F4BC39',
    variant: 'pebble',
    tilt: '1deg',
    text: 'Treat life as a series of small experiments. Notice what happens. Keep what helps.',
  },
  {
    title: 'The Archive',
    colour: '#4969BA',
    blob: '#E56D3D',
    variant: 'drop',
    tilt: '-0.8deg',
    text: 'Letters, check-ins and chapters you can return to, in your own time and your own words.',
  },
];

const MARQUEE = ['Always curious', 'Never finished', 'No new you', 'Just a new draft', 'Pick up where you left off'];

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [betaInterest, setBetaInterest] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => { track('landing_view'); }, []);

  const joinWaitlist = async (event) => {
    event.preventDefault();
    // Honeypot: real visitors never see or fill this field. Bots that
    // do get a polite confirmation and nothing is stored.
    if (honeypot) {
      setStatus('done');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus('error');
      setError('Please enter a valid email address.');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      await submitWaitlist({ email: cleanEmail, betaInterest, marketingConsent });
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
          <div className="hero-collage" aria-hidden="true">
            <Blob variant="bean" colour="#F4BC39" className="hero-blob hero-blob-marigold drift-a" />
            <Blob variant="pebble" colour="#DCA2C2" className="hero-blob hero-blob-rose drift-b" />
            <Blob variant="drop" colour="#4969BA" className="hero-blob hero-blob-cobalt drift-c" />
            <Blob variant="mound" colour="#E56D3D" className="hero-blob hero-blob-persimmon drift-b" />
            <BlobOutline variant="pebble" colour="#173D32" className="hero-blob hero-blob-outline drift-a" />
            <Arch colour="#173D32" className="hero-arch" />
            <DottedPath colour="#70172C" className="hero-path" />
            <Starburst colour="#F4BC39" className="hero-starburst spin-slow" />
          </div>

          <div className="hero-inner">
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
              <Sticker colour="#173D32" ink="#EDE5D7" rotate={-3} className="hero-kicker">
                Always curious. Never finished.
              </Sticker>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }} className="landing-title">
              No <em className="title-accent title-accent-rose">new</em> you.
              <br />
              Just a <span className="title-underlined">new draft.<Squiggle colour="#E56D3D" className="title-squiggle" /></span>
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
            <ColourDots className="hero-dots" />
          </div>

          <Starburst colour="#70172C" className="hero-badge">
            First Draft
          </Starburst>
        </section>

        <div className="landing-marquee" aria-hidden="true">
          <div className="landing-marquee-track">
            {[0, 1].map((copy) => (
              <span key={copy} className="landing-marquee-chunk">
                {MARQUEE.map((phrase) => (
                  <span key={phrase} className="landing-marquee-item">
                    {phrase}
                    <span className="landing-marquee-dot" />
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        <section className="landing-pillars" aria-label="How Ever in Draft works">
          {PILLARS.map((pillar, index) => (
            <motion.article
              key={pillar.title}
              className="landing-pillar"
              style={{ '--tilt': pillar.tilt }}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: index * 0.12, ease: 'easeOut' }}
            >
              <div className="pillar-art" aria-hidden="true">
                <Blob variant={pillar.variant} colour={pillar.blob} className="pillar-blob" />
                <span className="pillar-number" style={{ color: pillar.colour }}>
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h2 style={{ color: pillar.colour }}>{pillar.title}</h2>
              <p>{pillar.text}</p>
            </motion.article>
          ))}
        </section>

        <section id="first-draft" className="landing-waitlist-wrap" aria-labelledby="waitlist-heading">
          <Scallop colour="#173D32" className="waitlist-scallop-top" />
          <div className="landing-waitlist">
            <div className="waitlist-collage" aria-hidden="true">
              <Blob variant="bean" colour="#70172C" className="waitlist-blob waitlist-blob-a drift-a" />
              <Blob variant="pebble" colour="#F4BC39" className="waitlist-blob waitlist-blob-b drift-c" />
              <BlobOutline variant="drop" colour="#DCA2C2" className="waitlist-blob waitlist-blob-c drift-b" />
              <Starburst colour="#E56D3D" className="waitlist-starburst spin-slow" />
            </div>
            <div className="landing-waitlist-copy">
              <Sticker colour="#F4BC39" ink="#181817" rotate={-2} className="waitlist-kicker">
                The First Draft
              </Sticker>
              <h2 id="waitlist-heading">
                Be first to read the <em className="title-accent title-accent-marigold">next draft.</em>
              </h2>
              <p>
                Join the waitlist for launch news and early access. The first
                private beta will be small, free and invite only, starting with
                students figuring out independence.
              </p>
              <ColourDots className="waitlist-dots" />
            </div>
            {status === 'done' ? (
              <div className="landing-waitlist-done" role="status">
                <Starburst colour="#F4BC39" className="done-starburst" />
                <h3>You are on the list.</h3>
                <p>Thank you for your curiosity. We will write when the First Draft opens.</p>
              </div>
            ) : (
              <form className="landing-waitlist-form" onSubmit={joinWaitlist} noValidate>
                <label htmlFor="waitlist-email">Email address</label>
                <input id="waitlist-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                  <label htmlFor="waitlist-website">Website</label>
                  <input id="waitlist-website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
                </div>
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
          </div>
          <Scallop colour="#173D32" className="waitlist-scallop-bottom" flip />
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-left">
          <span className="landing-footer-mark">Ever in Draft<span className="landing-logo-dot" aria-hidden="true">.</span></span>
          <span>© Ever in Draft · Always curious. Never finished.</span>
        </div>
        <div className="landing-footer-right">
          <a href="mailto:everindraft@gmail.com" className="landing-footer-link">everindraft@gmail.com</a>
          <Link to="/privacy" className="landing-footer-link">Privacy</Link>
          <Link to="/terms" className="landing-footer-link">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
