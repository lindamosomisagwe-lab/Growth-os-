import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import useMine from '../lib/useMine';
import useDraft from '../lib/useDraft';
import { newId, within } from '../lib/save';
import { getWellnessConsent, setWellnessConsent } from '../lib/consent';
import { AREAS } from '../lib/areas';
import { fullDate, timeOf, toDate } from '../lib/dates';
import { emptyRatings, lowestRatedDimension, normalizeRatings, ratedCount, wheelAverage } from '../lib/wheel';
import { track } from '../lib/analytics';
import { Field, LoadError, Loading, Paper, Problem, WellnessAsk } from '../components/ui';

const NAMES = ['wheel_scores'];
const R = 104;
const LINES = {
  physical_health: 'Physical\nhealth', career_finances: 'Career &\nfinances', life_vision: 'Life\nvision',
  personal_development: 'Personal\ndevelopment', mental_health: 'Mental health',
};
const at = (i, distance) => {
  const angle = ((i * 45 - 90) * Math.PI) / 180;
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
};
const shapeOf = (values) => AREAS.map(({ key }, i) => [values[key], i])
  .filter(([value]) => value != null)
  .map(([value, i]) => at(i, (value / 10) * R).map((n) => n.toFixed(1)).join(',')).join(' ');

// Lets the points glide to a new score instead of jumping.
function useGlide(target) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reducedMotion === 'true';
    let frame;
    const step = () => {
      let moving = false;
      const next = {};
      for (const { key } of AREAS) {
        const to = target[key];
        const from = current.current[key];
        if (to == null || still) { next[key] = to; continue; }
        const gap = to - (from ?? 0);
        if (Math.abs(gap) > 0.02) { next[key] = (from ?? 0) + gap * 0.18; moving = true; } else next[key] = to;
      }
      current.current = next;
      setShown(next);
      if (moving) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

function Radar({ ratings, before, picked, onPick }) {
  const shown = useGlide(ratings);
  const shape = shapeOf(shown);
  const beforeShape = before ? shapeOf(before) : '';
  return (
    <div className="radar">
      <svg viewBox="-171 -152 342 304" aria-hidden="true">
        <circle className="radar-rim" r={R} />
        {[78, 52, 26].map((r) => <circle key={r} className="radar-ring" r={r} />)}
        <path className="radar-ring" d="M0 -104V104M-104 0H104M-73.5 -73.5L73.5 73.5M73.5 -73.5L-73.5 73.5" />
        <circle className="radar-pulse" r={R} />
        <polygon className="radar-halo" points={shape} />
        <g className="radar-now">
          <polygon points={shape} />
          {AREAS.map(({ key }, i) => {
            if (shown[key] == null) return null;
            const [cx, cy] = at(i, (shown[key] / 10) * R);
            return <circle key={key} cx={cx} cy={cy} r={key === picked ? 7 : 4} className={key === picked ? 'is-picked' : ''} />;
          })}
        </g>
        {beforeShape && <polygon className="radar-before" points={beforeShape} />}
      </svg>
      {AREAS.map(({ key, label }, i) => {
        const [x, y] = at(i, 110);
        const side = Math.abs(x) < 5 ? 'middle' : x > 0 ? 'right' : 'left';
        return (
          <button key={key} type="button" className={`radar-label ${side}`} aria-pressed={key === picked}
            aria-label={`${label}, ${ratings[key] == null ? 'not scored' : `${ratings[key]} out of 10`}`}
            style={{ left: `${((171 + x) / 342) * 100}%`, top: `${((152 + y + (i === 0 ? -14 : i === 4 ? 16 : 0)) / 304) * 100}%` }}
            onClick={() => onPick(key)}>{LINES[key] || label}</button>
        );
      })}
    </div>
  );
}

const noteFor = (now, was) => {
  if (now == null) return 'slide to give it a number. skip it if you like';
  if (was == null) return 'first time on the page';
  if (now < was) return `down ${was - now}. what changed?`;
  if (now > was) return `up ${now - was}. what helped?`;
  return 'steady. that counts too';
};

export default function Wheel({ user }) {
  const { status, data, reload, change } = useMine(user.uid, NAMES);
  const drafts = useMemo(() => (data.wheel_scores || [])
    .map((d) => ({ ...d, ratings: normalizeRatings(d.ratings || d.scores || {}), when: toDate(d.createdAt || d.snapshotDate) || new Date() }))
    .sort((a, b) => timeOf(b.when) - timeOf(a.when)), [data.wheel_scores]);
  const [draft, setDraft, clearDraft] = useDraft(`${user.uid}_wheel`, null);
  const [asking, setAsking] = useState(false);
  const id = useRef(newId());
  const [picked, setPicked] = useState(AREAS[0].key);
  const [againstId, setAgainstId] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [saved, setSaved] = useState(false);

  const base = useMemo(() => drafts[0]?.ratings || emptyRatings(), [drafts]);
  const ratings = draft?.ratings || base;
  const notes = draft?.notes || drafts[0]?.notes || {};
  // While scoring, compare with the last saved draft; otherwise with the one before it.
  const against = drafts.find((d) => d.id === againstId) || (draft ? drafts[0] : drafts[1]);

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <LoadError onRetry={reload} />;

  const set = (changes) => { setDraft({ ratings, notes, ...changes }); setSaved(false); setProblem(''); };
  const now = ratings[picked];
  const was = against?.ratings[picked];
  const area = AREAS.find((a) => a.key === picked);
  const count = ratedCount(ratings);
  const moved = against ? AREAS.filter(({ key }) => ratings[key] != null && against.ratings[key] != null && ratings[key] !== against.ratings[key]) : [];
  const lowest = !draft && lowestRatedDimension(base);

  // Scores say something about health, so the first save asks permission.
  const save = async () => {
    setBusy(true);
    setProblem('');
    try {
      if (!(await getWellnessConsent(user.uid))) { setAsking(true); setBusy(false); return; }
      const record = { userId: user.uid, ratings, notes, average: wheelAverage(ratings), ratedCount: count };
      const ref = doc(db, 'wheel_scores', id.current);
      try {
        await within(setDoc(ref, { ...record, createdAt: serverTimestamp() }));
      } catch (err) {
        // Saved drafts can't be changed, so a refusal can mean that an
        // earlier slow try got there after all.
        if (err?.code !== 'permission-denied' || !(await within(getDoc(ref))).exists()) throw err;
      }
      track('wheel_completed', { rated: count });
      change('wheel_scores', (list) => [...list, { id: id.current, ...record, createdAt: new Date() }]);
      id.current = newId();
      clearDraft(null);
      setAgainstId('');
      setSaved(true);
    } catch {
      setProblem('This draft isn’t saved yet. Your numbers are still here, so check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>The whole picture</h1>
      <p className="lead">
        {against ? `Burgundy is now. The black dashes are your draft from ${fullDate(against.when)}.`
          : 'Pick a part of life and give it a number. Leave out anything you like.'}
      </p>
      <div className="wheel">
        <Radar ratings={ratings} before={against?.ratings} picked={picked} onPick={setPicked} />
        <div className="wheel-panel">
          <div className="score">
            <h2 id="area-name">{area.label}</h2>
            <p>
              {was != null && now != null && was !== now && <del>{was}</del>}{' '}
              {now == null ? <span className="soft">not scored</span> : <><strong>{now}</strong> out of 10</>}
            </p>
          </div>
          <input type="range" min="0" max="10" value={now ?? 0} aria-labelledby="area-name"
            aria-valuetext={now == null ? 'not scored' : `${now} out of 10`}
            onChange={(e) => set({ ratings: { ...ratings, [picked]: Number(e.target.value) || null } })} />
          <Paper>{noteFor(now, was)}</Paper>
          <Field key={picked} label="What’s behind the number" hint="Optional" as="textarea" rows={2} value={notes[picked] || ''}
            onChange={(e) => set({ notes: { ...notes, [picked]: e.target.value } })} />
          {asking && (
            <WellnessAsk
              declineLabel="No, don’t save it"
              onAllow={async () => { await setWellnessConsent(user.uid, true); setAsking(false); save(); }}
              onDecline={() => setAsking(false)}
            />
          )}
          <Problem>{problem}</Problem>
          <button type="button" className="btn wide" disabled={busy || !draft || count === 0} onClick={save}>{busy ? 'Saving…' : 'Save this draft'}</button>
          <p className="saved" role="status">{saved && 'Saved. Your earlier drafts are kept below.'}</p>
        </div>
      </div>

      {drafts.length > 1 && (
        <section className="block">
          <Field label="Compare with" as="select" value={against?.id || ''} onChange={(e) => setAgainstId(e.target.value)}>
            {drafts.slice(draft ? 0 : 1).map((d) => <option key={d.id} value={d.id}>{fullDate(d.when)}</option>)}
          </Field>
          {moved.length > 0 ? (
            <ul className="moved">
              {moved.map(({ key, label }) => <li key={key}><span>{label}</span><span><del>{against.ratings[key]}</del> <strong>{ratings[key]}</strong></span></li>)}
            </ul>
          ) : <p className="soft">Nothing has moved between these two.</p>}
        </section>
      )}
      {lowest && (
        <p className="block">{AREAS.find((a) => a.key === lowest.key).label} is the lowest on your wheel. <Link to={`/library?area=${lowest.key}`}>Find something to read or watch</Link></p>
      )}
    </>
  );
}
