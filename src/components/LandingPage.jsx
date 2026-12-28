import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { submitWaitlist } from '../lib/waitlist';
import { track } from '../lib/analytics';
import { HERO_IMG, WINDOW_IMG } from '../assets/campaign';

const PILLARS = [
  { title: 'The Edit', text: 'A curious look at the culture of becoming. What is worth keeping, and what can be revised?' },
  { title: 'Field Notes', text: 'Treat life as a series of small experiments. Notice what happens. Keep what helps.' },
  { title: 'The Archive', text: 'Letters, check-ins and chapters you can return to, in your own time and your own words.' },
];

const PHRASES = ['Always curious', 'Never finished', 'No new you', 'Just a new draft', 'Pick up where you left off'];

function LineReveal({ children, delay = 0, immediate = false }) {
  const reduce = useReducedMotion();
  return (
    <span className="v7-line-mask">
      <motion.span
        className="v7-line-inner"
        initial={reduce ? false : { y: '110%' }}
        {...(immediate ? { animate: { y: 0 } } : { whileInView: { y: 0 }, viewport: { once: true, amount: 0.2 } })}
        transition={{ duration: 1, delay, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Words({ text, em = false, startDelay = 0 }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  return words.map((word, i) => (
    <motion.span
      key={i}
      className={em ? 'v7-word v7-word-em' : 'v7-word'}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay: startDelay + i * 0.045, ease: 'easeOut' }}
    >
      {word}{' '}
    </motion.span>
  ));
}

function Reveal({ children, className, delay = 0, as = 'div' }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] || motion.div;
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

export default function LandingPage() {
  const reduce = useReducedMotion();
  const [email, setEmail] = useState('');
  const [betaInterest, setBetaInterest] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => { track('landing_view'); }, []);

  const joinWaitlist = async (event) => {
    event.preventDefault();
    if (honeypot) { setStatus('done'); return; }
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
    <div className="landing-body v7">
      <header className="v7-header">
        <nav className="v7-nav-left" aria-label="Public">
          <a href="#pillars" className="v7-hoverline">The Edit</a>
          <a href="#first-draft" className="v7-hoverline">First Draft</a>
        </nav>
        <Link to="/" className="v7-wordmark" aria-label="Ever in Draft home">EVER IN DRAFT</Link>
        <nav className="v7-nav-right" aria-label="Account">
          <a href="#first-draft" className="v7-hoverline">Join</a>
          <Link to="/login" className="v7-hoverline">Sign in</Link>
        </nav>
      </header>

      <main>
        <section className="v7-hero">
          <motion.img
            className="v7-hero-img"
            src={HERO_IMG}
            alt=""
            initial={reduce ? false : { scale: 1 }}
            animate={reduce ? undefined : { scale: 1.08 }}
            transition={{ duration: 16, ease: 'linear' }}
          />
          <div className="v7-hero-shade" aria-hidden="true" />
          <div className="v7-hero-copy">
            <motion.p className="v7-label v7-label-light" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15 }}>
              Always curious. Never finished.
            </motion.p>
            <h1 className="v7-title">
              <LineReveal delay={0.25} immediate>No new you.</LineReveal>
              <LineReveal delay={0.45} immediate><em>Just a new draft.</em></LineReveal>
            </h1>
            <motion.div className="v7-hero-actions" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.6 }}>
              <a href="#first-draft" className="v7-cta v7-hoverline">Join the First Draft</a>
              <Link to="/signup" className="v7-cta v7-hoverline">Start your draft</Link>
            </motion.div>
          </div>
          <p className="v7-hero-caption">Edition 01 · The First Draft</p>
        </section>

        <section className="v7-manifesto">
          <Reveal>
            <p className="v7-label">Guided personal development</p>
            <p className="v7-manifesto-text">
              <Words text="For curious people who want to understand themselves, discover what matters and act on their own terms." />{' '}
              <Words text="Grow at your own pace, in your own direction." em startDelay={0.75} />
            </p>
            <p className="v7-manifesto-sub">Pick up where you left off. Gaps are part of the draft, not a reason to start over.</p>
          </Reveal>
        </section>

        <section className="v7-photo">
          <Reveal as="figure" className="v7-photo-figure">
            <div className="v7-photo-wrap">
              <img src={WINDOW_IMG} alt="Morning light by a window" loading="lazy" />
            </div>
            <figcaption>
              <span>Field Notes</span>
              <span>An ordinary life, beautifully revised</span>
            </figcaption>
          </Reveal>
        </section>

        <section id="pillars" className="v7-pillars" aria-label="How Ever in Draft works">
          <Reveal className="v7-pillars-head">
            <p className="v7-label">How it works</p>
            <h2>Three ways <em>in.</em></h2>
          </Reveal>
          <div className="v7-grid">
            {PILLARS.map((pillar, index) => (
              <Reveal key={pillar.title} as="article" className="v7-pillar" delay={index * 0.14}>
                <p className="v7-num">{String(index + 1).padStart(2, '0')}</p>
                <motion.h3
                  initial={reduce ? false : { opacity: 0, x: -32 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.85, delay: index * 0.14 + 0.1, ease: [0.22, 1, 0.36, 1] }}
                >
                  {pillar.title}
                </motion.h3>
                <p>{pillar.text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <div className="v7-phrases" aria-label={PHRASES.join('. ')}>
          <div className="v7-marquee" aria-hidden="true">
            {[0, 1].map((copy) => (
              <div className="v7-marquee-track" key={copy}>
                {PHRASES.map((phrase) => <span key={phrase}>{phrase}</span>)}
              </div>
            ))}
          </div>
        </div>

        <section id="first-draft" className="v7-waitlist" aria-labelledby="waitlist-heading">
          <div className="v7-waitlist-grid">
          <Reveal className="v7-waitlist-main">
            <p className="v7-label">The First Draft</p>
            <h2 id="waitlist-heading">Be first to read<br />the <em>next draft.</em></h2>
            <p className="v7-waitlist-copy">
              Join the waitlist for launch news and early access. The first
              private beta will be small, free and invite only, starting with
              students figuring out independence.
            </p>
            {status === 'done' ? (
              <div className="v7-done" role="status">
                <p className="v7-label">Confirmed</p>
                <h3>You are on the list.</h3>
                <p>Thank you for your curiosity. We will write when the First Draft opens.</p>
              </div>
            ) : (
              <form className="v7-form" onSubmit={joinWaitlist} noValidate>
                <label htmlFor="waitlist-email">Email address</label>
                <input id="waitlist-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                  <label htmlFor="waitlist-website">Website</label>
                  <input id="waitlist-website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>
                <label className="v7-check">
                  <input type="checkbox" checked={betaInterest} onChange={(e) => setBetaInterest(e.target.checked)} />
                  <span>I am interested in the private beta.</span>
                </label>
                <label className="v7-check">
                  <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} />
                  <span>Email me occasional Ever in Draft news. This is separate from waitlist updates.</span>
                </label>
                {status === 'error' && <p className="v7-error" role="alert">{error}</p>}
                <button type="submit" className="v7-submit v7-hoverline" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Joining...' : 'Join the First Draft'}
                </button>
                <p className="v7-note">
                  We use your email only for the waitlist and, if you tick the box
                  above, occasional news. Read the <Link to="/privacy">privacy notice</Link>.
                </p>
              </form>
            )}
          </Reveal>
          <Reveal as="aside" className="v7-waitlist-panel" delay={0.15}>
            <p className="v7-label v7-label-light">What happens next</p>
            <p className="v7-waitlist-quote">An ordinary life,<br /><em>beautifully revised.</em></p>
            <ol className="v7-waitlist-steps">
              <li><span>01</span><p>Join the First Draft with your email.</p></li>
              <li><span>02</span><p>Confirm your place from your inbox.</p></li>
              <li><span>03</span><p>We write when the private beta opens.</p></li>
            </ol>
            <p className="v7-waitlist-panel-foot">Edition 01 · Always curious. Never finished.</p>
          </Reveal>
          </div>
        </section>
      </main>

      <footer className="v7-footer">
        <Reveal>
          <p className="v7-footer-wordmark">EVER IN DRAFT</p>
          <p className="v7-footer-row">
            <span>© Ever in Draft · Always curious. Never finished.</span>
            <span className="v7-footer-links">
              <a href="mailto:everindraft@gmail.com" className="v7-hoverline">everindraft@gmail.com</a>
              <Link to="/privacy" className="v7-hoverline">Privacy</Link>
              <Link to="/terms" className="v7-hoverline">Terms</Link>
            </span>
          </p>
        </Reveal>
      </footer>
    </div>
  );
}
