import React from 'react';

interface MainMenuProps {
  exiting: boolean;
  hasPrivateInvite?: boolean;
  onStart: () => void;
  onSendGift: () => void;
  onMyGifts: () => void;
  onOptions: () => void;
  onCredits: () => void;
  onHoverItem: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  exiting,
  hasPrivateInvite,
  onStart,
  onSendGift,
  onMyGifts,
  onOptions,
  onCredits,
  onHoverItem,
}) => {
  const items = [
    { label: 'Start', onClick: onStart },
    { label: 'Send a Gift', onClick: onSendGift },
    { label: 'My Gifts', onClick: onMyGifts },
    { label: 'Options', onClick: onOptions },
    { label: 'Credits', onClick: onCredits },
  ];

  return (
    <div className={`main-menu ${exiting ? 'menu-exiting' : ''}`} role="region" aria-label="WrapUp Main Menu">
      <div className="menu-composition">
        <div className="menu-stars-row" aria-hidden="true">
          <span>✦</span>
          <span>·</span>
          <span>✧</span>
          <span>·</span>
          <span>DEC 25 · JAN 1</span>
        </div>

        <h1 className="menu-title">WrapUp</h1>
        <span className="menu-underline" aria-hidden="true" />
        <p className="menu-tagline">Something special is waiting for you.</p>

        <nav className="menu-nav" aria-label="Game menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className="menu-item"
              onMouseEnter={onHoverItem}
              onFocus={onHoverItem}
              onClick={item.onClick}
            >
              <span className="menu-item-cursor" aria-hidden="true">
                ▸
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {hasPrivateInvite && (
          <p className="menu-invite-note">✦ A private parcel is waiting for you inside the cabin.</p>
        )}
      </div>
    </div>
  );
};
