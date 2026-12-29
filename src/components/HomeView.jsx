import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '../firebase-config';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { normalizeRatings, wheelAverage, ratedCount } from '../lib/wheel';
import { localDateKey } from '../lib/progress';

export default function HomeView({ user, setActivePage }) {
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [activeGoal, setActiveGoal] = useState(null);
  const [checkInDays, setCheckInDays] = useState(0);
  const [nextVaultLetter, setNextVaultLetter] = useState(null);
  const [balanceAverage, setBalanceAverage] = useState(null);
  const [balanceRated, setBalanceRated] = useState(0);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
const [logSnap, subSnap, userSnap] = await Promise.all([
          getDocs(query(collection(db, 'daily_logs'), where('userId', '==', user.uid))),
          getDocs(query(collection(db, 'subgoals'), where('userId', '==', user.uid))),
          getDoc(doc(db, 'users', user.uid)),
        ]);
        const logs = logSnap.docs.map(d => d.data());
        setCheckInDays(new Set(logs.map(l => l.dateKey || l.date || (l.createdAt?.toDate ? localDateKey(l.createdAt.toDate()) : '')).filter(Boolean)).size);
        const subgoals = subSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const profileName = userSnap.exists() ? userSnap.data().name : '';

        const hour = new Date().getHours();
        const timeOfDay = hour < 12 ? 'MORNING' : hour < 18 ? 'AFTERNOON' : 'EVENING';
        const rawName = profileName || user.displayName || ''; const name = rawName ? rawName.split(' ')[0].toUpperCase() : 'TRAVELER';
        setGreeting(`GOOD ${timeOfDay}, ${name}`);

        // Active personal goal, including the legacy onboarding status.
        const goalSnap = await getDocs(query(collection(db, 'goals'), where('userId', '==', user.uid)));
        const activeGoals = goalSnap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(g => ['active', 'in-progress'].includes(g.status || 'active'));
        const goal = activeGoals[0] || null;
        if (goal) { const steps = subgoals.filter(s => s.goalId === goal.id); goal.progressPercent = steps.length ? Math.round(steps.filter(s=>s.completed).length/steps.length*100) : 0; goal.nextAction = steps.find(s=>!s.completed)?.title || ''; }
        setActiveGoal(goal);

        // Same saved Wheel of Life snapshot Balance uses.
        const wheelSnap = await getDocs(query(collection(db, 'wheel_scores'), where('userId', '==', user.uid)));
        const wheelDocs = wheelSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const time = (d) => d.createdAt?.toDate ? d.createdAt.toDate().getTime() : (Date.parse(d.createdAt) || 0);
        wheelDocs.sort((a,b) => time(b)-time(a));
        if (wheelDocs[0]) {
          const ratings = normalizeRatings(wheelDocs[0].ratings || wheelDocs[0].scores || {});
          setBalanceAverage(wheelAverage(ratings));
          setBalanceRated(ratedCount(ratings));
        }

        // 4. Fetch next vault letter
        const vaultSnap = await getDocs(query(collection(db, 'vault_letters'), where('userId', '==', user.uid), where('status', '==', 'sealed')));
        if (!vaultSnap.empty) {
          const vaultDocs = vaultSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          vaultDocs.sort((a, b) => {
            const aTime = a.revealDate?.toDate ? a.revealDate.toDate().getTime() : 0;
            const bTime = b.revealDate?.toDate ? b.revealDate.toDate().getTime() : 0;
            return aTime - bTime;
          });
          setNextVaultLetter(vaultDocs[0]);
        }

      } catch (err) {
        console.error("Failed to fetch Home data:", err);
        // Fallbacks
        setGreeting(`GOOD AFTERNOON, TRAVELER`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="content-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
        <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading...</div>
      </div>
    );
  }

  // Vault Countdown Calculation
  let vaultDays = null;
  if (nextVaultLetter && nextVaultLetter.revealDate) {
    const targetDate = nextVaultLetter.revealDate.toDate ? nextVaultLetter.revealDate.toDate() : new Date(nextVaultLetter.revealDate);
    const diffTime = targetDate.getTime() - new Date().getTime();
    vaultDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  return (
    <div className="content-wrap" style={{ padding: '32px 24px 80px', maxWidth: '720px', margin: '0 auto' }}>
      
      {/* 1. GREETING */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          fontSize: '13px',
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px'
        }}
      >
        <span>{greeting}</span>
        <span aria-hidden="true" style={{ fontFamily: "'Noto Serif Display', Georgia, serif", fontStyle: "italic", textTransform: "none", letterSpacing: 0, color: "#70172C" }}>Always curious. Never finished.</span>
      </motion.div>

      {/* 2. TODAY'S FOCUS */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 30 }}
        className="card"
        style={{
          minHeight: '40vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '40px 32px',
          borderRadius: 'var(--radius-card, 12px)',
          borderLeft: '4px solid var(--amber)',
          background: '#F7F1E5',
          border: '1px solid rgba(24,24,23,0.08)',
          borderLeftWidth: '4px',
          borderLeftColor: 'var(--amber)',
          marginBottom: '20px',
          position: 'relative',
          overflow: 'hidden',
          opacity: 1
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#70172C', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: '16px' }}>
          Today's focus
        </div>

        {activeGoal ? (
          <>
            <h2 style={{ fontSize: '28px', fontWeight: 700, color: '#181817', fontFamily: "'Noto Serif Display', Georgia, serif", letterSpacing: '-0.02em', margin: '0 0 8px' }}>
              {activeGoal.title}
            </h2>
            <div style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '32px' }}>
              Focus area: <span style={{ color: '#181817', fontWeight: 600 }}>{activeGoal.lifeArea || 'Personal Growth'}</span>
            </div>

            <div style={{ background: 'rgba(24,24,23,0.05)', height: '6px', borderRadius: '3px', overflow: 'hidden', marginBottom: '8px' }}>
              <div style={{ background: 'var(--teal)', width: `${activeGoal.progressPercent || 0}%`, height: '100%' }} />
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '32px' }}>
              {activeGoal.progressPercent || 0}% Complete
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <motion.button 
                className="btn-primary"
                whileHover={{ filter: 'brightness(1.1)' }}
                whileTap={{ scale: 0.98 }}
                style={{ flex: 1 }}
                onClick={() => setActivePage('experiments')}
              >
                Open goal
              </motion.button>
              <div style={{ 
                display: 'flex', alignItems: 'center', justifyContent: 'center', 
                padding: '0 20px', background: 'rgba(24,24,23,0.04)', borderRadius: '12px',
                color: 'var(--text-secondary)', fontWeight: 700, fontSize: '14px'
              }}>
                {activeGoal.nextAction || 'Next action'}
              </div>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <div style={{ fontSize: '18px', color: '#181817', marginBottom: '16px', fontWeight: 600 }}>No focus set yet</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>Choose one small experiment, or start with a goal that matters to you.</p>
            <motion.button 
              className="btn-primary" 
              whileHover={{ filter: 'brightness(1.1)' }} 
              whileTap={{ scale: 0.98 }} 
              style={{ padding: '12px 24px' }}
              onClick={() => setActivePage('experiments')}
            >
              Go to goals
            </motion.button>
          </div>
        )}
        </div>
      </motion.div>

      {/* 3. FIELD NOTES CALLOUT */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        whileHover={{ y: -2, backgroundColor: 'rgba(24,24,23,0.04)' }}
        whileTap={{ scale: 0.99 }}
        role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setActivePage('checkin');}}} onClick={() => setActivePage('checkin')}
        style={{
          background: '#F7F1E5',
          borderRadius: 'var(--radius-card, 12px)',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '32px',
          cursor: 'pointer',
          border: '1px solid var(--border)',
          transition: 'border-color 0.2s, background-color 0.2s'
        }}
      >
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: '#F4BC39', flexShrink: 0 }} />
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#181817' }}>
          {checkInDays} {checkInDays === 1 ? 'check-in day' : 'check-in days'}
        </div>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Pick up where you left off. Gaps are part of the draft.
        </div>
      </motion.div>

      {/* 4. SECONDARY CARDS GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        
        {/* Life Balance */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.3 }} 
          className="card" 
          style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', cursor: 'pointer', opacity: 1, background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)' }}
          onClick={() => setActivePage('discover')}
        >
          <div style={{ width: 64, height: 64, borderRadius: '50%', border: '4px solid rgba(24,24,23,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 700, color: '#181817', marginBottom: '16px' }}>
            {balanceAverage ?? '—'}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600, marginBottom: '4px' }}>Balance</div>
          <div style={{ fontSize: '15px', color: '#181817', fontWeight: 500 }}>{balanceAverage == null ? 'Not assessed yet' : `Wheel of Life · ${balanceRated}/8 rated`}</div>
        </motion.div>

        {/* Vault Countdown */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ delay: 0.4 }} 
          className="card" 
          style={{ padding: '24px', borderLeft: '4px solid var(--rose)', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', opacity: 1, background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', borderLeftWidth: '4px', borderLeftColor: 'var(--rose)' }}
          onClick={() => setActivePage('archive')}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600, marginBottom: '16px' }}>From your archive</div>
          {vaultDays !== null && vaultDays > 0 ? (
            <>
              <div style={{ fontSize: '48px', fontWeight: 300, color: '#181817', lineHeight: 1 }}>{vaultDays}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>days until it unlocks</div>
              <div style={{ fontSize: '14px', color: '#4A4238', fontStyle: 'italic', marginTop: '16px' }}>"{nextVaultLetter.subject ? nextVaultLetter.subject.substring(0, 20) + '...' : 'A sealed memory...'}"</div>
            </>
          ) : vaultDays !== null && vaultDays <= 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <div aria-hidden="true" style={{ fontFamily: "'Noto Serif Display', Georgia, serif", fontStyle: "italic", fontSize: "34px", color: "#70172C", marginBottom: "12px" }}>§</div>
              <div style={{ fontSize: '16px', color: '#181817', fontWeight: 500 }}>Letter Ready</div>
              <div style={{ fontSize: '13px', color: 'var(--teal)', marginTop: '4px' }}>Tap to open</div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <div aria-hidden="true" style={{ fontFamily: "'Noto Serif Display', Georgia, serif", fontStyle: "italic", fontSize: "34px", color: "#173D32", marginBottom: "12px" }}>§</div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Your vault is empty</div>
            </div>
          )}
        </motion.div>

      </div>

    </div>
  );
}
