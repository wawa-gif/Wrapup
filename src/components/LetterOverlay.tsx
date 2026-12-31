import React from 'react';
import type { ChristmasLetter } from '../types/recipient';

interface LetterOverlayProps {
  letter: ChristmasLetter;
  onContinue: () => void;
  onRevisitGift?: () => void;
}

export const LetterOverlay: React.FC<LetterOverlayProps> = ({ letter, onContinue, onRevisitGift }) => {
  return (
    <div className="letter-overlay" role="dialog" aria-label="Personal New Year's Letter">
      <article className="parchment-surface letter-sheet">
        {letter.dateLabel && <div className="letter-date">{letter.dateLabel}</div>}
        <h2 className="letter-greeting">{letter.greeting}</h2>

        <div className="letter-body">
          {letter.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        {letter.photos && letter.photos.length > 0 && (
          <div className="gift-album-grid" style={{ marginTop: 22 }}>
            {letter.photos.map((photo, idx) => (
              <figure key={idx} className="gift-polaroid">
                <img src={photo.url} alt={photo.caption ?? `Letter photograph ${idx + 1}`} />
                {photo.caption && <figcaption>{photo.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}

        <div className="letter-signature-row">
          <div className="letter-signature">{letter.signature}</div>
          <div className="wax-seal" aria-hidden="true">
            W
          </div>
        </div>

        <div className="parchment-actions" style={{ marginTop: 32 }}>
          {onRevisitGift && (
            <button type="button" className="ink-action-btn" onClick={onRevisitGift}>
              ← Revisit gift
            </button>
          )}
          <button type="button" className="ink-action-btn primary" onClick={onContinue}>
            Fold the letter →
          </button>
        </div>
      </article>
    </div>
  );
};
