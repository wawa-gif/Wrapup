import React, { useState } from 'react';
import { createSocialGift, lookupRecipientSafe } from '../services/recipientApi';
import { ALL_BLIND_BOX_SERIES, getBlindBoxSeries } from '../systems/blindBoxCatalog';
import type { BlindBoxSeriesId, GiftType, SendGiftDraft, WrappingPattern } from '../types/recipient';
import { GiftAssetUploader } from './GiftAssetUploader';
import { GiftBoxSvg } from './GiftRevealOverlay';

interface SendGiftFlowProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onComplete: (inviteUrl: string, recipientName: string) => void;
  onCancel: () => void;
}

const GIFT_TYPES: Array<{ value: GiftType; label: string }> = [
  { value: 'letter', label: 'Personalized Christmas Letter' },
  { value: 'photo', label: 'Photograph' },
  { value: 'photo_album', label: 'Photo Album' },
  { value: 'video', label: 'Video Greeting' },
  { value: 'audio', label: 'Voice Recording' },
  { value: 'playlist', label: 'Music Playlist' },
  { value: 'digital_code', label: 'Digital Gift Code' },
  { value: 'external_link', label: 'External Link' },
  { value: 'physical_gift', label: 'Physical Gift Announcement' },
  { value: 'mystery', label: 'Mystery Message' },
  { value: 'file', label: 'Uploaded File / Any Keepsake' },
  { value: 'blind_box', label: '3D Blind Box Collectible (9 Series)' },
];

export const SendGiftFlow: React.FC<SendGiftFlowProps> = ({
  isAuthenticated,
  onRequireAuth,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState(0); // 0: recipient, 1: content, 2: wrap & message, 3: preview
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<string | null>(null);
  const [aliasesText, setAliasesText] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [trackArtist, setTrackArtist] = useState('');
  const [trackUrl, setTrackUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [draft, setDraft] = useState<SendGiftDraft>({
    recipientMode: 'new',
    recipientDisplayName: '',
    recipientAliases: [],
    giftType: 'letter',
    title: '',
    description: '',
    message: '',
    payload: {},
    assets: [],
    wrapping: { paperColor: '#7F312C', ribbonColor: '#E8BA7C', tagColor: '#F0EBDF', pattern: 'stars' },
    isAnonymous: false,
    deliveryDate: '',
    pin: '',
  });

  if (!isAuthenticated) {
    return (
      <div className="workshop-room-overlay" role="dialog" aria-label="Sign in to send a gift">
        <div className="pixel-frame warm workshop-room-panel" style={{ maxWidth: 480, textAlign: 'center' }}>
          <h2>Before we wrap this parcel...</h2>
          <p className="room-subtitle">
            Sign in with your email so Santa knows who left this gift — and so you can track when it&apos;s opened.
          </p>
          <div className="parchment-actions">
            <button type="button" className="ink-action-btn" onClick={onCancel}>
              Back
            </button>
            <button type="button" className="ink-action-btn primary" onClick={onRequireAuth}>
              Sign in &amp; continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleLookup = async () => {
    setError(null);
    setLookupResult(null);
    if (!lookupInput.trim()) return;
    const isCode = lookupInput.trim().length > 18 && !lookupInput.includes('@');
    const res = await lookupRecipientSafe(
      isCode ? { inviteCode: lookupInput.trim() } : { username: lookupInput.trim() },
    );
    if (res.found && res.recipient) {
      setDraft((d) => ({
        ...d,
        recipientMode: 'existing',
        recipientProfileId: res.recipient!.id,
        recipientDisplayName: res.recipient!.displayName,
      }));
      setLookupResult(`Found ${res.recipient.displayName}${res.recipient.username ? ` (@${res.recipient.username})` : ''}.`);
    } else {
      setLookupResult('No matching @username or invite code found — you can create a new private invitation below.');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const finalDraft: SendGiftDraft = {
        ...draft,
        recipientAliases: aliasesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const { inviteToken } = await createSocialGift(finalDraft);
      const url = `${window.location.origin}/?invite=${encodeURIComponent(inviteToken)}`;
      setCreatedUrl(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not leave gift with Santa.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdUrl) {
    return (
      <div className="workshop-room-overlay" role="dialog" aria-label="Gift wrapped and ready">
        <div className="pixel-frame warm workshop-room-panel" style={{ maxWidth: 560, textAlign: 'center' }}>
          <h2>Left safely with Santa ✦</h2>
          <p className="room-subtitle">
            Share this private invitation link with <strong>{draft.recipientDisplayName}</strong> so they can unwrap it inside the cabin.
          </p>
          <div className="invite-link-box">{createdUrl}</div>
          <div className="parchment-actions">
            <button
              type="button"
              className="ink-action-btn primary"
              onClick={() => {
                navigator.clipboard?.writeText(createdUrl).catch(() => undefined);
                setCopied(true);
              }}
            >
              {copied ? 'Link copied ✦' : 'Copy private link'}
            </button>
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => onComplete(createdUrl, draft.recipientDisplayName)}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="workshop-room-overlay" role="dialog" aria-label="Send a Gift">
      <div className="pixel-frame warm workshop-room-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <h2>Prepare a Gift</h2>
          <button type="button" className="ink-action-btn" onClick={onCancel}>
            × Close
          </button>
        </div>

        <div className="room-step-indicator">
          {['1. Recipient', '2. Content', '3. Message & Wrap', '4. Preview'].map((label, i) => (
            <span key={label} className={`room-step-dot ${step === i ? 'active' : ''}`}>
              {label}
            </span>
          ))}
        </div>

        {step === 0 && (
          <div>
            <p className="room-subtitle">
              Look up an existing friend by exact <code>@username</code> or private invite code, or create a brand-new private invitation.
            </p>
            <div className="room-field">
              <label>Find Existing Recipient (optional)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  style={{ flex: 1 }}
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="@username or private invite code..."
                />
                <button type="button" className="ink-action-btn primary" onClick={() => void handleLookup()}>
                  Look up
                </button>
              </div>
              {lookupResult && <p style={{ fontSize: '0.92rem', color: 'var(--warm-cabin-light)', margin: '4px 0 0' }}>{lookupResult}</p>}
            </div>

            <div style={{ borderTop: '1px solid rgba(141,170,205,0.2)', margin: '16px 0', paddingTop: 14 }}>
              <div className="room-field">
                <label>Or Send to Someone New — Recipient Name</label>
                <input
                  value={draft.recipientDisplayName}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      recipientMode: draft.recipientProfileId && e.target.value === draft.recipientDisplayName ? 'existing' : 'new',
                      recipientProfileId: e.target.value === draft.recipientDisplayName ? draft.recipientProfileId : undefined,
                      recipientDisplayName: e.target.value,
                    })
                  }
                  placeholder="Their preferred name..."
                />
              </div>
              <div className="room-field">
                <label>Accepted Nicknames / Aliases (optional, comma-separated)</label>
                <input
                  value={aliasesText}
                  onChange={(e) => setAliasesText(e.target.value)}
                  placeholder="e.g. Sam, Sammy"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <div className="room-grid-2">
              <div className="room-field">
                <label>Gift Type</label>
                <select
                  value={draft.giftType}
                  onChange={(e) => setDraft({ ...draft, giftType: e.target.value as GiftType })}
                >
                  {GIFT_TYPES.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="room-field">
                <label>Gift Title</label>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. A Winter Playlist"
                />
              </div>
            </div>

            <div className="room-field">
              <label>Short Subtitle / Teaser</label>
              <input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Shown beneath the title when unwrapped"
              />
            </div>

            {(draft.giftType === 'letter' || draft.giftType === 'physical_gift' || draft.giftType === 'mystery') && (
              <div className="room-field">
                <label>{draft.giftType === 'mystery' ? 'Hidden Mystery Message' : 'Gift Body'}</label>
                <textarea
                  value={draft.payload.body ?? ''}
                  onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, body: e.target.value } })}
                />
              </div>
            )}

            {draft.giftType === 'mystery' && (
              <div className="room-field">
                <label>Mystery Clue (shown before reveal)</label>
                <input
                  value={draft.payload.mysteryClue ?? ''}
                  onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, mysteryClue: e.target.value } })}
                />
              </div>
            )}

            {draft.giftType === 'physical_gift' && (
              <div className="room-field">
                <label>Where to find it / Delivery hint</label>
                <input
                  value={draft.payload.deliveryNote ?? ''}
                  onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, deliveryNote: e.target.value } })}
                />
              </div>
            )}

            {draft.giftType === 'digital_code' && (
              <div className="room-grid-2">
                <div className="room-field">
                  <label>Digital Code / Voucher</label>
                  <input
                    value={draft.payload.code ?? ''}
                    onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, code: e.target.value } })}
                  />
                </div>
                <div className="room-field">
                  <label>Redemption Instructions</label>
                  <input
                    value={draft.payload.codeInstructions ?? ''}
                    onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, codeInstructions: e.target.value } })}
                  />
                </div>
              </div>
            )}

            {draft.giftType === 'external_link' && (
              <div className="room-grid-2">
                <div className="room-field">
                  <label>Link URL</label>
                  <input
                    value={draft.payload.externalUrl ?? ''}
                    onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, externalUrl: e.target.value } })}
                    placeholder="https://..."
                  />
                </div>
                <div className="room-field">
                  <label>Link Label</label>
                  <input
                    value={draft.payload.externalLabel ?? ''}
                    onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, externalLabel: e.target.value } })}
                  />
                </div>
              </div>
            )}

            {draft.giftType === 'blind_box' && (
              <div className="room-grid-2">
                <div className="room-field">
                  <label>Blind Box Series</label>
                  <select
                    value={draft.payload.blindBoxSeries ?? 'hirono_in_between'}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        payload: {
                          ...draft.payload,
                          blindBoxSeries: e.target.value as BlindBoxSeriesId,
                          blindBoxFigureId: undefined,
                        },
                      })
                    }
                  >
                    {ALL_BLIND_BOX_SERIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.displayTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="room-field">
                  <label>Figure Inside</label>
                  <select
                    value={draft.payload.blindBoxFigureId ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        payload: {
                          ...draft.payload,
                          blindBoxFigureId: e.target.value || undefined,
                        },
                      })
                    }
                  >
                    <option value="">Mystery Pull (random rarity odds)</option>
                    {getBlindBoxSeries(draft.payload.blindBoxSeries).figures.map((fig) => (
                      <option key={fig.id} value={fig.id}>
                        {fig.name} ({fig.rarity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="room-field">
              <GiftAssetUploader
                assets={draft.assets}
                onChange={(assets) => setDraft((d) => ({ ...d, assets }))}
                onImportLetterText={
                  draft.giftType === 'letter'
                    ? (text) => setDraft((d) => ({ ...d, payload: { ...d.payload, body: text } }))
                    : undefined
                }
              />
            </div>

            {draft.giftType === 'playlist' && (
              <div className="room-field">
                <label>Add Tracks ({draft.payload.tracks?.length ?? 0} added)</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <input placeholder="Title" value={trackTitle} onChange={(e) => setTrackTitle(e.target.value)} />
                  <input placeholder="Artist" value={trackArtist} onChange={(e) => setTrackArtist(e.target.value)} />
                  <input placeholder="Link (optional)" value={trackUrl} onChange={(e) => setTrackUrl(e.target.value)} />
                  <button
                    type="button"
                    className="ink-action-btn"
                    onClick={() => {
                      if (!trackTitle.trim()) return;
                      setDraft({
                        ...draft,
                        payload: {
                          ...draft.payload,
                          tracks: [...(draft.payload.tracks ?? []), { title: trackTitle, artist: trackArtist, url: trackUrl || undefined }],
                        },
                      });
                      setTrackTitle('');
                      setTrackArtist('');
                      setTrackUrl('');
                    }}
                  >
                    + Add
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="room-grid-2" style={{ alignItems: 'start' }}>
            <div>
              <div className="room-field">
                <label>Personal Christmas Message</label>
                <textarea
                  style={{ minHeight: 120 }}
                  value={draft.message}
                  onChange={(e) => setDraft({ ...draft, message: e.target.value })}
                  placeholder="Write your heartfelt message..."
                />
              </div>
              <div className="room-grid-2">
                <div className="room-field">
                  <label>Wrapping Paper</label>
                  <input
                    type="color"
                    value={draft.wrapping.paperColor}
                    onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, paperColor: e.target.value } })}
                  />
                </div>
                <div className="room-field">
                  <label>Ribbon Color</label>
                  <input
                    type="color"
                    value={draft.wrapping.ribbonColor}
                    onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, ribbonColor: e.target.value } })}
                  />
                </div>
              </div>
              <div className="room-field">
                <label>Pattern</label>
                <select
                  value={draft.wrapping.pattern}
                  onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, pattern: e.target.value as WrappingPattern } })}
                >
                  <option value="stars">Stars</option>
                  <option value="snowflake">Snowflakes</option>
                  <option value="stripes">Stripes</option>
                  <option value="twine">Rustic Twine</option>
                  <option value="solid">Solid Velvet</option>
                </select>
              </div>
              <div className="room-grid-2">
                <div className="room-field">
                  <label>Optional Unlock Date</label>
                  <input
                    type="date"
                    value={draft.deliveryDate}
                    onChange={(e) => setDraft({ ...draft, deliveryDate: e.target.value })}
                  />
                </div>
                <div className="room-field">
                  <label>Optional PIN</label>
                  <input
                    type="text"
                    value={draft.pin}
                    onChange={(e) => setDraft({ ...draft, pin: e.target.value })}
                    placeholder="Optional passcode"
                  />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 6 }}>
                <input
                  type="checkbox"
                  checked={draft.isAnonymous}
                  onChange={(e) => setDraft({ ...draft, isAnonymous: e.target.checked })}
                />
                <span>Send anonymously (show as &ldquo;A Secret Friend&rdquo;)</span>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingTop: 18 }}>
              <GiftBoxSvg wrapping={draft.wrapping} />
              <p style={{ fontStyle: 'italic', color: 'var(--warm-cabin-light)' }}>
                For {draft.recipientDisplayName || 'someone special'}
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', transform: 'scale(0.82)' }}>
              <GiftBoxSvg wrapping={draft.wrapping} />
            </div>
            <p style={{ fontFamily: 'var(--font-pixel)', fontSize: '1.25rem', color: 'var(--parchment)', margin: '0 0 6px' }}>
              {draft.title || 'Untitled Parcel'}
            </p>
            <p className="room-subtitle">
              For <strong>{draft.recipientDisplayName}</strong> · From{' '}
              <strong>{draft.isAnonymous ? 'A Secret Friend' : 'You'}</strong>
              {draft.deliveryDate ? ` · Unlocks ${draft.deliveryDate}` : ''}
            </p>
            {draft.assets.length > 0 && (
              <p className="room-subtitle" style={{ fontSize: '0.96rem', color: 'var(--warm-cabin-light)' }}>
                {draft.assets.length} attached file{draft.assets.length === 1 ? '' : 's'}:{' '}
                {draft.assets.map((a) => a.fileName || a.storagePath.split('/').pop()).join(', ')}
              </p>
            )}
          </div>
        )}

        {error && <p className="parchment-error" style={{ textAlign: 'center' }}>{error}</p>}

        <div className="parchment-actions" style={{ justifyContent: 'space-between', marginTop: 22 }}>
          <button
            type="button"
            className="ink-action-btn"
            onClick={() => (step === 0 ? onCancel() : setStep((s) => s - 1))}
          >
            {step === 0 ? 'Cancel' : '← Back'}
          </button>

          {step < 3 ? (
            <button
              type="button"
              className="ink-action-btn primary"
              onClick={() => {
                if (step === 0 && !draft.recipientDisplayName.trim()) {
                  setError('Please enter who this gift is for.');
                  return;
                }
                if (step === 1 && !draft.title.trim()) {
                  setError('Please give your parcel a title.');
                  return;
                }
                setError(null);
                setStep((s) => s + 1);
              }}
            >
              Next →
            </button>
          ) : (
            <button type="button" className="ink-action-btn primary" disabled={submitting} onClick={() => void handleSubmit()}>
              {submitting ? 'Wrapping...' : 'Leave with Santa ✦'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
