import React, { useEffect, useRef, useState } from 'react';

interface NameInputOverlayProps {
  mode: 'name' | 'verify';
  pendingDisplayName?: string;
  isClaimed?: boolean;
  hasPin?: boolean;
  initialValue?: string;
  submitting: boolean;
  errorMessage?: string | null;
  unknownAttempts: number;
  onSubmitName: (name: string) => void;
  onSubmitInviteCode: (code: string) => void;
  onSubmitPin: (pin: string) => void;
  onOpenAuth: () => void;
  onContinueAsGuest: (name: string) => void;
  onBackToName: () => void;
}

export const NameInputOverlay: React.FC<NameInputOverlayProps> = ({
  mode,
  pendingDisplayName,
  isClaimed,
  hasPin,
  initialValue = '',
  submitting,
  errorMessage,
  unknownAttempts,
  onSubmitName,
  onSubmitInviteCode,
  onSubmitPin,
  onOpenAuth,
  onContinueAsGuest,
  onBackToName,
}) => {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue(mode === 'verify' ? '' : initialValue);
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [mode, initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();
    if (!cleaned || submitting) return;
    if (mode === 'verify') {
      if (hasPin && !isClaimed) onSubmitPin(cleaned);
      else onSubmitInviteCode(cleaned);
    } else {
      onSubmitName(cleaned);
    }
  };

  return (
    <div className="name-input-anchor">
      <form className="pixel-frame warm name-parchment" onSubmit={handleSubmit} noValidate>
        {mode === 'name' ? (
          <>
            <label htmlFor="wrapup-name-input" className="name-parchment-label">
              Write your name for Santa
            </label>
            <input
              ref={inputRef}
              id="wrapup-name-input"
              type="text"
              className="parchment-ink-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Your name or nickname..."
              autoComplete="given-name"
              maxLength={64}
              disabled={submitting}
            />
          </>
        ) : (
          <>
            <label htmlFor="wrapup-verify-input" className="name-parchment-label">
              Verify it&apos;s really you{pendingDisplayName ? `, ${pendingDisplayName}` : ''}
            </label>
            <p className="name-parchment-sub">
              Private gifts are never opened by name alone. Sign in with your account, or enter your private invitation code{hasPin && !isClaimed ? ' / PIN' : ''}.
            </p>
            <input
              ref={inputRef}
              id="wrapup-verify-input"
              type="text"
              className="parchment-ink-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={hasPin && !isClaimed ? 'Enter PIN or invite code...' : 'Paste private invite code...'}
              maxLength={96}
              disabled={submitting}
            />
          </>
        )}

        {errorMessage && (
          <p className="parchment-error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="parchment-actions">
          <button type="submit" className="ink-action-btn primary" disabled={submitting || !value.trim()}>
            {submitting ? 'Checking ledger...' : mode === 'verify' ? 'Verify' : 'Hand to Santa'}
          </button>

          {mode === 'verify' && (
            <>
              <button type="button" className="ink-action-btn" onClick={onOpenAuth}>
                Sign in
              </button>
              <button type="button" className="ink-action-btn" onClick={onBackToName}>
                Try another name
              </button>
            </>
          )}

          {mode === 'name' && unknownAttempts >= 1 && (
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => onContinueAsGuest(value.trim() || 'Traveler')}
            >
              Warm up by the fire anyway
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
