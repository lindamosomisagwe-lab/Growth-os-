import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase-config';
import { Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      // App.jsx will automatically redirect based on user state
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

const handleReset = async () => { if (!email) { setError('Enter your email first, then choose forgotten password.'); return; } try { await sendPasswordResetEmail(auth, email); setError('If an account uses that email, a password reset link is on its way.'); } catch { setError('We could not send a reset link. Please check the email and try again.'); } };
  const handleEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // App.jsx will automatically redirect based on user state
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eid-auth" style={{
      background: 'var(--bg-app)',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      position: 'relative',
      overflowX: 'hidden'
    }}>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: '400px', position: 'relative', zIndex: 1 }}
      >
        {/* Logo and Wordmark */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            fontFamily: "'Noto Serif Display', Georgia, serif",
            fontSize: '32px',
            fontWeight: '600',
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em',
            marginBottom: '4px'
          }}>
            Ever in Draft
          </div>
          <div style={{
            fontSize: '14px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
          }}>
            Welcome back. Pick up where you left off.
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderTop: '3px solid #173D32', // Sage accent border
          borderRadius: '12px',
          padding: '32px',
          boxShadow: '0 4px 20px rgba(24,24,23,0.04)'
        }}>

          {/* Google button */}
          <button
            onClick={handleGoogle}
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              background: '#F7F1E5',
              border: '1px solid rgba(24,24,23,0.15)',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              marginBottom: '20px',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(24,24,23,0.02)'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = '#F7F1E5'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          {/* Divider */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '20px'
          }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}/>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>or</span>
            <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}/>
          </div>

          {/* Email form */}
          <form onSubmit={handleEmail}>
            <div style={{ marginBottom: '12px' }}>
              <label style={{
                display: 'block', fontSize: '11px', fontWeight: '600',
                color: 'var(--text-secondary)', letterSpacing: '0.05em',
                textTransform: 'uppercase', marginBottom: '6px'
              }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={{
                  width: '100%', padding: '11px 14px',
                  background: 'rgba(24,24,23,0.02)',
                  border: '1px solid rgba(24,24,23,0.12)',
                  borderRadius: '8px',
                  fontSize: '14px', color: 'var(--text-primary)',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease'
                }}
                onFocus={e => e.target.style.borderColor = '#173D32'}
                onBlur={e => e.target.style.borderColor = 'rgba(24,24,23,0.12)'}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block', fontSize: '11px', fontWeight: '600',
                color: 'var(--text-secondary)', letterSpacing: '0.05em',
                textTransform: 'uppercase', marginBottom: '6px'
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                  style={{
                    width: '100%', padding: '11px 40px 11px 14px',
                    background: 'rgba(24,24,23,0.02)',
                    border: '1px solid rgba(24,24,23,0.12)',
                    borderRadius: '8px',
                    fontSize: '14px', color: 'var(--text-primary)',
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s ease'
                  }}
                  onFocus={e => e.target.style.borderColor = '#173D32'}
                  onBlur={e => e.target.style.borderColor = 'rgba(24,24,23,0.12)'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0,
                    outline: 'none'
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                fontSize: '13px', color: 'var(--rose)',
                marginBottom: '16px', padding: '10px 14px',
                background: 'rgba(112,23,44,0.06)',
                borderRadius: '6px', border: '1px solid rgba(112,23,44,0.15)'
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px',
                background: '#173D32',
                border: 'none', borderRadius: '8px',
                fontSize: '14px', fontWeight: '600',
                color: '#F7F1E5', cursor: 'pointer',
                transition: 'all 0.15s ease',
                opacity: loading ? 0.7 : 1
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#70172C'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = '#173D32'}
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          <button type="button" onClick={handleReset}>Forgotten password?</button></form>

          {/* Signup link */}
          <div style={{
            textAlign: 'center', marginTop: '20px',
            fontSize: '13px', color: 'var(--text-secondary)'
          }}>
            Don't have an account?{' '}
            <Link to="/signup" style={{
              color: '#173D32', textDecoration: 'none', fontWeight: '600'
            }}>
              Start free
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
