import React, { useState } from 'react';
import { leaveChristmasMessage } from '../services/recipientApi';
import type { PublicRecipientPayload } from '../types/recipient';

interface EndingOverlayProps {
  recipient: PublicRecipientPayload;
  onRevisitGift: () => void;
  onReadLetter: () => void;
  onReplayCutscene?: () => void;
  onReturnToMenu: () => void;
}

export const EndingOverlay: React.FC<EndingOverlayProps> = ({
  recipient,
  onRevisitGift,
  onReadLetter,
  onReplayCutscene,
  onReturnToMenu,
}) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() || sending) return;
    setSending(true);
    setErr(null);
    const ok = await leaveChristmasMessage({
      recipientId: recipient.isGenericFallback ? null : recipient.id,
      senderName: recipient.displayName,
      message: note.trim(),
      accessToken: recipient.accessToken,
    });
    setSending(false);
    if (ok) {
      setSent(true);
      setNote('');
    } else {
      setErr('The snowstorm interrupted the courier. Please try again in a moment.');
    }
  };

  return (
    <div className="ending-overlay" role="region" aria-label="New Year's Farewell">
      <h1 className="ending-headline">Happy New Year, {recipient.displayName}.</h1>
      <p className="ending-sub">Wrapped with love for 2027.</p>
      <div className="ending-brand">WrapUp</div>

      <nav className="ending-actions" aria-label="Afterword actions">
        <button type="button" className="ending-action-link" onClick={onRevisitGift}>
          Revisit your gift
        </button>
        <button type="button" className="ending-action-link" onClick={onReadLetter}>
          Read your letter
        </button>
        <button type="button" className="ending-action-link" onClick={() => setComposerOpen((v) => !v)}>
          Leave a note
        </button>
        {onReplayCutscene && (
          <button type="button" className="ending-action-link" onClick={onReplayCutscene}>
            Replay cutscene
          </button>
        )}
        <button type="button" className="ending-action-link" onClick={onReturnToMenu}>
          Main menu
        </button>
      </nav>

      {composerOpen && (
        <div className="parchment-surface ending-note-composer">
          {sent ? (
            <>
              <p style={{ fontFamily: 'var(--font-hand)', fontSize: '1.85rem', margin: '4px 0 8px' }}>
                Your note has been tucked beside the midnight hearth. ✦
              </p>
              <button type="button" className="ink-action-btn" onClick={() => setComposerOpen(false)}>
                Close
              </button>
            </>
          ) : (
            <form onSubmit={handleSend}>
              <label
                htmlFor="wrapup-note-box"
                style={{ display: 'block', fontFamily: 'var(--font-hand)', fontSize: '1.7rem', marginBottom: 8 }}
              >
                Send a New Year&apos;s wish back
              </label>
              <textarea
                id="wrapup-note-box"
                className="ending-note-textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write a note..."
                maxLength={1000}
              />
              {err && <p className="parchment-error">{err}</p>}
              <div className="parchment-actions">
                <button type="button" className="ink-action-btn" onClick={() => setComposerOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="ink-action-btn primary" disabled={sending || !note.trim()}>
                  {sending ? 'Sending...' : 'Leave note'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
