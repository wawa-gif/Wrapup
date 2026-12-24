import React, { useState } from 'react';
import { sendEmailSignIn, signInWithGoogle, verifyEmailOtp } from '../services/authService';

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
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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

        {!awaitingOtp ? (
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

            {mode === 'local' && (
              <p style={{ fontSize: '0.9rem', fontStyle: 'italic', color: 'var(--snow-shadow)', margin: '4px 0 12px' }}>
                Local dev mode: signs in immediately with this email for testing cross-device profiles, sending, and claiming.
              </p>
            )}

            {error && <p className="parchment-error">{error}</p>}

            <div className="parchment-actions">
              <button type="button" className="ink-action-btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="ink-action-btn primary" disabled={busy || !email.trim()}>
                {busy ? 'Sending...' : mode === 'supabase' ? 'Send magic link' : 'Continue'}
              </button>
            </div>

            {mode === 'supabase' && (
              <div style={{ marginTop: 18, textAlign: 'center', borderTop: '1px solid rgba(232,186,124,0.2)', paddingTop: 14 }}>
                <button
                  type="button"
                  className="ink-action-btn"
                  onClick={() => void signInWithGoogle()}
                >
                  Continue with Google →
                </button>
              </div>
            )}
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
