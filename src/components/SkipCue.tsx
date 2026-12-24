import React from 'react';

interface SkipCueProps {
  onSkip: () => void;
}

export const SkipCue: React.FC<SkipCueProps> = ({ onSkip }) => (
  <button type="button" className="skip-cue" onClick={onSkip} aria-label="Skip walking animation">
    Skip walk →
  </button>
);
