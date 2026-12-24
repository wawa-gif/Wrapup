import React, { useEffect, useState } from 'react';
import { GiftBoxSvg } from '../components/GiftRevealOverlay';
import type { SantaExpression } from '../types/narrative';
import type { GiftItem, RecipientRecord, WrappingPattern } from '../types/recipient';
import { GiftEditorCard } from './GiftEditorCard';

interface RecipientEditorProps {
  recipient: RecipientRecord;
  mode: 'supabase' | 'local';
  onSave: (draft: Partial<RecipientRecord> & { clearPin?: boolean }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

const EXPRESSIONS: SantaExpression[] = [
  'warm',
  'delighted',
  'fond',
  'checking_list',
  'searching',
  'thinking',
  'surprised',
];

export const RecipientEditor: React.FC<RecipientEditorProps> = ({
  recipient,
  mode,
  onSave,
  onDelete,
  onNotify,
}) => {
  const [draft, setDraft] = useState<RecipientRecord>(recipient);
  const [nicknamesText, setNicknamesText] = useState(recipient.nicknames.join(', '));
  const [paragraphsText, setParagraphsText] = useState(recipient.letter.paragraphs.join('\n\n'));
  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(recipient);
    setNicknamesText(recipient.nicknames.join(', '));
    setParagraphsText(recipient.letter.paragraphs.join('\n\n'));
    setNewPin('');
  }, [recipient]);

  const inviteUrl = `${window.location.origin}/?invite=${encodeURIComponent(draft.inviteToken)}`;
  const previewUrl = `${window.location.origin}/?preview=${encodeURIComponent(draft.id)}`;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...draft,
        nicknames: nicknamesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        letter: {
          ...draft.letter,
          paragraphs: paragraphsText
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean),
        },
        pin: newPin.trim() || undefined,
      });
      setNewPin('');
      onNotify('Saved to Santa’s Ledger.');
    } finally {
      setSaving(false);
    }
  };

  const addGift = () => {
    const newGift: GiftItem = {
      id: `gift-${Date.now()}`,
      type: 'letter',
      title: 'A Special Surprise',
      description: 'Wrapped with care.',
      body: '',
    };
    setDraft({ ...draft, gifts: [...draft.gifts, newGift] });
  };

  return (
    <div>
      <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-hand)', fontSize: '2.2rem', color: '#f0ebdf' }}>
            {draft.displayName || draft.fullName || 'New Recipient'}
          </h2>
          <p className="admin-inline-note">
            {draft.giftOpened
              ? `Opened ${draft.openedAt ? new Date(draft.openedAt).toLocaleString() : ''}`
              : 'Not opened yet'}
          </p>
        </div>

        <div className="admin-row-actions">
          {draft.id && mode === 'local' && (
            <a className="admin-btn" href={previewUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
              Preview experience ↗
            </a>
          )}
          {draft.id && (
            <button
              type="button"
              className="admin-btn"
              onClick={() => {
                navigator.clipboard?.writeText(inviteUrl).catch(() => undefined);
                onNotify('Private link copied!');
              }}
            >
              Copy private link
            </button>
          )}
          <button type="button" className="admin-btn gold" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      {/* Identity & Access */}
      <div className="admin-card">
        <h3>Identity &amp; Private Access</h3>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Full Name</label>
            <input
              value={draft.fullName}
              onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Preferred Display Name</label>
            <input
              value={draft.displayName}
              onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
            />
          </div>
        </div>
        <div className="admin-field">
          <label>Accepted Nicknames / Aliases (comma-separated)</label>
          <input
            value={nicknamesText}
            onChange={(e) => setNicknamesText(e.target.value)}
            placeholder="Clare, Little Star, ..."
          />
        </div>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Optional Access PIN ({draft.hasPin ? 'PIN set' : 'No PIN'})</label>
            <div className="admin-row-actions">
              <input
                style={{ flex: 1 }}
                type="text"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder={mode === 'local' ? 'Set new PIN...' : 'Manage hashed PIN via server'}
              />
              {draft.hasPin && (
                <button
                  type="button"
                  className="admin-btn danger"
                  onClick={() => void onSave({ id: draft.id, clearPin: true }).then(() => onNotify('PIN removed.'))}
                >
                  Clear PIN
                </button>
              )}
            </div>
          </div>
          <div className="admin-field">
            <label>Private Invite Token</label>
            <input
              value={draft.inviteToken}
              onChange={(e) => setDraft({ ...draft, inviteToken: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Gift Wrapping Customizer */}
      <div className="admin-card">
        <h3>Gift Wrapping Appearance</h3>
        <div className="admin-grid-2" style={{ alignItems: 'center' }}>
          <div>
            <div className="admin-grid-2">
              <div className="admin-field">
                <label>Wrapping Paper</label>
                <input
                  type="color"
                  value={draft.wrapping.paperColor}
                  onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, paperColor: e.target.value } })}
                />
              </div>
              <div className="admin-field">
                <label>Ribbon Color</label>
                <input
                  type="color"
                  value={draft.wrapping.ribbonColor}
                  onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, ribbonColor: e.target.value } })}
                />
              </div>
            </div>
            <div className="admin-field">
              <label>Pattern</label>
              <select
                value={draft.wrapping.pattern}
                onChange={(e) =>
                  setDraft({ ...draft, wrapping: { ...draft.wrapping, pattern: e.target.value as WrappingPattern } })
                }
              >
                <option value="stars">Hand-drawn Stars</option>
                <option value="snowflake">Delicate Snowflakes</option>
                <option value="stripes">Diagonal Stripes</option>
                <option value="twine">Rustic Twine</option>
                <option value="solid">Plain Velvet Paper</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', transform: 'scale(0.84)' }}>
            <GiftBoxSvg wrapping={draft.wrapping} />
          </div>
        </div>
      </div>

      {/* Personalized Santa Dialogue */}
      <div className="admin-card">
        <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Santa&apos;s Personalized Dialogue</h3>
          <button
            type="button"
            className="admin-btn"
            onClick={() =>
              setDraft({
                ...draft,
                santaDialogue: [...draft.santaDialogue, { text: '', expression: 'warm' }],
              })
            }
          >
            + Add line
          </button>
        </div>
        <p className="admin-inline-note" style={{ marginBottom: 12 }}>
          Use <code>[Name]</code> anywhere to insert the recipient&apos;s display name.
        </p>
        {draft.santaDialogue.map((line, i) => (
          <div key={i} className="admin-row-actions" style={{ marginBottom: 8 }}>
            <select
              style={{ background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '8px' }}
              value={line.expression ?? 'warm'}
              onChange={(e) => {
                const next = [...draft.santaDialogue];
                next[i] = { ...line, expression: e.target.value as SantaExpression };
                setDraft({ ...draft, santaDialogue: next });
              }}
            >
              {EXPRESSIONS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
            <input
              style={{ flex: 1, background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '8px 10px' }}
              value={line.text}
              placeholder="Santa says..."
              onChange={(e) => {
                const next = [...draft.santaDialogue];
                next[i] = { ...line, text: e.target.value };
                setDraft({ ...draft, santaDialogue: next });
              }}
            />
            <button
              type="button"
              className="admin-btn danger"
              onClick={() => setDraft({ ...draft, santaDialogue: draft.santaDialogue.filter((_, idx) => idx !== i) })}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Gifts */}
      <div className="admin-card">
        <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Assigned Gifts ({draft.gifts.length})</h3>
          <button type="button" className="admin-btn primary" onClick={addGift}>
            + Add gift parcel
          </button>
        </div>
        {draft.gifts.map((g, i) => (
          <GiftEditorCard
            key={g.id}
            gift={g}
            index={i}
            onNotify={onNotify}
            onChange={(updated) => {
              const next = [...draft.gifts];
              next[i] = updated;
              setDraft({ ...draft, gifts: next });
            }}
            onRemove={() => setDraft({ ...draft, gifts: draft.gifts.filter((_, idx) => idx !== i) })}
          />
        ))}
      </div>

      {/* Personal Christmas Letter */}
      <div className="admin-card">
        <h3>Personal Christmas Letter</h3>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Greeting</label>
            <input
              value={draft.letter.greeting}
              onChange={(e) => setDraft({ ...draft, letter: { ...draft.letter, greeting: e.target.value } })}
            />
          </div>
          <div className="admin-field">
            <label>Date Label</label>
            <input
              value={draft.letter.dateLabel ?? ''}
              onChange={(e) => setDraft({ ...draft, letter: { ...draft.letter, dateLabel: e.target.value } })}
              placeholder="Christmas Eve, 2026"
            />
          </div>
        </div>
        <div className="admin-field">
          <label>Letter Paragraphs (separate paragraphs with a blank line)</label>
          <textarea
            style={{ minHeight: 160 }}
            value={paragraphsText}
            onChange={(e) => setParagraphsText(e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label>Signature</label>
          <input
            value={draft.letter.signature}
            onChange={(e) => setDraft({ ...draft, letter: { ...draft.letter, signature: e.target.value } })}
            placeholder="Wrapped with love, ..."
          />
        </div>
      </div>

      <div className="admin-row-actions" style={{ justifyContent: 'space-between' }}>
        <button
          type="button"
          className="admin-btn danger"
          onClick={() => {
            if (draft.id && window.confirm(`Remove ${draft.displayName} from Santa's list?`)) {
              void onDelete(draft.id);
            }
          }}
        >
          Delete recipient
        </button>
        <div className="admin-row-actions">
          {draft.giftOpened && (
            <button
              type="button"
              className="admin-btn"
              onClick={() => void onSave({ id: draft.id, giftOpened: false }).then(() => onNotify('Reset opened status.'))}
            >
              Reset opened status
            </button>
          )}
          <button type="button" className="admin-btn gold" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
