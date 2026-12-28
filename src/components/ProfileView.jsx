import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { pageCard } from '../lib/animations';
import { auth, db } from '../firebase-config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { localDateKey } from '../lib/progress';
import { updateProfile } from 'firebase/auth';

export default function ProfileView({ user }) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName || 'Traveler');
  const [selectedAvatar, setSelectedAvatar] = useState(user?.photoURL || '');
  const [stats, setStats] = useState({ goals: 0, daysLogged: 0 });
  const [statsLoaded, setStatsLoaded] = useState(false);
  React.useEffect(() => { if (!user) return; (async () => { try { const [goalsSnap, logsSnap] = await Promise.all([getDocs(query(collection(db,'goals'),where('userId','==',user.uid))), getDocs(query(collection(db,'daily_logs'),where('userId','==',user.uid)))]); const keys = [...new Set(logsSnap.docs.map(d=>{const data=d.data(); if(data.localDateKey) return data.localDateKey; const c=data.createdAt?.toDate?data.createdAt.toDate():new Date(data.createdAt); return Number.isNaN(c.getTime())?null:localDateKey(c);}).filter(Boolean))]; setStats({ goals: goalsSnap.docs.filter(d=>['completed','complete','done'].includes(d.data().status)).length, daysLogged: keys.length }); } catch(e){ console.error('Failed to load profile stats:',e); } finally { setStatsLoaded(true); } })(); }, [user]);

  const characters = [
    { id: 'wizard', emoji: '🦉', label: 'Owl' },
    { id: 'ninja',  emoji: '🦊', label: 'Fox' },
    { id: 'astro',  emoji: '🚀', label: 'Rocket' },
    { id: 'scholar',emoji: '📖', label: 'Reader' },
    { id: 'dragon', emoji: '🐉', label: 'Dragon' }
  ];

  const handleSelectAvatar = async (emoji) => {
    setSelectedAvatar(emoji);
    if (auth.currentUser) {
      try {
        await updateProfile(auth.currentUser, { photoURL: emoji });
      } catch (err) {
        console.error("Failed to update avatar:", err);
      }
    }
  };

  const handleSaveName = async () => {
    setIsEditingName(false);
    if (auth.currentUser) {
      try {
        await updateProfile(auth.currentUser, { displayName: displayName });
      } catch (err) {
        console.error("Failed to update name:", err);
      }
    }
  };

  const memberSince = user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString('en-US',{month:'long',year:'numeric'}) : 'date unavailable';

  const chapters = [
    { name: 'The Beginning', desc: 'Goals, check-ins and your archive are available from the start.' },
    { name: 'Finding Your Footing', desc: 'Notice what helps, what drains you, and what you want more of.' },
    { name: 'Building Momentum', desc: 'Small experiments, repeated kindly, become a direction.' },
    { name: 'The Architect', desc: 'Shape the next draft on your own terms.' }
  ];

  const initial = displayName.charAt(0).toUpperCase();
  const hasPhoto = user?.photoURL;
  const isUrl = (str) => str && (str.startsWith('http') || str.startsWith('/'));

  return (
    <div className="content-wrap" style={{ paddingBottom: '80px' }}>
      <div className="hud-bar">
        <div>
          <h1 className="page-heading" style={{ fontSize: '32px', fontWeight: 700, fontFamily: "'Noto Serif Display', Georgia, serif", color: '#181817', margin: 0 }}>You.</h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>Pick up where you left off.</div>
        </div>
      </div>

      <motion.div initial="hidden" animate="visible" className="dashboard-grid">
        
        {/* Identity Card */}
        <motion.div 
          custom={0} 
          variants={pageCard} 
          className="card" 
          style={{ 
            background: '#F7F1E5',
            border: '1px solid rgba(24,24,23,0.08)',
            borderLeft: '4px solid var(--amber)',
            padding: 32, 
            display: 'flex', 
            alignItems: 'center', 
            gap: '24px' 
          }}
        >
          <div style={{
            width: 80, height: 80, borderRadius: '50%', flexShrink: 0,
            background: '#E8DCCB',
            color: 'var(--amber)', fontWeight: 800, fontSize: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            overflow: 'hidden', border: '1px solid rgba(23,61,50,0.2)'
          }}>
            {hasPhoto && isUrl(user?.photoURL) ? (
              <img src={user.photoURL} alt="Avatar" style={{ width:'100%', height:'100%' }} />
            ) : (
              user?.photoURL || initial
            )}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
              {isEditingName ? (
                <input 
                  type="text" 
                  value={displayName} 
                  onChange={e => setDisplayName(e.target.value)}
                  onBlur={handleSaveName}
                  onKeyDown={e => e.key === 'Enter' && handleSaveName()}
                  autoFocus
                  style={{ background: 'rgba(24,24,23,0.02)', border: '1px solid rgba(24,24,23,0.15)', color: '#181817', fontSize: '24px', fontWeight: 700, borderRadius: '6px', padding: '2px 8px', outline: 'none' }}
                />
              ) : (
                <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0, cursor: 'pointer', color: '#181817', fontFamily: "'Noto Serif Display', Georgia, serif" }} onClick={() => setIsEditingName(true)} title="Click to edit">
                  {displayName}'s Journey <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>✏️</span>
                </h2>
              )}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              {user?.email || 'No email associated'}
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Member since {memberSince}</span>
              <span style={{ background: '#E8DCCB', color: '#173D32', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 600, border: '1px solid rgba(23,61,50,0.2)' }}>
                Always curious. Never finished.
              </span>
            </div>
          </div>
        </motion.div>

        {/* Stats Row */}
        <motion.div custom={1} variants={pageCard} className="col-span-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          
          <div className="card stat-chip" style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ fontSize: '24px' }}>●</div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#181817' }}>{stats.goals}</div>
              <div style={{ margin: 0, color: '#173D32', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Goals Completed</div>
            </div>
          </div>
          
          <div className="card stat-chip" style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ fontSize: '24px' }}>●</div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#181817' }}>{stats.daysLogged}</div>
              <div style={{ margin: 0, color: '#4969BA', fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Days Logged</div>
            </div>
          </div>

        </motion.div>

        {/* Character Avatar Picker */}
        <motion.div custom={1.5} variants={pageCard} className="card col-span-2" style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', padding: 24 }}>
          <div className="card-eyebrow" style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>Your mark</div>
          <h3 className="card-title" style={{ marginBottom: '16px', color: '#181817' }}>Choose an avatar</h3>
          
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {characters.map(char => (
              <motion.button
                key={char.id}
                onClick={() => handleSelectAvatar(char.emoji)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                  padding: '16px',
                  borderRadius: '16px',
                  background: selectedAvatar === char.emoji ? '#E8DCCB' : 'rgba(24,24,23,0.02)',
                  border: `2px solid ${selectedAvatar === char.emoji ? 'var(--amber)' : 'rgba(24,24,23,0.08)'}`,
                  cursor: 'pointer', outline: 'none', color: '#181817', minWidth: '90px'
                }}
              >
                <span style={{ fontSize: '32px' }}>{char.emoji}</span>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{char.label}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Chapters */}
        <motion.div custom={2} variants={pageCard} className="card col-span-2" style={{ background: '#F7F1E5', border: '1px solid rgba(24,24,23,0.08)', padding: 24 }}>
          <div className="card-eyebrow" style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>Chapters</div>
          <h3 style={{ fontSize: '20px', margin: '0 0 8px', color: '#181817', fontFamily: "'Noto Serif Display', Georgia, serif" }}>Your chapters, in your own order.</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.6 }}>Nothing here is locked and nothing is lost when life gets busy. Return when you are ready and pick up where you left off.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {chapters.map((ch, i) => (
              <div key={ch.name} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '14px 16px', borderRadius: '12px', background: i === 0 ? '#E8DCCB' : 'rgba(24,24,23,0.02)', border: '1px solid rgba(24,24,23,0.08)' }}>
                <span aria-hidden="true" style={{ width: 10, height: 10, marginTop: 5, borderRadius: '50%', background: ['#70172C','#F4BC39','#4969BA','#173D32'][i], flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: '#181817' }}>Chapter {i + 1}: {ch.name}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.55 }}>{ch.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

      </motion.div>
    </div>
  );
}
