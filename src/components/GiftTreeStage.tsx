import React from 'react';
import type { PublicRecipientPayload, SocialGift } from '../types/recipient';
import { GiftBoxSvg } from './GiftRevealOverlay';

interface GiftTreeStageProps {
  recipient: PublicRecipientPayload;
  isAuthenticated: boolean;
  onSelectGift: (gift: SocialGift) => void;
  onClaimProfile: () => void;
  onOpenSendGift: () => void;
  onFinishEvening: () => void;
}

export const GiftTreeStage: React.FC<GiftTreeStageProps> = ({
  recipient,
  isAuthenticated,
  onSelectGift,
  onClaimProfile,
  onOpenSendGift,
  onFinishEvening,
}) => {
  const count = recipient.gifts.length;

  return (
    <div className="gift-tree-overlay" role="dialog" aria-label="New Year's presents">
      <div className="gift-tree-header">
        <h2 className="gift-tree-title">
          {count === 0
            ? `Nothing on the shelf yet, ${recipient.displayName}`
            : count === 1
              ? `1 present waiting for ${recipient.displayName}`
              : `${count} presents waiting for ${recipient.displayName}`}
        </h2>
        <p className="gift-tree-sub">
          {count === 0
            ? 'Warm yourself by the fireplace, or leave a parcel for someone else.'
            : 'Choose any present beside the midnight clock. You can open them in any order.'}
        </p>
      </div>

      {recipient.canClaimProfile && (
        <div className="pixel-frame warm claim-banner">
          <span style={{ fontStyle: 'italic', color: 'var(--parchment)' }}>
            Claim this profile to sync your gifts across your phone and laptop.
          </span>
          <button type="button" className="ink-action-btn primary" onClick={onClaimProfile}>
            {isAuthenticated ? 'Claim my profile ✦' : 'Sign in & claim'}
          </button>
        </div>
      )}

      {count > 0 && (
        <div className="gift-tree-grid">
          {recipient.gifts.map((gift) => (
            <button
              key={gift.id}
              type="button"
              className={`pixel-frame warm gift-tree-item ${gift.openedAt ? 'opened' : ''} ${gift.isLockedByDate ? 'locked' : ''}`}
              onClick={() => !gift.isLockedByDate && onSelectGift(gift)}
              disabled={gift.isLockedByDate}
            >
              <div style={{ width: 120, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'scale(0.56)' }}>
                <GiftBoxSvg wrapping={gift.wrapping} />
              </div>
              <div className="gift-tree-item-title">{gift.title}</div>
              <div className="gift-tree-item-sender">From {gift.senderName}</div>
              <div className="gift-tree-item-status">
                {gift.isLockedByDate
                  ? `Sealed until ${gift.deliveryDate}`
                  : gift.openedAt
                    ? 'Opened · Revisit'
                    : 'Ready to unwrap ✦'}
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="parchment-actions">
        <button type="button" className="ink-action-btn" onClick={onOpenSendGift}>
          Leave a gift for someone
        </button>
        <button type="button" className="ink-action-btn primary" onClick={onFinishEvening}>
          {count > 0 ? 'Head back into the snow →' : 'Return outside →'}
        </button>
      </div>
    </div>
  );
};
