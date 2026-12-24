import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { GiftItem, PublicRecipientPayload, WrappingStyle } from '../types/recipient';

interface GiftRevealOverlayProps {
  recipient: PublicRecipientPayload;
  alreadyOpened?: boolean;
  reducedMotion: boolean;
  onUnwrapSound: () => void;
  onChimeSound: () => void;
  onPaperSound: () => void;
  onFirstOpened: () => void;
  onContinueToLetter: () => void;
}

function getGiftTypeLabel(type: GiftItem['type']): string {
  switch (type) {
    case 'letter':
      return 'A Written Keepsake';
    case 'photo_album':
      return 'Photographs & Memories';
    case 'video':
      return 'A Moving Memory';
    case 'audio':
      return 'A Recorded Voice';
    case 'digital_code':
      return 'A Secret Voucher';
    case 'external_link':
      return 'A Doorway Elsewhere';
    case 'playlist':
      return 'Songs for Winter';
    case 'physical_gift':
      return 'Waiting Beyond the Snow';
    case 'mystery':
      return 'A Mystery Parcel';
  }
}

export const GiftBoxSvg: React.FC<{
  wrapping: WrappingStyle;
  lidRef?: React.RefObject<SVGGElement>;
  ribbonRef?: React.RefObject<SVGGElement>;
  glowRef?: React.RefObject<SVGEllipseElement>;
}> = ({ wrapping, lidRef, ribbonRef, glowRef }) => {
  const { paperColor, ribbonColor, pattern } = wrapping;
  return (
    <svg viewBox="0 0 240 240" width="230" height="230" aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        <pattern id="pat-stars" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M14 4 L15.6 10.4 L22 12 L15.6 13.6 L14 20 L12.4 13.6 L6 12 L12.4 10.4 Z" fill="rgba(240,235,223,0.22)" />
        </pattern>
        <pattern id="pat-stripes" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="7" height="22" fill="rgba(240,235,223,0.14)" />
        </pattern>
        <pattern id="pat-snowflake" width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="16" cy="16" r="2.2" fill="rgba(240,235,223,0.28)" />
          <path d="M16 9 V23 M9 16 H23" stroke="rgba(240,235,223,0.2)" strokeWidth="1.2" />
        </pattern>
      </defs>

      {/* Shadow */}
      <ellipse cx="120" cy="216" rx="86" ry="14" fill="rgba(12,8,6,0.44)" />

      {/* Warm light emerging from inside */}
      <ellipse ref={glowRef} cx="120" cy="108" rx="68" ry="26" fill="#FFE7AE" opacity="0" />

      {/* Box base */}
      <g>
        <rect x="44" y="102" width="152" height="108" rx="6" fill={paperColor} stroke="rgba(26,16,10,0.35)" strokeWidth="2" />
        {pattern === 'stars' && <rect x="44" y="102" width="152" height="108" rx="6" fill="url(#pat-stars)" />}
        {pattern === 'stripes' && <rect x="44" y="102" width="152" height="108" rx="6" fill="url(#pat-stripes)" />}
        {pattern === 'snowflake' && <rect x="44" y="102" width="152" height="108" rx="6" fill="url(#pat-snowflake)" />}
        {/* Subtle shading */}
        <rect x="44" y="102" width="34" height="108" rx="6" fill="rgba(255,248,230,0.08)" />
        <rect x="166" y="102" width="30" height="108" rx="6" fill="rgba(16,12,10,0.16)" />
        {/* Vertical ribbon */}
        <rect x="108" y="102" width="24" height="108" fill={ribbonColor} />
        <rect x="108" y="102" width="6" height="108" fill="rgba(255,250,235,0.22)" />
        {pattern === 'twine' && (
          <path d="M44 156 H196 M44 162 H196" stroke="#CBB087" strokeWidth="2.5" strokeDasharray="5 3" />
        )}
      </g>

      {/* Removable lid */}
      <g ref={lidRef} style={{ transformOrigin: '120px 104px' }}>
        <rect x="34" y="76" width="172" height="34" rx="6" fill={paperColor} stroke="rgba(26,16,10,0.35)" strokeWidth="2" />
        {pattern === 'stars' && <rect x="34" y="76" width="172" height="34" rx="6" fill="url(#pat-stars)" />}
        {pattern === 'stripes' && <rect x="34" y="76" width="172" height="34" rx="6" fill="url(#pat-stripes)" />}
        {pattern === 'snowflake' && <rect x="34" y="76" width="172" height="34" rx="6" fill="url(#pat-snowflake)" />}
        <rect x="34" y="100" width="172" height="10" fill="rgba(16,12,10,0.18)" />
        <rect x="108" y="76" width="24" height="34" fill={ribbonColor} />

        {/* Bow */}
        <g ref={ribbonRef} style={{ transformOrigin: '120px 76px' }}>
          <path d="M120 78 C 88 32, 48 56, 82 78 Z" fill={ribbonColor} stroke="rgba(26,16,10,0.2)" strokeWidth="1.5" />
          <path d="M120 78 C 152 32, 192 56, 158 78 Z" fill={ribbonColor} stroke="rgba(26,16,10,0.2)" strokeWidth="1.5" />
          <ellipse cx="120" cy="76" rx="13" ry="10" fill={ribbonColor} stroke="rgba(26,16,10,0.2)" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  );
};

export const GiftRevealOverlay: React.FC<GiftRevealOverlayProps> = ({
  recipient,
  alreadyOpened = false,
  reducedMotion,
  onUnwrapSound,
  onChimeSound,
  onPaperSound,
  onFirstOpened,
  onContinueToLetter,
}) => {
  const [unwrapped, setUnwrapped] = useState(alreadyOpened);
  const [unwrapping, setUnwrapping] = useState(false);
  const [giftIndex, setGiftIndex] = useState(0);
  const [mysteryRevealed, setMysteryRevealed] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);

  const lidRef = useRef<SVGGElement | null>(null);
  const ribbonRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<SVGEllipseElement | null>(null);
  const boxWrapRef = useRef<HTMLButtonElement | null>(null);

  const gifts = recipient.gifts.length > 0 ? recipient.gifts : [];
  const currentGift = gifts[giftIndex] ?? null;
  const activeWrapping = currentGift?.wrapping ?? recipient.wrapping;

  useEffect(() => {
    setCopiedCode(false);
  }, [giftIndex]);

  const triggerUnwrap = () => {
    if (unwrapped || unwrapping) return;
    setUnwrapping(true);
    onUnwrapSound();

    if (reducedMotion) {
      window.setTimeout(() => {
        setUnwrapped(true);
        setUnwrapping(false);
        onChimeSound();
        if (!alreadyOpened) onFirstOpened();
      }, 280);
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setUnwrapped(true);
        setUnwrapping(false);
        onChimeSound();
        if (!alreadyOpened) onFirstOpened();
      },
    });
    tl.to(ribbonRef.current, { y: -28, scale: 1.18, opacity: 0, duration: 0.45, ease: 'power2.out' })
      .to(boxWrapRef.current, { scale: 1.06, duration: 0.25, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0.1)
      .to(lidRef.current, { y: -88, x: 26, rotation: 16, opacity: 0, duration: 0.72, ease: 'power3.out' }, 0.28)
      .to(glowRef.current, { opacity: 1, scaleX: 1.6, scaleY: 2.2, transformOrigin: 'center', duration: 0.65, ease: 'power2.out' }, 0.32)
      .to(boxWrapRef.current, { opacity: 0, scale: 1.14, duration: 0.48, ease: 'power2.in' }, 0.85);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(true);
    onPaperSound();
  };

  return (
    <div className="gift-stage-overlay" role="dialog" aria-label="Your Christmas Gift">
      {!unwrapped ? (
        <>
          <p className="gift-prompt-title">Go ahead. It&apos;s yours.</p>
          <button
            ref={boxWrapRef}
            type="button"
            className="gift-box-btn"
            onClick={triggerUnwrap}
            disabled={unwrapping}
            aria-label={`Unwrap gift for ${recipient.displayName}`}
          >
            <span className="gift-halo" aria-hidden="true" />
            <span className="gift-sparkle" style={{ top: 18, left: 32, animationDelay: '0s' }} aria-hidden="true" />
            <span className="gift-sparkle" style={{ top: 54, right: 16, animationDelay: '1.1s', width: 7, height: 7 }} aria-hidden="true" />
            <span className="gift-sparkle" style={{ bottom: 68, left: 10, animationDelay: '2.2s', width: 8, height: 8 }} aria-hidden="true" />
            <span className="gift-sparkle" style={{ top: 12, right: 78, animationDelay: '0.6s', width: 6, height: 6 }} aria-hidden="true" />

            <GiftBoxSvg wrapping={activeWrapping} lidRef={lidRef} ribbonRef={ribbonRef} glowRef={glowRef} />

            <span className="gift-tag">{recipient.displayName}</span>
          </button>
          <p style={{ marginTop: 18, fontStyle: 'italic', color: 'rgba(240,235,223,0.78)', fontSize: '1.12rem' }}>
            {unwrapping ? 'Opening...' : 'Click or tap the ribbon to unwrap'}
          </p>
        </>
      ) : (
        <div className="parchment-surface gift-reveal-card">
          {currentGift ? (
            <>
              <div className="gift-reveal-kicker">
                {getGiftTypeLabel(currentGift.type)}
                {gifts.length > 1 ? ` · ${giftIndex + 1} of ${gifts.length}` : ''}
              </div>
              <h2 className="gift-reveal-title">{currentGift.title}</h2>
              <p className="gift-reveal-desc">{currentGift.description}</p>

              {/* Type-specific rich reveal */}
              {currentGift.type === 'letter' && currentGift.body && (
                <div className="gift-body-prose">{currentGift.body}</div>
              )}

              {currentGift.type === 'photo_album' && (
                <div className="gift-album-grid">
                  {(currentGift.photos ?? []).map((p, idx) => (
                    <figure key={idx} className="gift-polaroid">
                      <img src={p.url} alt={p.caption ?? `Memory ${idx + 1}`} />
                      {p.caption && <figcaption>{p.caption}</figcaption>}
                    </figure>
                  ))}
                  {(!currentGift.photos || currentGift.photos.length === 0) && (
                    <p className="gift-body-prose">Photographs will appear here once uploaded in Santa&apos;s Workshop.</p>
                  )}
                </div>
              )}

              {currentGift.type === 'video' && currentGift.mediaUrl && (
                <video className="gift-media-frame" controls playsInline src={currentGift.mediaUrl}>
                  Your browser does not support video playback.
                </video>
              )}

              {currentGift.type === 'audio' && currentGift.mediaUrl && (
                <div style={{ margin: '18px 0' }}>
                  <audio controls style={{ width: '100%' }} src={currentGift.mediaUrl}>
                    Your browser does not support audio playback.
                  </audio>
                </div>
              )}

              {currentGift.type === 'digital_code' && (
                <div className="gift-code-slip">
                  <div className="gift-code-value">{currentGift.code ?? 'XXXX-XXXX'}</div>
                  {currentGift.codeInstructions && (
                    <p style={{ margin: '10px 0 6px', fontSize: '1.05rem', color: 'var(--ink-soft)' }}>
                      {currentGift.codeInstructions}
                    </p>
                  )}
                  <button
                    type="button"
                    className="ink-action-btn"
                    onClick={() => handleCopyCode(currentGift.code ?? '')}
                  >
                    {copiedCode ? 'Copied to clipboard ✦' : 'Copy code'}
                  </button>
                </div>
              )}

              {currentGift.type === 'external_link' && currentGift.externalUrl && (
                <div>
                  <a
                    href={currentGift.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gift-external-link"
                  >
                    {currentGift.externalLabel || 'Open your surprise →'}
                  </a>
                </div>
              )}

              {currentGift.type === 'playlist' && (
                <ul className="gift-playlist-list">
                  {(currentGift.tracks ?? []).map((t, i) => (
                    <li key={i}>
                      <div>
                        <strong style={{ fontSize: '1.15rem' }}>{t.title}</strong>
                        <span style={{ display: 'block', fontStyle: 'italic', color: 'var(--ink-faded)' }}>
                          {t.artist}
                          {t.note ? ` — ${t.note}` : ''}
                        </span>
                      </div>
                      {t.url && (
                        <a href={t.url} target="_blank" rel="noopener noreferrer">
                          Listen →
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {currentGift.type === 'physical_gift' && (
                <div className="gift-body-prose">
                  {currentGift.body && <p style={{ marginTop: 0 }}>{currentGift.body}</p>}
                  {currentGift.deliveryNote && (
                    <p style={{ marginBottom: 0, fontStyle: 'italic', color: 'var(--wax-crimson)' }}>
                      {currentGift.deliveryNote}
                    </p>
                  )}
                </div>
              )}

              {currentGift.type === 'mystery' && (
                <div style={{ margin: '14px 0' }}>
                  {!mysteryRevealed[currentGift.id] ? (
                    <>
                      <p className="gift-body-prose" style={{ fontStyle: 'italic' }}>
                        {currentGift.mysteryClue || 'A secret tucked carefully beneath the ribbon...'}
                      </p>
                      <button
                        type="button"
                        className="ink-action-btn primary"
                        onClick={() => {
                          onChimeSound();
                          setMysteryRevealed((prev) => ({ ...prev, [currentGift.id]: true }));
                        }}
                      >
                        Reveal the mystery ✦
                      </button>
                    </>
                  ) : (
                    <div className="gift-body-prose">{currentGift.body}</div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="gift-reveal-desc">A warm Christmas wish is waiting in your letter.</p>
          )}

          <div className="parchment-actions" style={{ marginTop: 26 }}>
            {gifts.length > 1 && giftIndex > 0 && (
              <button
                type="button"
                className="ink-action-btn"
                onClick={() => {
                  onPaperSound();
                  setGiftIndex((i) => i - 1);
                }}
              >
                ← Previous parcel
              </button>
            )}
            {gifts.length > 1 && giftIndex < gifts.length - 1 ? (
              <button
                type="button"
                className="ink-action-btn primary"
                onClick={() => {
                  onPaperSound();
                  setGiftIndex((i) => i + 1);
                }}
              >
                Open next parcel →
              </button>
            ) : (
              <button
                type="button"
                className="ink-action-btn primary"
                onClick={() => {
                  onPaperSound();
                  onContinueToLetter();
                }}
              >
                Read your letter →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
