import React, { useState } from 'react';
import type { TextSpeed, UserPreferences } from '../types/narrative';

interface OptionsModalProps {
  preferences: UserPreferences;
  onUpdate: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => void;
  onClose: () => void;
  onReplayCutscene?: () => void;
  onReturnToMenu: () => void;
  showReturnToMenu: boolean;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  preferences,
  onUpdate,
  onClose,
  onReplayCutscene,
  onReturnToMenu,
  showReturnToMenu,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen API unavailable
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Options" onClick={onClose}>
      <div className="parchment-surface storybook-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Options</h2>

        <label className="option-row">
          <span>Master volume</span>
          <input
            className="option-slider"
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={preferences.masterVolume}
            onChange={(e) => onUpdate('masterVolume', Number(e.target.value))}
          />
        </label>

        <label className="option-row">
          <span>Music volume</span>
          <input
            className="option-slider"
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={preferences.musicVolume}
            onChange={(e) => onUpdate('musicVolume', Number(e.target.value))}
          />
        </label>

        <label className="option-row">
          <span>Sound effects</span>
          <input
            className="option-slider"
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={preferences.sfxVolume}
            onChange={(e) => onUpdate('sfxVolume', Number(e.target.value))}
          />
        </label>

        <label className="option-row">
          <span>Dialogue speed</span>
          <select
            className="option-select"
            value={preferences.textSpeed}
            onChange={(e) => onUpdate('textSpeed', e.target.value as TextSpeed)}
          >
            <option value="slow">Leisurely</option>
            <option value="normal">Storybook</option>
            <option value="fast">Brisk</option>
            <option value="instant">Instant</option>
          </select>
        </label>

        <label className="option-row">
          <span>Reduced motion</span>
          <input
            className="option-toggle"
            type="checkbox"
            checked={preferences.reducedMotion}
            onChange={(e) => onUpdate('reducedMotion', e.target.checked)}
          />
        </label>

        <label className="option-row">
          <span>Skip cinematic walks</span>
          <input
            className="option-toggle"
            type="checkbox"
            checked={preferences.skipCinematics}
            onChange={(e) => onUpdate('skipCinematics', e.target.checked)}
          />
        </label>

        <div className="option-row">
          <span>Fullscreen mode</span>
          <button type="button" className="ink-action-btn" style={{ fontSize: '1.45rem' }} onClick={toggleFullscreen}>
            {isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          </button>
        </div>

        <div className="parchment-actions" style={{ marginTop: 24 }}>
          {onReplayCutscene && (
            <button type="button" className="ink-action-btn" onClick={onReplayCutscene}>
              Replay cutscene
            </button>
          )}
          {showReturnToMenu && (
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => {
                onClose();
                onReturnToMenu();
              }}
            >
              Return to menu
            </button>
          )}
          <button type="button" className="ink-action-btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
