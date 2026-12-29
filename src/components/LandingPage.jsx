import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import heroImg from '../assets/hero.jpg';
import './LandingPage.css';

// The database is large, so it loads after the page is on screen.
const waitlist = () => import('../lib/waitlist');
const countView = () => import('../lib/analytics').then((m) => m.track('landing_view')).catch(() => {});

const MOODS = ['great', 'good', 'okay', 'low', 'rough'];

const AREAS = [
  { label: 'Mental health', now: 7, before: 6 },
  { label: 'Physical health', now: 4, before: 4 },
  { label: 'Career', now: 6, before: 5 },
  { label: 'Life vision', now: 8, before: 8 },
  { label: 'Growth', now: 7, before: 6 },
  { label: 'Spirituality', now: 5, before: 5 },
  { label: 'Creativity', now: 3, before: 5 },
  { label: 'Relationships', now: 8, before: 7 },
];

const RADIUS = 104;

function point(index, distance) {
  const angle = ((index * 45 - 90) * Math.PI) / 180;
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
}

const outline = (key) => AREAS
  .map((area, i) => point(i, (area[key] / 10) * RADIUS).map((n) => n.toFixed(1)).join(','))
  .join(' ');

function PenLine({ className }) {
  return (
    <svg className={className} viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true">
      <path d="M3 17C70 7 150 5 236 7C300 8 356 10 397 5C399 8 397 12 392 13C330 17 262 14 190 16C130 17 66 20 8 26C3 26 1 20 3 17Z" />
    </svg>
  );
}

function Paper({ children, className = '' }) {
  return (
    <span className={`lp-paper ${className}`}>
      <span className="lp-paper-face">{children}</span>
    </span>
  );
}

function Wheel() {
  return (
    <svg className="lp-wheel" viewBox="-215 -140 430 280" role="img" aria-label="A wheel with eight parts of life scored out of ten. Today is in burgundy, and the last draft is in black dashes.">
      <circle className="lp-wheel-rim" r={RADIUS} />
      {[78, 52, 26].map((r) => <circle key={r} className="lp-wheel-ring" r={r} />)}
      <path className="lp-wheel-ring" d="M0 -104V104M-104 0H104M-73.5 -73.5L73.5 73.5M73.5 -73.5L-73.5 73.5" />
      <g className="lp-wheel-now">
        <polygon points={outline('now')} />
        {AREAS.map((area, i) => {
          const [cx, cy] = point(i, (area.now / 10) * RADIUS);
          return <circle key={area.label} cx={cx} cy={cy} r="3.6" />;
        })}
      </g>
      <polygon className="lp-wheel-before" points={outline('before')} />
      {AREAS.map((area, i) => {
        const [x, y] = point(i, 119);
        const middle = i === 0 || i === 4;
        return (
          <text key={area.label} x={x} y={y + (i === 0 ? -2 : i === 4 ? 9 : 4)} textAnchor={middle ? 'middle' : x > 0 ? 'start' : 'end'}>
            {area.label}
          </text>
        );
      })}
    </svg>
  );
}

// Something to pass on after joining: the campaign picture.
function Share() {
  const [note, setNote] = useState('');
  const share = async () => {
    setNote('');
    try {
      const file = new File([await (await fetch('/same-you-still-going.jpg')).blob()], 'same-you-still-going.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: 'New year, new you? Same you, still going. everindraft.vercel.app' });
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      setNote('Saved to your downloads.');
    } catch (err) {
      if (err?.name !== 'AbortError') setNote('That didn’t work here. Press and hold the picture to save it.');
    }
  };
  return (
    <div className="lp-share">
      <img src="/same-you-still-going.jpg" alt="New year, new you, crossed out. Same you, still going, written underneath." width="1080" height="1920" loading="lazy" />
      <div>
        <p>Know someone who could do without a new them this year?</p>
        <button type="button" className="lp-button" onClick={share}>Share the picture</button>
        <p className="lp-note" role="status">{note}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [email, setEmail] = useState('');
  const [betaInterest, setBetaInterest] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [honeypot, setHoneypot] = useState('');
  useEffect(() => {
    const timer = setTimeout(countView, 2500);
    // Links such as /#first-draft arrive before the page is drawn.
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    return () => clearTimeout(timer);
  }, []);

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
      const { submitWaitlist } = await waitlist();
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
    <div className="lp">
      <div className="lp-hero">
        <img className="lp-hero-img" src={heroImg} alt="" width="975" height="931" fetchpriority="high" />
        <div className="lp-hero-shade" aria-hidden="true" />
        <header className="lp-header lp-wrap">
          <Link to="/" className="lp-wordmark">Ever in Draft</Link>
          <nav aria-label="Main">
            <a href="#how" className="lp-nav-how">How it works</a>
            <Link to="/login">Sign in</Link>
          </nav>
        </header>
        <div className="lp-hero-copy lp-wrap">
          <h1>
            <del className="lp-old">New year, new you.</del>{' '}
            <Paper className="lp-same">same you, still going</Paper>{' '}
            <span className="lp-new">Just a <em>new draft.<PenLine className="lp-underline" /></em></span>
          </h1>
          <ul className="lp-note-card">
            <li>keep the parts that work</li>
            <li>cross out what doesn’t</li>
            <li>gaps are fine. leave them in</li>
          </ul>
        </div>
      </div>

      <div className="lp-band">
        <div className="lp-wrap lp-band-inner">
          <p>A place to notice how life is going, try something small, and change your mind on the page.</p>
          <div className="lp-band-join">
            <a href="#first-draft" className="lp-button">Join the First Draft</a>
            <p className="lp-band-note">A private beta, by invite. Join the list and we’ll write when there’s a place.</p>
          </div>
        </div>
      </div>

      <main>
        <section id="how" className="lp-wrap lp-how">
          <h2>What you do here, <del>every day</del> <em>when you like</em></h2>

          <article className="lp-row">
            <div>
              <h3>Say how today was</h3>
              <p>One word and one line. Miss a day, or ten, and it just carries on from where you stopped.</p>
              <p className="lp-moods" aria-hidden="true">
                {MOODS.map((mood) => <span key={mood} className={mood === 'good' ? 'is-picked' : undefined}>{mood}</span>)}
              </p>
            </div>
            <div className="lp-row-aside">
              <Paper className="lp-quiet">two quiet days in between.<br />that’s allowed</Paper>
            </div>
          </article>

          <article className="lp-row lp-row-wheel">
            <div>
              <h3>See the whole picture</h3>
              <p>Score eight parts of your life when you feel like it. Your last draft stays underneath, so you can see what moved.</p>
            </div>
            <Wheel />
          </article>

          <article className="lp-row">
            <div>
              <h3>Write to who you’re becoming</h3>
              <p>Seal a letter, pick a date, and forget about it. It stays shut until then.</p>
            </div>
            <div className="lp-letter" aria-hidden="true">
              <p>To me, next summer</p>
              <i /><i /><i /><i />
              <strong>Opens July 1, 2027</strong>
            </div>
          </article>
        </section>

        <section id="first-draft" className="lp-join" aria-labelledby="waitlist-heading">
          <div className="lp-wrap lp-join-inner">
            <div>
              <h2 id="waitlist-heading">Start before you’re ready.</h2>
              <p>Join the waitlist for launch news and early access. The first private beta will be small, free and invite only. We’re starting with students figuring out independence, and everyone on the list will hear when it opens up.</p>
            </div>
            {status === 'done' ? (
              <div className="lp-done" role="status">
                <h3>You’re on the list.</h3>
                <p>Thank you for your curiosity. We’ll write when the First Draft opens.</p>
                <Share />
              </div>
            ) : (
            <form className="lp-form" onSubmit={joinWaitlist} noValidate>
              <label htmlFor="waitlist-email">Your email</label>
              <input id="waitlist-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required aria-invalid={status === 'error'} aria-describedby={status === 'error' ? 'waitlist-error' : undefined} />
              <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                <label htmlFor="waitlist-website">Website</label>
                <input id="waitlist-website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>
              <label className="lp-check">
                <input type="checkbox" checked={betaInterest} onChange={(e) => setBetaInterest(e.target.checked)} />
                <span>I am interested in the private beta.</span>
              </label>
              <label className="lp-check">
                <input type="checkbox" checked={marketingConsent} onChange={(e) => setMarketingConsent(e.target.checked)} />
                <span>Email me occasional Ever in Draft news. This is separate from waitlist updates.</span>
              </label>
              {status === 'error' && <p id="waitlist-error" className="lp-error" role="alert">{error}</p>}
              <button type="submit" className="lp-submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Joining...' : 'Join the First Draft'}
              </button>
              <p className="lp-note">
                We use your email only for the waitlist and, if you tick the box
                above, occasional news. Read the <Link to="/privacy">privacy notice</Link>.
              </p>
            </form>
            )}
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <span>© Ever in Draft</span>
          <nav aria-label="Footer">
            <Link to="/signup">Have an invite?</Link>
            <a href="mailto:everindraft@gmail.com">everindraft@gmail.com</a>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
