import React, { useEffect, useState } from 'react';
import type { SantaExpression } from '../types/narrative';
import type { AdminProfileSummary, GiftAsset, PersonalizedDialogueLine, SocialGift } from '../types/recipient';
import { GiftEditorCard } from './GiftEditorCard';

interface RecipientEditorProps {
  profile: AdminProfileSummary;
  onSaveProfile: (payload: {
    id?: string;
    displayName: string;
    username?: string;
    aliases: string[];
    personalizedDialogue: PersonalizedDialogueLine[];
  }) => Promise<void>;
  onSaveGift: (payload: {
    id?: string;
    recipientId: string;
    title: string;
    description: string;
    message: string;
    giftType: SocialGift['giftType'];
    payload: SocialGift['payload'];
    assets?: GiftAsset[];
    wrapping: SocialGift['wrapping'];
    isAnonymous: boolean;
    deliveryDate?: string | null;
    pin?: string;
    clearPin?: boolean;
  }) => Promise<SocialGift>;
  onDeleteGift: (id: string) => Promise<void>;
  onGenerateClaim: (profileId: string) => Promise<void>;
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
  profile,
  onSaveProfile,
  onSaveGift,
  onDeleteGift,
  onGenerateClaim,
  onNotify,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username ?? '');
  const [aliasesText, setAliasesText] = useState(profile.aliases.join(', '));
  const [dialogue, setDialogue] = useState<PersonalizedDialogueLine[]>(profile.personalizedDialogue);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setUsername(profile.username ?? '');
    setAliasesText(profile.aliases.join(', '));
    setDialogue(profile.personalizedDialogue);
  }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveProfile({
        id: profile.id || undefined,
        displayName,
        username: username.trim() || undefined,
        aliases: aliasesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        personalizedDialogue: dialogue,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddGift = async () => {
    if (!profile.id) {
      onNotify('Save the profile first before adding a gift.');
      return;
    }
    await onSaveGift({
      recipientId: profile.id,
      title: `A New Year's Gift for ${profile.displayName}`,
      description: 'Wrapped with care.',
      message: '',
      giftType: 'letter',
      payload: { body: '' },
      wrapping: { paperColor: '#273D66', ribbonColor: '#E8BA7C', tagColor: '#F0EBDF', pattern: 'stars' },
      isAnonymous: false,
    });
  };

  return (
    <div>
      <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-hand)', fontSize: '2.3rem', color: '#f0ebdf' }}>
            {profile.displayName || 'New Profile'}
          </h2>
          <p className="admin-inline-note">
            {profile.authUserId ? 'Account claimed & synced' : 'Unclaimed profile'} · {profile.openedCount}/{profile.giftCount} gifts opened
          </p>
        </div>
        <div className="admin-row-actions">
          {profile.id && (
            <button type="button" className="admin-btn" onClick={() => void onGenerateClaim(profile.id)}>
              Generate claim link
            </button>
          )}
          <button type="button" className="admin-btn gold" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </div>

      {/* Identity & Aliases */}
      <div className="admin-card">
        <h3>Identity &amp; Aliases</h3>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Preferred Display Name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="admin-field">
            <label>Unique @username (for safe sender lookup)</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. chelsea" />
          </div>
        </div>
        <div className="admin-field">
          <label>Accepted Names &amp; Aliases (comma-separated, case-insensitive)</label>
          <input
            value={aliasesText}
            onChange={(e) => setAliasesText(e.target.value)}
            placeholder="Chelsea, Che, Chloe, Chels"
          />
        </div>
        {profile.claimLinkToken && (
          <p className="admin-inline-note">
            Active claim link:{' '}
            <code>{`${window.location.origin}/?invite=${profile.claimLinkToken}`}</code>
          </p>
        )}
      </div>

      {/* Personalized Santa Dialogue */}
      <div className="admin-card">
        <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Custom Santa Dialogue</h3>
          <button
            type="button"
            className="admin-btn"
            onClick={() => setDialogue([...dialogue, { text: '', expression: 'warm' }])}
          >
            + Add line
          </button>
        </div>
        <p className="admin-inline-note" style={{ marginBottom: 12 }}>
          Use <code>[Name]</code> anywhere to insert the recipient&apos;s display name.
        </p>
        {dialogue.map((line, i) => (
          <div key={i} className="admin-row-actions" style={{ marginBottom: 8 }}>
            <select
              style={{ background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '8px' }}
              value={line.expression ?? 'warm'}
              onChange={(e) => {
                const next = [...dialogue];
                next[i] = { ...line, expression: e.target.value as SantaExpression };
                setDialogue(next);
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
                const next = [...dialogue];
                next[i] = { ...line, text: e.target.value };
                setDialogue(next);
              }}
            />
            <button
              type="button"
              className="admin-btn danger"
              onClick={() => setDialogue(dialogue.filter((_, idx) => idx !== i))}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Assigned Gifts */}
      <div className="admin-card">
        <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Assigned Gifts ({profile.gifts.length})</h3>
          <button type="button" className="admin-btn primary" onClick={() => void handleAddGift()}>
            + Add gift parcel
          </button>
        </div>

        {profile.gifts.length === 0 ? (
          <p className="admin-inline-note">
            No gifts prepared for {profile.displayName || 'this recipient'} yet. Click &ldquo;+ Add gift parcel&rdquo; to craft one.
          </p>
        ) : (
          profile.gifts.map((g, i) => (
            <GiftEditorCard
              key={g.id}
              gift={g}
              index={i}
              onNotify={onNotify}
              onSave={(updated) => onSaveGift(updated)}
              onDelete={() => onDeleteGift(g.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};
