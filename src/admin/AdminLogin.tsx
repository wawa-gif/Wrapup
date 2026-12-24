import React, { useState } from 'react';
import { adminSignIn } from '../services/recipientApi';

interface AdminLoginProps {
  mode: 'supabase' | 'local';
  onAuthenticated: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ mode, onAuthenticated }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await adminSignIn({ email: mode === 'supabase' ? email : undefined, password });
    setLoading(false);
    if (res.ok) {
      onAuthenticated();
    } else {
      setError(res.error ?? 'Sign-in failed.');
    }
  };

  return (
    <div className="admin-login-wrap">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <h1 style={{ fontFamily: 'var(--font-hand)', fontSize: '2.6rem', color: '#e8ba7c', margin: '0 0 6px' }}>
          Santa&apos;s Workshop
        </h1>
        <p style={{ margin: '0 0 22px', color: '#a8b9d2', fontSize: '0.92rem' }}>
          Owner-only dashboard for preparing personalized WrapUp gifts and letters.
        </p>

        {mode === 'supabase' && (
          <div className="admin-field">
            <label htmlFor="admin-email">Owner Email</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
        )}

        <div className="admin-field">
          <label htmlFor="admin-password">{mode === 'supabase' ? 'Password' : 'Workshop Passcode'}</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        {mode === 'local' && (
          <p className="admin-inline-note" style={{ marginBottom: 14 }}>
            Local dev mode active. Set <code>WRAPUP_LOCAL_ADMIN_PASSWORD</code> in <code>.env.local</code> or check{' '}
            <code>README.md</code> for the default dev passcode.
          </p>
        )}

        {error && (
          <p style={{ color: '#f29c94', fontSize: '0.88rem', margin: '6px 0 14px' }} role="alert">
            {error}
          </p>
        )}

        <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginTop: 18 }}>
          <a href="/" className="admin-btn" style={{ textDecoration: 'none' }}>
            ← Back to cabin
          </a>
          <button type="submit" className="admin-btn gold" disabled={loading}>
            {loading ? 'Unlocking...' : 'Enter Workshop'}
          </button>
        </div>
      </form>
    </div>
  );
};
