import React from 'react';

interface MainMenuProps {
  exiting: boolean;
  hasPrivateInvite?: boolean;
  onStart: () => void;
  onOptions: () => void;
  onCredits: () => void;
  onHoverItem: () => void;
}

function HandStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={`menu-star-doodle ${className}`} aria-hidden="true">
      <path d="M14 2.5 C14.6 9, 16.5 12.2, 25 14 C16.5 15.6, 14.6 18.8, 14 25.5 C13.2 18.8, 11.4 15.6, 3 14 C11.4 12.2, 13.2 9, 14 2.5 Z" />
    </svg>
  );
}

export const MainMenu: React.FC<MainMenuProps> = ({
  exiting,
  hasPrivateInvite,
  onStart,
  onOptions,
  onCredits,
  onHoverItem,
}) => {
  return (
    <div className={`main-menu ${exiting ? 'menu-exiting' : ''}`} role="region" aria-label="WrapUp Main Menu">
      <div className="menu-composition">
        <div className="menu-stars-row" aria-hidden="true">
          <HandStar className="warm" />
          <svg viewBox="0 0 22 22" width="16" height="16" className="menu-star-doodle">
            <path d="M11 2 L12.5 9 L19.5 11 L12.5 13 L11 20 L9.5 13 L2.5 11 L9.5 9 Z" />
          </svg>
          <svg viewBox="0 0 20 20" width="11" height="11" className="menu-star-doodle">
            <circle cx="10" cy="10" r="2.2" fill="#DCE5F0" stroke="none" />
          </svg>
        </div>

        <h1 className="menu-title">WrapUp</h1>

        <svg className="menu-underline" viewBox="0 0 250 18" aria-hidden="true">
          <path
            d="M4 11 C 58 4, 142 15, 244 7"
            fill="none"
            stroke="rgba(232,186,124,0.68)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        <p className="menu-tagline">Something special is waiting for you.</p>

        <nav className="menu-nav" aria-label="Game menu">
          <button
            type="button"
            className="menu-item"
            onMouseEnter={onHoverItem}
            onFocus={onHoverItem}
            onClick={onStart}
          >
            <span className="menu-item-star" aria-hidden="true">
              <HandStar className="warm" />
            </span>
            <span>Start</span>
          </button>

          <button
            type="button"
            className="menu-item"
            onMouseEnter={onHoverItem}
            onFocus={onHoverItem}
            onClick={onOptions}
          >
            <span className="menu-item-star" aria-hidden="true">
              <HandStar className="warm" />
            </span>
            <span>Options</span>
          </button>

          <button
            type="button"
            className="menu-item"
            onMouseEnter={onHoverItem}
            onFocus={onHoverItem}
            onClick={onCredits}
          >
            <span className="menu-item-star" aria-hidden="true">
              <HandStar className="warm" />
            </span>
            <span>Credits</span>
          </button>
        </nav>

        {hasPrivateInvite && (
          <p className="menu-invite-note">A sealed parcel is waiting for you inside the cabin.</p>
        )}
      </div>
    </div>
  );
};
