import React from 'react';

interface CreditsModalProps {
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ onClose }) => (
  <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Credits" onClick={onClose}>
    <div
      className="parchment-surface storybook-modal"
      style={{ textAlign: 'center' }}
      onClick={(e) => e.stopPropagation()}
    >
      <h2>Credits</h2>
      <p style={{ fontSize: '1.22rem', lineHeight: 1.65, color: 'var(--ink-dark)' }}>
        <strong>WrapUp</strong> was crafted as a quiet, intimate New Year&apos;s keepsake — a snowy midnight walk,
        distant fireworks, a crackling hearth, and something waiting for the year ahead.
      </p>
      <p style={{ fontStyle: 'italic', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
        Layered 2D pixel-art world &amp; expressive close-up cutscenes rendered in PixiJS &amp; Canvas.
        <br />
        Original felt-piano, hearthside celesta, wind &amp; fire ambience synthesized locally for Howler.js.
        <br />
        Cinematics choreographed with GSAP.
        <br />
        Typography: Pixelify Sans, Yanone Kaffeesatz, Caveat &amp; Cormorant Garamond.
      </p>
      <p style={{ fontFamily: 'var(--font-hand)', fontSize: '1.7rem', color: 'var(--wax-crimson)', marginTop: 18 }}>
        Wrapped with love.
      </p>
      <div className="parchment-actions" style={{ marginTop: 12 }}>
        <button type="button" className="ink-action-btn primary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  </div>
);
