import React, { useState } from 'react';
import {
  sendEmailSignIn,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
  verifyEmailOtp,
} from '../services/authService';

interface AuthModalProps {
  mode: 'supabase' | 'local';
  heading?: string;
  subtitle?: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  heading = 'Sign in to WrapUp',
  subtitle = 'Keep your gifts, letters, and preferences synced across your phone and laptop.',
  onSuccess,
  onClose,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res =
      authTab === 'signup'
        ? await signUpWithPassword(email.trim(), password, displayName.trim() || undefined)
        : await signInWithPassword(email.trim(), password);
    setBusy(false);
    if (!res.ok) {
      setError(
        res.error ??
          (authTab === 'signup' ? 'Could not create account.' : 'Could not sign in.'),
      );
      return;
    }
    onSuccess();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await sendEmailSignIn(email.trim(), displayName.trim() || undefined);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not send sign-in link.');
      return;
    }
    if (res.signedInDirectly) {
      onSuccess();
    } else if (res.otpSent) {
      setAwaitingOtp(true);
      setNotice('A magic link and one-time code have been sent to your inbox.');
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await verifyEmailOtp(email.trim(), otpCode);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Invalid verification code.');
      return;
    }
    onSuccess();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={heading} onClick={onClose}>
      <div className="pixel-frame warm storybook-modal" onClick={(e) => e.stopPropagation()}>
        <h2>{heading}</h2>
        <p className="room-subtitle" style={{ textAlign: 'center' }}>
          {subtitle}
        </p>

        {mode === 'supabase' && !awaitingOtp ? (
          <>
            <div className="room-tabs" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className={`room-tab-btn ${authTab === 'signin' ? 'active' : ''}`}
                onClick={() => {
                  setAuthTab('signin');
                  setError(null);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                className={`room-tab-btn ${authTab === 'signup' ? 'active' : ''}`}
                onClick={() => {
                  setAuthTab('signup');
                  setError(null);
                }}
              >
                Create account
              </button>
            </div>

            {authTab === 'magic' ? (
              <form onSubmit={handleEmailSubmit}>
                <div className="room-field">
                  <label htmlFor="auth-email">Email Address</label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                  />
                </div>
                <p style={{ fontSize: '0.86rem', fontStyle: 'italic', color: 'var(--snow-shadow)', margin: '0 0 10px' }}>
                  Note: magic links are rate-limited to a few emails per hour. Password sign-in works instantly.
                </p>
                {error && <p className="parchment-error">{error}</p>}
                <div className="parchment-actions">
                  <button
                    type="button"
                    className="ink-action-btn"
                    onClick={() => {
                      setAuthTab('signin');
                      setError(null);
                    }}
                  >
                    ← Use password
                  </button>
                  <button type="submit" className="ink-action-btn primary" disabled={busy || !email.trim()}>
                    {busy ? 'Sending...' : 'Send magic link'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordSubmit}>
                <div className="room-field">
                  <label htmlFor="auth-email">Email Address</label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                  />
                </div>
                <div className="room-field">
                  <label htmlFor="auth-password">Password</label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authTab === 'signup' ? 'At least 6 characters' : 'Your password'}
                    minLength={authTab === 'signup' ? 6 : undefined}
                    required
                    autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                  />
                </div>
                {authTab === 'signup' && (
                  <div className="room-field">
                    <label htmlFor="auth-name">Display Name (optional)</label>
                    <input
                      id="auth-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="How Santa should greet you"
                    />
                  </div>
                )}

                {error && <p className="parchment-error">{error}</p>}

                <div className="parchment-actions">
                  <button type="button" className="ink-action-btn" onClick={onClose}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="ink-action-btn primary"
                    disabled={busy || !email.trim() || !password}
                  >
                    {busy
                      ? authTab === 'signup'
                        ? 'Creating...'
                        : 'Signing in...'
                      : authTab === 'signup'
                        ? 'Create account'
                        : 'Sign in'}
                  </button>
                </div>

                <div
                  style={{
                    marginTop: 18,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: '6px 14px',
                    borderTop: '1px solid rgba(232,186,124,0.2)',
                    paddingTop: 14,
                  }}
                >
                  <button
                    type="button"
                    className="ink-action-btn"
                    style={{ fontSize: '0.88rem' }}
                    onClick={() => {
                      setAuthTab('magic');
                      setError(null);
                    }}
                  >
                    Use email magic link instead
                  </button>
                  <button
                    type="button"
                    className="ink-action-btn"
                    style={{ fontSize: '0.88rem' }}
                    onClick={() => void signInWithGoogle()}
                  >
                    Continue with Google →
                  </button>
                </div>
              </form>
            )}
          </>
        ) : !awaitingOtp ? (
          <form onSubmit={handleEmailSubmit}>
            <div className="room-field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>
            <div className="room-field">
              <label htmlFor="auth-name">Display Name (optional)</label>
              <input
                id="auth-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How Santa should greet you"
              />
            </div>

            <p style={{ fontSize: '0.9rem', fontStyle: 'italic', color: 'var(--snow-shadow)', margin: '4px 0 12px' }}>
              Local dev mode: signs in immediately with this email for testing cross-device profiles, sending, and claiming.
            </p>

            {error && <p className="parchment-error">{error}</p>}

            <div className="parchment-actions">
              <button type="button" className="ink-action-btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="ink-action-btn primary" disabled={busy || !email.trim()}>
                {busy ? 'Sending...' : 'Continue'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit}>
            {notice && <p style={{ color: 'var(--warm-cabin-light)', textAlign: 'center', fontStyle: 'italic' }}>{notice}</p>}
            <div className="room-field">
              <label htmlFor="auth-otp">6-digit verification code</label>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
              />
            </div>
            {error && <p className="parchment-error">{error}</p>}
            <div className="parchment-actions">
              <button type="button" className="ink-action-btn" onClick={() => setAwaitingOtp(false)}>
                Back
              </button>
              <button type="submit" className="ink-action-btn primary" disabled={busy || !otpCode.trim()}>
                {busy ? 'Verifying...' : 'Verify code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
