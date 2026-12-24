import React from 'react';
import { adminUploadMedia } from '../services/recipientApi';
import type { GiftItem, GiftType, PhotoItem, PlaylistTrack } from '../types/recipient';

interface GiftEditorCardProps {
  gift: GiftItem;
  index: number;
  onChange: (updated: GiftItem) => void;
  onRemove: () => void;
  onNotify: (msg: string) => void;
}

const GIFT_TYPES: Array<{ value: GiftType; label: string }> = [
  { value: 'letter', label: 'Personalized Letter / Note' },
  { value: 'photo_album', label: 'Images & Photo Album' },
  { value: 'video', label: 'Video Recording' },
  { value: 'audio', label: 'Audio Recording' },
  { value: 'digital_code', label: 'Digital Gift Code / Voucher' },
  { value: 'external_link', label: 'External Link' },
  { value: 'playlist', label: 'Music Playlist' },
  { value: 'physical_gift', label: 'Physical Gift Announcement' },
  { value: 'mystery', label: 'Mystery Gift' },
];

export const GiftEditorCard: React.FC<GiftEditorCardProps> = ({
  gift,
  index,
  onChange,
  onRemove,
  onNotify,
}) => {
  const handleFileUpload = async (file: File, target: 'media' | 'photo') => {
    try {
      onNotify('Uploading media...');
      const url = await adminUploadMedia(file);
      if (target === 'media') {
        onChange({ ...gift, mediaUrl: url });
      } else {
        const photos: PhotoItem[] = [...(gift.photos ?? []), { url, caption: '' }];
        onChange({ ...gift, photos });
      }
      onNotify('Upload complete.');
    } catch (e) {
      onNotify(`Upload failed: ${e instanceof Error ? e.message : 'unknown error'}`);
    }
  };

  return (
    <div className="admin-gift-card">
      <div className="admin-row-actions" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <strong style={{ color: '#e8ba7c' }}>Parcel #{index + 1}</strong>
        <button type="button" className="admin-btn danger" onClick={onRemove}>
          Remove
        </button>
      </div>

      <div className="admin-grid-2">
        <div className="admin-field">
          <label>Gift Type</label>
          <select
            value={gift.type}
            onChange={(e) => onChange({ ...gift, type: e.target.value as GiftType })}
          >
            {GIFT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="admin-field">
          <label>Gift Title</label>
          <input
            value={gift.title}
            onChange={(e) => onChange({ ...gift, title: e.target.value })}
            placeholder="e.g. Songs for Snowfall"
          />
        </div>
      </div>

      <div className="admin-field">
        <label>Short Description</label>
        <input
          value={gift.description}
          onChange={(e) => onChange({ ...gift, description: e.target.value })}
          placeholder="Displayed softly beneath the title"
        />
      </div>

      {(gift.type === 'letter' || gift.type === 'physical_gift' || gift.type === 'mystery') && (
        <div className="admin-field">
          <label>{gift.type === 'mystery' ? 'Revealed Surprise Content' : 'Gift Message / Body'}</label>
          <textarea
            value={gift.body ?? ''}
            onChange={(e) => onChange({ ...gift, body: e.target.value })}
          />
        </div>
      )}

      {gift.type === 'mystery' && (
        <div className="admin-field">
          <label>Mystery Clue (shown before reveal)</label>
          <input
            value={gift.mysteryClue ?? ''}
            onChange={(e) => onChange({ ...gift, mysteryClue: e.target.value })}
          />
        </div>
      )}

      {gift.type === 'physical_gift' && (
        <div className="admin-field">
          <label>Delivery / Unwrapping Hint</label>
          <input
            value={gift.deliveryNote ?? ''}
            onChange={(e) => onChange({ ...gift, deliveryNote: e.target.value })}
          />
        </div>
      )}

      {gift.type === 'digital_code' && (
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Code / Voucher</label>
            <input
              value={gift.code ?? ''}
              onChange={(e) => onChange({ ...gift, code: e.target.value })}
              placeholder="XXXX-XXXX-XXXX"
            />
          </div>
          <div className="admin-field">
            <label>Redemption Note</label>
            <input
              value={gift.codeInstructions ?? ''}
              onChange={(e) => onChange({ ...gift, codeInstructions: e.target.value })}
            />
          </div>
        </div>
      )}

      {gift.type === 'external_link' && (
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>External URL</label>
            <input
              value={gift.externalUrl ?? ''}
              onChange={(e) => onChange({ ...gift, externalUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="admin-field">
            <label>Link Label</label>
            <input
              value={gift.externalLabel ?? ''}
              onChange={(e) => onChange({ ...gift, externalLabel: e.target.value })}
              placeholder="Open your surprise →"
            />
          </div>
        </div>
      )}

      {(gift.type === 'video' || gift.type === 'audio') && (
        <div className="admin-field">
          <label>{gift.type === 'video' ? 'Video URL or Upload' : 'Audio URL or Upload'}</label>
          <div className="admin-row-actions">
            <input
              style={{ flex: 1 }}
              value={gift.mediaUrl ?? ''}
              onChange={(e) => onChange({ ...gift, mediaUrl: e.target.value })}
              placeholder="Paste URL or upload file..."
            />
            <label className="admin-btn" style={{ cursor: 'pointer' }}>
              Upload
              <input
                type="file"
                hidden
                accept={gift.type === 'video' ? 'video/*' : 'audio/*'}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileUpload(f, 'media');
                }}
              />
            </label>
          </div>
        </div>
      )}

      {gift.type === 'photo_album' && (
        <div>
          <div className="admin-row-actions" style={{ marginBottom: 10 }}>
            <label className="admin-btn" style={{ cursor: 'pointer' }}>
              + Upload photo
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileUpload(f, 'photo');
                }}
              />
            </label>
            <button
              type="button"
              className="admin-btn"
              onClick={() => onChange({ ...gift, photos: [...(gift.photos ?? []), { url: '', caption: '' }] })}
            >
              + Add photo URL
            </button>
          </div>
          {(gift.photos ?? []).map((photo, pi) => (
            <div key={pi} className="admin-grid-2" style={{ alignItems: 'center', marginBottom: 8 }}>
              <input
                style={{ background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '7px 10px' }}
                value={photo.url}
                placeholder="Image URL"
                onChange={(e) => {
                  const next = [...(gift.photos ?? [])];
                  next[pi] = { ...photo, url: e.target.value };
                  onChange({ ...gift, photos: next });
                }}
              />
              <div className="admin-row-actions">
                <input
                  style={{ flex: 1, background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '7px 10px' }}
                  value={photo.caption ?? ''}
                  placeholder="Handwritten caption..."
                  onChange={(e) => {
                    const next = [...(gift.photos ?? [])];
                    next[pi] = { ...photo, caption: e.target.value };
                    onChange({ ...gift, photos: next });
                  }}
                />
                <button
                  type="button"
                  className="admin-btn danger"
                  onClick={() => onChange({ ...gift, photos: (gift.photos ?? []).filter((_, i) => i !== pi) })}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {gift.type === 'playlist' && (
        <div>
          <button
            type="button"
            className="admin-btn"
            style={{ marginBottom: 10 }}
            onClick={() =>
              onChange({
                ...gift,
                tracks: [...(gift.tracks ?? []), { title: '', artist: '', note: '', url: '' }],
              })
            }
          >
            + Add song
          </button>
          {(gift.tracks ?? []).map((t: PlaylistTrack, ti: number) => (
            <div key={ti} className="admin-grid-2" style={{ marginBottom: 8 }}>
              <input
                style={{ background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '7px 10px' }}
                value={t.title}
                placeholder="Song title"
                onChange={(e) => {
                  const next = [...(gift.tracks ?? [])];
                  next[ti] = { ...t, title: e.target.value };
                  onChange({ ...gift, tracks: next });
                }}
              />
              <div className="admin-row-actions">
                <input
                  style={{ flex: 1, background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '7px 10px' }}
                  value={t.artist}
                  placeholder="Artist"
                  onChange={(e) => {
                    const next = [...(gift.tracks ?? [])];
                    next[ti] = { ...t, artist: e.target.value };
                    onChange({ ...gift, tracks: next });
                  }}
                />
                <input
                  style={{ flex: 1, background: '#111827', color: '#eef2f7', border: '1px solid rgba(220,229,240,0.2)', borderRadius: 6, padding: '7px 10px' }}
                  value={t.url ?? ''}
                  placeholder="Link (optional)"
                  onChange={(e) => {
                    const next = [...(gift.tracks ?? [])];
                    next[ti] = { ...t, url: e.target.value };
                    onChange({ ...gift, tracks: next });
                  }}
                />
                <button
                  type="button"
                  className="admin-btn danger"
                  onClick={() => onChange({ ...gift, tracks: (gift.tracks ?? []).filter((_, i) => i !== ti) })}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
