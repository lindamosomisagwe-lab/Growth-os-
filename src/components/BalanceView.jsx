import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pageCard, expandCollapse } from '../lib/animations';
import { DIMENSION_META, getTopResourcesForDimension } from '../data/resources';
import { db } from '../firebase-config';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { WHEEL_DIMENSIONS as DIMENSIONS, emptyRatings, normalizeRatings, wheelAverage, ratedCount, lowestRatedDimension } from '../lib/wheel';
import { coverUrlWithFallback, isBlankCover } from '../lib/progress';
import { track } from '../lib/analytics';

export default function BalanceView({ user, setActivePage }) {
  const [data, setData] = useState({ ratings: emptyRatings(), notes: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [hasSavedAssessment, setHasSavedAssessment] = useState(false);
  const [snapshots, setSnapshots] = useState([]);
  const [compareFromId, setCompareFromId] = useState('');
  const [compareToId, setCompareToId] = useState('');

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'wheel_scores'), where('userId', '==', user.uid)));
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const time = (d) => {
          const value = d.createdAt || d.snapshotDate;
          return value?.toDate ? value.toDate().getTime() : (Date.parse(value) || 0);
        };
        docs.sort((a,b) => time(b)-time(a));
        // Every saved assessment is a snapshot. Keep the full history
        // so snapshots can be listed and compared, as the earlier
        // Wheel of Life view allowed.
        setSnapshots(docs.map(d => ({
          id: d.id,
          ratings: normalizeRatings(d.ratings || d.scores || {}),
          average: d.average ?? wheelAverage(normalizeRatings(d.ratings || d.scores || {})),
          date: new Date(time(d)),
        })));
        if (docs[0]) {
          setData({ ratings: normalizeRatings(docs[0].ratings || docs[0].scores || {}), notes: docs[0].notes || {} });
          setHasSavedAssessment(true);
        }
      } catch (err) { console.error('Failed to load Wheel of Life:', err); }
      finally { setLoading(false); }
    })();
  }, [user]);

  const saveAssessment = async () => {
    if (!user || ratedCount(data.ratings) === 0) return;
    setSaving(true); setSaveMessage('');
    try {
      const savedRef = await addDoc(collection(db, 'wheel_scores'), {
        userId: user.uid,
        ratings: data.ratings,
        notes: data.notes,
        average: wheelAverage(data.ratings),
        ratedCount: ratedCount(data.ratings),
        createdAt: serverTimestamp(),
      });
      track('wheel_completed', { rated: ratedCount(data.ratings) });
      setSnapshots(prev => [{
        id: savedRef.id,
        ratings: { ...data.ratings },
        average: wheelAverage(data.ratings),
        date: new Date(),
      }, ...prev]);
      setDirty(false); setHasSavedAssessment(true);
      setSaveMessage('Saved. Home and Balance now use these ratings.');
    } catch (err) {
      console.error('Failed to save Wheel of Life:', err);
      setSaveMessage('Could not save. Check your connection and try again.');
    } finally { setSaving(false); }
  };

  const [expandedNotes, setExpandedNotes] = useState({});

  const changeRating = (key, value) => {
    setData(prev => ({
      ...prev,
      ratings: { ...prev.ratings, [key]: Number(value) }
    })); setDirty(true);
  };

  const changeNote = (key, note) => {
    setData(prev => ({
      ...prev,
      notes: { ...prev.notes, [key]: note }
    })); setDirty(true);
  };

  const toggleNote = (key) => {
    setExpandedNotes(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const lowestDim = useMemo(() => lowestRatedDimension(data.ratings), [data.ratings]);
  const average = wheelAverage(data.ratings);
  const rated = ratedCount(data.ratings);

  // ------------------------------------------------------------ //
  // SVG Wheel calculations
  // ------------------------------------------------------------ //
  const cx = 200;
  const cy = 200;
  const maxR = 145;
  const numSegments = DIMENSIONS.length;
  const angleStep = (2 * Math.PI) / numSegments;
  const rings = [2, 4, 6, 8, 10];

  function labelPos(index) {
    const angle = index * angleStep - Math.PI / 2;
    const r = maxR + 24;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  }

  return (
    <div className="content-wrap" style={{ paddingBottom: '80px' }}>
      <div className="hud-bar">
        <div>
          <h1 className="page-heading" style={{ fontSize: '32px', fontWeight: 700, fontFamily: "'Noto Serif Display', Georgia, serif", color: '#181817', margin: 0 }}>Life Balance.</h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>Wheel of Life Assessment</div>
        </div>
      </div>

      <div className="card" style={{ background:'#F7F1E5', border:'1px solid rgba(24,24,23,0.08)', padding:20, marginBottom:16 }} aria-live="polite">
        {loading ? <p style={{margin:0}}>Loading your saved ratings…</p> : average == null ? (
          <p style={{margin:0}}><strong>Not assessed yet.</strong> Move only the sliders you want to rate. Unrated areas stay unrated; Ever in Draft will not invent a score.</p>
        ) : (
          <p style={{margin:0}}><strong>Average {average}/10</strong> across {rated} of 8 rated areas. The average is the mean of rated areas only.</p>
        )}
        <div style={{display:'flex',gap:12,alignItems:'center',marginTop:14,flexWrap:'wrap'}}>
          <button type="button" className="btn-primary" onClick={saveAssessment} disabled={saving || rated===0} style={{padding:'10px 18px',borderRadius:8,border:'none',cursor:rated?'pointer':'not-allowed',fontWeight:600}}>
            {saving ? 'Saving…' : dirty || !hasSavedAssessment ? 'Save assessment' : 'Saved'}
          </button>
          {saveMessage && <span style={{fontSize:13,color:'var(--text-secondary)'}}>{saveMessage}</span>}
        </div>
        <ul className="sr-only">{DIMENSIONS.map(d=><li key={d.key}>{d.label}: {data.ratings[d.key] ?? 'not rated'}</li>)}</ul>
      </div>
      <motion.div initial="hidden" animate="visible" className="dashboard-grid">
        {/* The Wheel Chart Card */}
        <motion.div custom={0} variants={pageCard} className="card col-span-2" style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', borderLeft: '4px solid #5c8fa8', padding: 24 }}>

          <div style={{ width: "100%", display: "flex", justifyContent: "center", alignItems: "center", marginBottom: "1rem" }}>
            <svg viewBox="0 0 400 400" width="100%" style={{ maxWidth: '440px', display: 'block', margin: '0 auto', overflow: 'visible' }}>
              {/* Background rings */}
              {rings.map(ring => (
                <circle key={ring} cx={cx} cy={cy} r={(ring / 10) * maxR} fill="none" stroke="rgba(24,24,23,0.08)" strokeWidth="1" />
              ))}

              {/* Spoke lines */}
              {DIMENSIONS.map((_, i) => {
                const angle = i * angleStep - Math.PI / 2;
                return (
                  <line key={`line-${i}`} x1={cx} y1={cy} x2={cx + maxR * Math.cos(angle)} y2={cy + maxR * Math.sin(angle)} stroke="rgba(24,24,23,0.08)" strokeWidth="1" />
                );
              })}

              {/* Polygon connecting all dots */}
              {rated >= 3 && <polygon
                points={DIMENSIONS.filter(dim => data.ratings[dim.key] != null).map((dim) => { const i = DIMENSIONS.indexOf(dim);
                  const score = data.ratings[dim.key];
                  const angle = i * angleStep - Math.PI / 2;
                  const r = (score / 10) * maxR;
                  return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
                }).join(' ')}
                fill="rgba(92,143,168,0.12)"
                stroke="#5c8fa8"
                strokeWidth="1.5"
                strokeLinejoin="round"
                style={{ transition: 'points 0.3s ease' }}
              />}

              {/* Dots at score position */}
              {DIMENSIONS.map((dim, i) => {
                const score = data.ratings[dim.key];
                if (score == null) return null;
                const angle = i * angleStep - Math.PI / 2;
                const r = (score / 10) * maxR;
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                return (
                  <g key={`dot-${dim.key}`} style={{ transition: 'transform 0.3s ease' }}>
                    <circle cx={x} cy={y} r={6} fill="white" stroke={dim.color} strokeWidth="2" />
                    <circle cx={x} cy={y} r={3} fill={dim.color} />
                  </g>
                );
              })}

              {/* Labels */}
              {DIMENSIONS.map((dim, i) => {
                const pos = labelPos(i);
                const angle = i * angleStep - Math.PI / 2;
                const anchor = Math.abs(Math.cos(angle)) < 0.2 ? 'middle' : Math.cos(angle) > 0 ? 'start' : 'end';
                const score = data.ratings[dim.key];
                return (
                  <g key={`label-${dim.key}`}>
                    <text x={pos.x} y={pos.y - 4} textAnchor={anchor} fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif" fontSize="10" fontWeight="600" fill="rgba(24,24,23,0.45)">
                      {dim.label.toUpperCase()}
                    </text>
                    <text x={pos.x} y={pos.y + 12} textAnchor={anchor} fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif" fontSize="13" fontWeight="700" fill={dim.color}>
                      {score ?? '—'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </motion.div>

        {/* Sliders Grid */}
        {DIMENSIONS.map((dim, i) => (
          <motion.div
            key={dim.key}
            custom={i + 1}
            variants={pageCard}
            className="card"
            style={{
              padding: '20px',
              display: 'flex', flexDirection: 'column', gap: '12px',
              background: '#F7F1E5',
              border: '1px solid rgba(24,24,23,0.08)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="card-title" style={{ color: '#181817' }}>{dim.label}</span>
              <span style={{ fontWeight: '700', color: dim.color, fontSize: '18px' }}>
                {data.ratings[dim.key] ?? 'Not rated'} {data.ratings[dim.key] != null && <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 'normal' }}>/ 10</span>}
              </span>
            </div>

            <input
              type="range"
              min="1" max="10"
              value={data.ratings[dim.key] ?? 1} aria-label={`${dim.label} rating`} aria-valuetext={data.ratings[dim.key] == null ? 'Not rated' : `${data.ratings[dim.key]} out of 10`}
              onChange={e => changeRating(dim.key, e.target.value)}
              className="flat-slider"
              style={{ accentColor: dim.color, width: '100%', height: '4px', borderRadius: '2px', background: 'rgba(24,24,23,0.08)' }}
            />

            <AnimatePresence>
              {expandedNotes[dim.key] ? (
                <motion.div
                  variants={expandCollapse}
                  initial="hidden" animate="visible" exit="exit"
                  style={{ overflow: 'hidden' }}
                >
                  <textarea
                    autoFocus
                    placeholder="What is shaping this area right now?"
                    value={data.notes[dim.key] || ""}
                    onChange={e => changeNote(dim.key, e.target.value)}
                    rows={2}
                    style={{
                      width: '100%', marginTop: '8px', background: 'rgba(24,24,23,0.01)',
                      border: '1px solid rgba(24,24,23,0.12)', color: '#181817',
                      borderRadius: '8px', padding: '10px', fontSize: '13px',
                      resize: 'none', outline: 'none', boxSizing: 'border-box'
                    }}
                  />
                </motion.div>
              ) : (
                <motion.button
                  onClick={() => toggleNote(dim.key)}
                  whileHover={{ filter: 'brightness(1.2)' }}
                  whileTap={{ scale: 0.95 }}
                  style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: 'rgba(24,24,23,0.4)', fontSize: '12px', cursor: 'pointer', padding: '4px 0', fontWeight: 600, outline: 'none' }}
                >
                  + Add reflection
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </motion.div>

      {/* Snapshot history and comparison, restored from the earlier
          Wheel of Life view. Each saved assessment is one snapshot. */}
      <section className="card" style={{ background:'#F7F1E5', border:'1px solid rgba(24,24,23,0.08)', padding:20, marginTop:16 }} aria-label="Wheel of Life snapshots">
        <h2 style={{ fontFamily: "'Noto Serif Display', Georgia, serif", fontSize: '20px', color: '#181817', margin: '0 0 8px' }}>Snapshots</h2>
        {snapshots.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
            No snapshots yet. Rate the areas above and choose Save assessment to keep your first snapshot.
          </p>
        ) : (
          <>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              {snapshots.length} saved snapshot{snapshots.length === 1 ? '' : 's'}. Saving an assessment adds a new one; earlier snapshots are never overwritten.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: snapshots.length >= 2 ? 18 : 0 }}>
              {snapshots.map(snap => (
                <div key={snap.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', padding: '6px 0', borderTop: '1px solid rgba(24,24,23,0.06)' }}>
                  <span>{snap.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <strong>{snap.average == null ? 'Not rated' : `Average ${snap.average}/10`}</strong>
                </div>
              ))}
            </div>
            {snapshots.length >= 2 && (() => {
              const from = snapshots.find(snap => snap.id === compareFromId) || snapshots[snapshots.length - 1];
              const to = snapshots.find(snap => snap.id === compareToId) || snapshots[0];
              const label = (snap) => snap.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
              const selectStyle = { padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(24,24,23,0.15)', fontSize: '14px', background: '#fff' };
              return (
                <div>
                  <h3 style={{ fontSize: '15px', color: '#181817', margin: '0 0 10px' }}>Compare snapshots</h3>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
                    <label style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>From{' '}
                      <select aria-label="Compare from snapshot" value={from.id} onChange={e => setCompareFromId(e.target.value)} style={selectStyle}>
                        {snapshots.map(snap => <option key={snap.id} value={snap.id}>{label(snap)}</option>)}
                      </select>
                    </label>
                    <label style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>To{' '}
                      <select aria-label="Compare to snapshot" value={to.id} onChange={e => setCompareToId(e.target.value)} style={selectStyle}>
                        {snapshots.map(snap => <option key={snap.id} value={snap.id}>{label(snap)}</option>)}
                      </select>
                    </label>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
                    {DIMENSIONS.map(dim => {
                      const a = from.ratings[dim.key];
                      const b = to.ratings[dim.key];
                      const delta = a != null && b != null ? b - a : null;
                      return (
                        <div key={dim.key} style={{ fontSize: '13px', padding: '8px 10px', background: 'rgba(24,24,23,0.02)', borderRadius: 8 }}>
                          <div style={{ fontWeight: 600, color: '#181817' }}>{dim.label}</div>
                          <div style={{ color: 'var(--text-secondary)' }}>
                            {a ?? 'Not rated'} to {b ?? 'Not rated'}
                            {delta != null && delta !== 0 && (
                              <strong style={{ color: delta > 0 ? '#173D32' : '#70172C' }}> ({delta > 0 ? '+' : ''}{delta})</strong>
                            )}
                            {delta === 0 && <span> (no change)</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </section>

      {/* Post-Assessment Resource Prompt */}
      {lowestDim && hasSavedAssessment && !dirty && (
        <PostAssessmentPrompt
          dimension={lowestDim}
          score={data.ratings[lowestDim.key]}
          setActivePage={setActivePage}
        />
      )}
    </div>
  );
}

// ── Post-Assessment Resource Prompt ──────────────────────────────────────────

function PostAssessmentPrompt({ dimension, score, setActivePage }) {
  const meta = DIMENSION_META[dimension.key];
  const resources = getTopResourcesForDimension(dimension.key, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.5 }}
      className="card col-span-2"
      style={{
        background: '#F7F1E5',
        border: `1px solid rgba(24,24,23,0.08)`,
        borderLeft: `4px solid ${meta?.color || '#5c8fa8'}`,
        padding: '24px',
        marginTop: '16px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
            Where to start
          </div>
          <h2 style={{ margin: 0, fontFamily: "'Noto Serif Display', Georgia, serif", fontSize: '20px', fontWeight: 700, color: '#181817', lineHeight: 1.3 }}>
            Your {dimension.label} could use some attention.
          </h2>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
            You rated it {score}/10. Here are some hand-picked resources to help you grow in this area.
          </p>
        </div>
        <div style={{ fontSize: '36px', flexShrink: 0 }}>{meta?.icon}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {resources.map(resource => (
          <MiniResourceCard key={resource.id} resource={resource} />
        ))}
      </div>

      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(24,24,23,0.06)' }}>
        <button
          onClick={() => setActivePage && setActivePage('library')}
          style={{
            background: 'none', border: '1px solid rgba(24,24,23,0.15)', borderRadius: '8px',
            padding: '8px 16px', fontSize: '13px', fontWeight: 600, color: '#181817',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8,
            transition: 'all 0.15s ease'
          }}
          onMouseOver={e => e.currentTarget.style.background = 'rgba(24,24,23,0.04)'}
          onMouseOut={e => e.currentTarget.style.background = 'none'}
        >
          📚 Browse the full Library
        </button>
      </div>
    </motion.div>
  );
}

function MiniResourceCard({ resource }) {
  const [playing, setPlaying] = useState(false);

  if (resource.type === 'book') {
    return (
      <a
        href={resource.amazonLink || resource.goodreadsLink || '#'}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px',
          background: 'rgba(24,24,23,0.02)', border: '1px solid rgba(24,24,23,0.08)',
          borderRadius: '10px', textDecoration: 'none', color: 'inherit',
          transition: 'background 0.15s ease'
        }}
        onMouseOver={e => e.currentTarget.style.background = 'rgba(24,24,23,0.05)'}
        onMouseOut={e => e.currentTarget.style.background = 'rgba(24,24,23,0.02)'}
      >
        <img
          src={coverUrlWithFallback(resource.coverImageUrl)}
          alt={resource.title}
          style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }}
          onError={e => { e.target.style.display = 'none'; }} onLoad={e => { if (isBlankCover(e.target)) e.target.style.display = 'none'; }}
        />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>📚 Book</div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#181817', lineHeight: 1.3, marginTop: 2 }}>{resource.title}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>{resource.author}</div>
        </div>
      </a>
    );
  }

  if (resource.type === 'video' || resource.type === 'podcast') {
    const thumb = `https://img.youtube.com/vi/${resource.youtubeId}/mqdefault.jpg`;
    return (
      <div
        style={{
          background: 'rgba(24,24,23,0.02)', border: '1px solid rgba(24,24,23,0.08)',
          borderRadius: '10px', overflow: 'hidden'
        }}
      >
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${resource.youtubeId}?autoplay=1`}
            style={{ width: '100%', height: '140px', border: 0 }}
            allow="autoplay; encrypted-media"
            allowFullScreen
            title={resource.title}
          />
        ) : (
          <div
            style={{ position: 'relative', cursor: 'pointer', height: '120px', overflow: 'hidden' }}
            onClick={() => setPlaying(true)}
          >
            <img src={thumb} alt={resource.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{
              position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(0,0,0,0.35)'
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.9)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#181817"><path d="M8 5v14l11-7z"/></svg>
              </div>
            </div>
          </div>
        )}
        <div style={{ padding: '10px 12px 12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
            {resource.type === 'podcast' ? '🎙 Podcast' : '▶ Video'}
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#181817', lineHeight: 1.3, marginTop: 2 }}>{resource.title}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>{resource.author}</div>
        </div>
      </div>
    );
  }

  if (resource.type === 'article') {
    return (
      <a
        href={resource.link}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'block', padding: '12px',
          background: 'rgba(24,24,23,0.02)', border: '1px solid rgba(24,24,23,0.08)',
          borderRadius: '10px', textDecoration: 'none', color: 'inherit',
          transition: 'background 0.15s ease'
        }}
        onMouseOver={e => e.currentTarget.style.background = 'rgba(24,24,23,0.05)'}
        onMouseOut={e => e.currentTarget.style.background = 'rgba(24,24,23,0.02)'}
      >
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>📄 Article</div>
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#181817', lineHeight: 1.3, marginTop: 2 }}>{resource.title}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>{resource.author}</div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 4 }}>Read →</div>
      </a>
    );
  }

  return null;
}
