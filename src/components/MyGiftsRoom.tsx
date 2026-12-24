import React, { useEffect, useState } from 'react';
import { fetchMyGifts, updateUnopenedGift } from '../services/recipientApi';
import type { GiftAsset, SocialGift } from '../types/recipient';
import { GiftAssetUploader } from './GiftAssetUploader';

interface MyGiftsRoomProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onOpenGift: (gift: SocialGift) => void;
  onSendGift: () => void;
  onClose: () => void;
}

export const MyGiftsRoom: React.FC<MyGiftsRoomProps> = ({
  isAuthenticated,
  onRequireAuth,
  onOpenGift,
  onSendGift,
  onClose,
}) => {
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [received, setReceived] = useState<SocialGift[]>([]);
  const [sent, setSent] = useState<SocialGift[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<SocialGift | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editAssets, setEditAssets] = useState<GiftAsset[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyGifts();
      setReceived(data.received);
      setSent(data.sent);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load your shelf.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) void load();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="workshop-room-overlay" role="dialog" aria-label="My Gifts">
        <div className="pixel-frame warm workshop-room-panel" style={{ maxWidth: 480, textAlign: 'center' }}>
          <h2>My Gifts</h2>
          <p className="room-subtitle">
            Sign in to open your cozy shelf of received keepsakes and gifts you&apos;ve left with Santa — synced across every device.
          </p>
          <div className="parchment-actions">
            <button type="button" className="ink-action-btn" onClick={onClose}>
              Back
            </button>
            <button type="button" className="ink-action-btn primary" onClick={onRequireAuth}>
              Sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveEdit = async () => {
    if (!editing) return;
    try {
      await updateUnopenedGift(editing.id, {
        title: editTitle,
        message: editMessage,
        payload:
          editing.giftType === 'letter' || editing.giftType === 'physical_gift' || editing.giftType === 'mystery'
            ? { ...editing.payload, body: editBody }
            : editing.payload,
        assets: editAssets,
      });
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update gift.');
    }
  };

  return (
    <div className="workshop-room-overlay" role="dialog" aria-label="My Gifts Keepsake Room">
      <div className="pixel-frame warm workshop-room-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <h2>My Gifts</h2>
          <button type="button" className="ink-action-btn" onClick={onClose}>
            × Close
          </button>
        </div>
        <p className="room-subtitle">Your quiet shelf of keepsakes beside the hearth.</p>

        <div className="room-tabs">
          <button
            type="button"
            className={`room-tab-btn ${tab === 'received' ? 'active' : ''}`}
            onClick={() => setTab('received')}
          >
            Received ({received.length})
          </button>
          <button
            type="button"
            className={`room-tab-btn ${tab === 'sent' ? 'active' : ''}`}
            onClick={() => setTab('sent')}
          >
            Sent ({sent.length})
          </button>
        </div>

        {error && <p className="parchment-error">{error}</p>}
        {loading && <p style={{ fontStyle: 'italic', color: 'var(--snow-shadow)' }}>Dusting off the shelf...</p>}

        {!loading && tab === 'received' && (
          received.length === 0 ? (
            <p className="room-subtitle">No presents have arrived on your shelf yet.</p>
          ) : (
            <div className="keepsake-shelf">
              {received.map((g) => (
                <div key={g.id} className="keepsake-card">
                  <div className="keepsake-status">
                    {g.isLockedByDate
                      ? `Sealed until ${g.deliveryDate}`
                      : g.openedAt
                        ? `Opened ${new Date(g.openedAt).toLocaleDateString()}`
                        : 'Unopened ✦'}
                  </div>
                  <h3 className="keepsake-title">{g.title}</h3>
                  <div className="keepsake-meta">From {g.senderName}</div>
                  <button
                    type="button"
                    className="ink-action-btn primary"
                    style={{ marginTop: 'auto', fontSize: '0.9rem' }}
                    disabled={g.isLockedByDate}
                    onClick={() => onOpenGift(g)}
                  >
                    {g.openedAt ? 'Revisit gift' : 'Unwrap'}
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {!loading && tab === 'sent' && (
          sent.length === 0 ? (
            <div>
              <p className="room-subtitle">You haven&apos;t left a gift with Santa yet.</p>
              <button type="button" className="ink-action-btn primary" onClick={onSendGift}>
                Send a Gift →
              </button>
            </div>
          ) : (
            <div className="keepsake-shelf">
              {sent.map((g) => (
                <div key={g.id} className="keepsake-card">
                  <div className="keepsake-status">
                    {g.openedAt ? `Opened ${new Date(g.openedAt).toLocaleDateString()}` : 'Waiting with Santa'}
                  </div>
                  <h3 className="keepsake-title">{g.title}</h3>
                  <div className="keepsake-meta">For {g.recipientDisplayName ?? 'a friend'}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 'auto' }}>
                    {g.inviteToken && (
                      <button
                        type="button"
                        className="ink-action-btn"
                        style={{ fontSize: '0.84rem', padding: '4px 6px' }}
                        onClick={() => {
                          const url = `${window.location.origin}/?invite=${encodeURIComponent(g.inviteToken!)}`;
                          navigator.clipboard?.writeText(url).catch(() => undefined);
                          setCopiedId(g.id);
                          window.setTimeout(() => setCopiedId(null), 2000);
                        }}
                      >
                        {copiedId === g.id ? 'Copied ✦' : 'Share link'}
                      </button>
                    )}
                    {!g.openedAt && (
                      <button
                        type="button"
                        className="ink-action-btn"
                        style={{ fontSize: '0.84rem', padding: '4px 6px' }}
                        onClick={() => {
                          setEditing(g);
                          setEditTitle(g.title);
                          setEditMessage(g.message);
                          setEditBody(g.payload.body ?? '');
                          setEditAssets(g.assets ?? []);
                        }}
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {editing && (
          <div style={{ marginTop: 22, borderTop: '1px solid rgba(232,186,124,0.3)', paddingTop: 18 }}>
            <h3 style={{ margin: '0 0 10px', fontFamily: 'var(--font-pixel)', color: 'var(--warm-cabin-light)' }}>
              Edit Unopened Parcel
            </h3>
            <div className="room-field">
              <label>Title</label>
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </div>
            <div className="room-field">
              <label>Personal Message</label>
              <textarea value={editMessage} onChange={(e) => setEditMessage(e.target.value)} />
            </div>
            {(editing.giftType === 'letter' || editing.giftType === 'physical_gift' || editing.giftType === 'mystery') && (
              <div className="room-field">
                <label>{editing.giftType === 'mystery' ? 'Hidden Mystery Message' : 'Letter / Gift Body'}</label>
                <textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} />
              </div>
            )}
            <div className="room-field">
              <GiftAssetUploader
                assets={editAssets}
                compact={true}
                onChange={setEditAssets}
                onImportLetterText={
                  editing.giftType === 'letter' ? (text) => setEditBody(text) : undefined
                }
              />
            </div>
            <div className="parchment-actions">
              <button type="button" className="ink-action-btn" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="button" className="ink-action-btn primary" onClick={() => void handleSaveEdit()}>
                Save changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
