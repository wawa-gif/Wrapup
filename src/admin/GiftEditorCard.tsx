import React, { useEffect, useState } from 'react';
import { GiftAssetUploader } from '../components/GiftAssetUploader';
import { ALL_BLIND_BOX_SERIES, getBlindBoxSeries } from '../systems/blindBoxCatalog';
import type { BlindBoxSeriesId, GiftAsset, GiftType, PlaylistTrack, SocialGift, WrappingPattern } from '../types/recipient';

interface GiftEditorCardProps {
  gift: SocialGift;
  index: number;
  onSave: (payload: {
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
  onDelete: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const GIFT_TYPES: Array<{ value: GiftType; label: string }> = [
  { value: 'letter', label: 'Personalized Letter' },
  { value: 'photo', label: 'Photograph' },
  { value: 'photo_album', label: 'Photo Album' },
  { value: 'video', label: 'Video Greeting' },
  { value: 'audio', label: 'Voice Recording' },
  { value: 'digital_code', label: 'Digital Gift Code' },
  { value: 'external_link', label: 'External Link' },
  { value: 'playlist', label: 'Music Playlist' },
  { value: 'physical_gift', label: 'Physical Gift Announcement' },
  { value: 'mystery', label: 'Mystery Message' },
  { value: 'file', label: 'Uploaded File / Any Keepsake' },
  { value: 'blind_box', label: '3D Blind Box Collectible (9 Series)' },
];

export const GiftEditorCard: React.FC<GiftEditorCardProps> = ({
  gift,
  index,
  onSave,
  onDelete,
  onNotify,
}) => {
  const [draft, setDraft] = useState<SocialGift>(gift);
  const [pin, setPin] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(gift);
  }, [gift.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        id: draft.id,
        recipientId: draft.recipientId,
        title: draft.title,
        description: draft.description,
        message: draft.message,
        giftType: draft.giftType,
        payload: draft.payload,
        assets: draft.assets,
        wrapping: draft.wrapping,
        isAnonymous: draft.isAnonymous,
        deliveryDate: draft.deliveryDate,
        pin: pin.trim() || undefined,
      });
      setPin('');
      onNotify('Parcel & attachments saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-gift-card">
      <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <strong style={{ color: '#e8ba7c' }}>Parcel #{index + 1}</strong>
          <span className={`status-pill ${draft.openedAt ? 'opened' : 'waiting'}`} style={{ marginLeft: 8 }}>
            {draft.openedAt ? `Opened ${new Date(draft.openedAt).toLocaleString()}` : 'Unopened'}
          </span>
        </div>
        <div className="admin-row-actions">
          <button type="button" className="admin-btn gold" onClick={() => void handleSave()} disabled={saving}>
            {saving ? 'Saving...' : 'Save parcel'}
          </button>
          <button type="button" className="admin-btn danger" onClick={() => void onDelete()}>
            Delete
          </button>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-field">
          <label>Gift Type</label>
          <select
            value={draft.giftType}
            onChange={(e) => setDraft({ ...draft, giftType: e.target.value as GiftType })}
          >
            {GIFT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="admin-field">
          <label>Title</label>
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </div>
      </div>

      <div className="admin-field">
        <label>Short Description</label>
        <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
      </div>

      <div className="admin-field">
        <label>Personal Christmas Message (shown on parchment)</label>
        <textarea value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} />
      </div>

      {(draft.giftType === 'letter' || draft.giftType === 'physical_gift' || draft.giftType === 'mystery') && (
        <div className="admin-field">
          <label>{draft.giftType === 'mystery' ? 'Hidden Surprise Body' : 'Gift Body'}</label>
          <textarea
            value={draft.payload.body ?? ''}
            onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, body: e.target.value } })}
          />
        </div>
      )}

      {draft.giftType === 'mystery' && (
        <div className="admin-field">
          <label>Mystery Clue</label>
          <input
            value={draft.payload.mysteryClue ?? ''}
            onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, mysteryClue: e.target.value } })}
          />
        </div>
      )}

      {draft.giftType === 'digital_code' && (
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Voucher / Code</label>
            <input
              value={draft.payload.code ?? ''}
              onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, code: e.target.value } })}
            />
          </div>
          <div className="admin-field">
            <label>Instructions</label>
            <input
              value={draft.payload.codeInstructions ?? ''}
              onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, codeInstructions: e.target.value } })}
            />
          </div>
        </div>
      )}

      {draft.giftType === 'external_link' && (
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>URL</label>
            <input
              value={draft.payload.externalUrl ?? ''}
              onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, externalUrl: e.target.value } })}
            />
          </div>
          <div className="admin-field">
            <label>Label</label>
            <input
              value={draft.payload.externalLabel ?? ''}
              onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, externalLabel: e.target.value } })}
            />
          </div>
        </div>
      )}

      {(draft.giftType === 'video' || draft.giftType === 'audio') && (
        <div className="admin-field">
          <label>Optional External Media URL</label>
          <input
            value={draft.payload.mediaUrl ?? ''}
            placeholder="https://... (or upload your file below)"
            onChange={(e) => setDraft({ ...draft, payload: { ...draft.payload, mediaUrl: e.target.value } })}
          />
        </div>
      )}

      {draft.giftType === 'blind_box' && (
        <div className="admin-grid-2">
          <div className="admin-field">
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
          <div className="admin-field">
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

      <div className="admin-field">
        <GiftAssetUploader
          assets={draft.assets}
          adminOverride={true}
          compact={true}
          onChange={(assets) => setDraft((d) => ({ ...d, assets }))}
          onImportLetterText={
            draft.giftType === 'letter'
              ? (text) => setDraft((d) => ({ ...d, payload: { ...d.payload, body: text } }))
              : undefined
          }
        />
      </div>

      {draft.giftType === 'playlist' && (
        <div className="admin-field">
          <label>Tracks ({draft.payload.tracks?.length ?? 0})</label>
          <button
            type="button"
            className="admin-btn"
            style={{ alignSelf: 'flex-start', marginBottom: 8 }}
            onClick={() =>
              setDraft({
                ...draft,
                payload: {
                  ...draft.payload,
                  tracks: [...(draft.payload.tracks ?? []), { title: '', artist: '' }],
                },
              })
            }
          >
            + Add track
          </button>
          {(draft.payload.tracks ?? []).map((t: PlaylistTrack, ti: number) => (
            <div key={ti} className="admin-grid-2" style={{ marginBottom: 6 }}>
              <input
                value={t.title}
                placeholder="Song title"
                onChange={(e) => {
                  const next = [...(draft.payload.tracks ?? [])];
                  next[ti] = { ...t, title: e.target.value };
                  setDraft({ ...draft, payload: { ...draft.payload, tracks: next } });
                }}
              />
              <input
                value={t.artist}
                placeholder="Artist"
                onChange={(e) => {
                  const next = [...(draft.payload.tracks ?? [])];
                  next[ti] = { ...t, artist: e.target.value };
                  setDraft({ ...draft, payload: { ...draft.payload, tracks: next } });
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div className="admin-grid-2">
        <div className="admin-field">
          <label>Wrapping Pattern</label>
          <select
            value={draft.wrapping.pattern}
            onChange={(e) => setDraft({ ...draft, wrapping: { ...draft.wrapping, pattern: e.target.value as WrappingPattern } })}
          >
            <option value="stars">Stars</option>
            <option value="snowflake">Snowflakes</option>
            <option value="stripes">Stripes</option>
            <option value="twine">Twine</option>
            <option value="solid">Solid</option>
          </select>
        </div>
        <div className="admin-field">
          <label>Optional PIN ({draft.hasPin ? 'set' : 'none'})</label>
          <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Set new PIN..." />
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-field">
          <label>Paper Color</label>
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

      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', color: '#c4d2e5' }}>
        <input
          type="checkbox"
          checked={draft.isAnonymous}
          onChange={(e) => setDraft({ ...draft, isAnonymous: e.target.checked })}
        />
        Hide sender identity (&ldquo;A Secret Friend&rdquo;)
      </label>
    </div>
  );
};
