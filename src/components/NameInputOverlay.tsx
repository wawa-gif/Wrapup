import React, { useEffect, useRef, useState } from 'react';

interface NameInputOverlayProps {
  mode: 'name' | 'pin';
  pendingDisplayName?: string;
  initialValue?: string;
  submitting: boolean;
  errorMessage?: string | null;
  unknownAttempts: number;
  onSubmitName: (name: string) => void;
  onSubmitPin: (pin: string) => void;
  onContinueAsGuest: (name: string) => void;
  onCancelPin: () => void;
}

export const NameInputOverlay: React.FC<NameInputOverlayProps> = ({
  mode,
  pendingDisplayName,
  initialValue = '',
  submitting,
  errorMessage,
  unknownAttempts,
  onSubmitName,
  onSubmitPin,
  onContinueAsGuest,
  onCancelPin,
}) => {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue(mode === 'pin' ? '' : initialValue);
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [mode, initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();
    if (!cleaned || submitting) return;
    if (mode === 'pin') onSubmitPin(cleaned);
    else onSubmitName(cleaned);
  };

  return (
    <div className="name-input-anchor">
      <form className="parchment-surface name-parchment" onSubmit={handleSubmit} noValidate>
        {mode === 'name' ? (
          <>
            <label htmlFor="wrapup-name-input" className="name-parchment-label">
              Write your name upon the parchment
            </label>
            <input
              ref={inputRef}
              id="wrapup-name-input"
              type="text"
              className="parchment-ink-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Your name..."
              autoComplete="given-name"
              maxLength={64}
              aria-label="Your name"
              disabled={submitting}
            />
          </>
        ) : (
          <>
            <label htmlFor="wrapup-pin-input" className="name-parchment-label">
              A little wax-sealed passcode
            </label>
            <p className="name-parchment-sub">
              For {pendingDisplayName ?? 'your parcel'}&apos;s eyes only.
            </p>
            <input
              ref={inputRef}
              id="wrapup-pin-input"
              type="password"
              inputMode="numeric"
              className="parchment-ink-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="••••"
              maxLength={24}
              aria-label="Passcode"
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
            {submitting ? 'Checking the list...' : mode === 'pin' ? 'Break the seal' : 'Hand to Santa'}
          </button>

          {mode === 'pin' && (
            <button type="button" className="ink-action-btn" onClick={onCancelPin} disabled={submitting}>
              Try another name
            </button>
          )}

          {mode === 'name' && unknownAttempts >= 1 && (
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => onContinueAsGuest(value.trim() || 'Traveler')}
              disabled={submitting}
            >
              Warm up by the fire anyway
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
