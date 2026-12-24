import React, { Suspense, useRef, useState } from 'react';
import gsap from 'gsap';
import type { SocialGift, WrappingStyle } from '../types/recipient';
import { formatFileSize } from './GiftAssetUploader';

const BlindBox3DStage = React.lazy(() => import('./BlindBox3DStage'));

interface GiftRevealOverlayProps {
  gift: SocialGift;
  recipientDisplayName: string;
  reducedMotion: boolean;
  onUnwrapSound: () => void;
  onChimeSound: () => void;
  onPaperSound: () => void;
  onFirstOpened: () => void;
  onBlindBoxUnboxed?: (figureId: string) => void;
  onBackToTree: () => void;
  onReadMessage?: () => void;
}

function getGiftTypeLabel(type: SocialGift['giftType']): string {
  switch (type) {
    case 'letter':
      return 'A Written Keepsake';
    case 'photo':
      return 'A Photograph';
    case 'photo_album':
      return 'Photographs & Memories';
    case 'video':
      return 'A Video Greeting';
    case 'audio':
      return 'A Voice Recording';
    case 'digital_code':
      return 'A Secret Voucher';
    case 'external_link':
      return 'A Doorway Elsewhere';
    case 'playlist':
      return 'Songs for Winter';
    case 'physical_gift':
      return 'Waiting Beyond the Snow';
    case 'mystery':
      return 'A Mystery Message';
    case 'file':
      return 'A Personal Keepsake';
    case 'blind_box':
      return '3D Blind Box Collectible';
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
          <path d="M14 4 L15.6 10.4 L22 12 L15.6 13.6 L14 20 L12.4 13.6 L6 12 L12.4 10.4 Z" fill="rgba(240,235,223,0.24)" />
        </pattern>
        <pattern id="pat-stripes" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="7" height="22" fill="rgba(240,235,223,0.16)" />
        </pattern>
        <pattern id="pat-snowflake" width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="16" cy="16" r="2.2" fill="rgba(240,235,223,0.3)" />
          <path d="M16 9 V23 M9 16 H23" stroke="rgba(240,235,223,0.22)" strokeWidth="1.2" />
        </pattern>
      </defs>

      <ellipse cx="120" cy="216" rx="86" ry="14" fill="rgba(12,8,6,0.44)" />
      <ellipse ref={glowRef} cx="120" cy="108" rx="68" ry="26" fill="#FFE7AE" opacity="0" />

      <g>
        <rect x="44" y="102" width="152" height="108" rx="2" fill={paperColor} stroke="rgba(26,16,10,0.42)" strokeWidth="3" />
        {pattern === 'stars' && <rect x="44" y="102" width="152" height="108" fill="url(#pat-stars)" />}
        {pattern === 'stripes' && <rect x="44" y="102" width="152" height="108" fill="url(#pat-stripes)" />}
        {pattern === 'snowflake' && <rect x="44" y="102" width="152" height="108" fill="url(#pat-snowflake)" />}
        <rect x="44" y="102" width="34" height="108" fill="rgba(255,248,230,0.08)" />
        <rect x="166" y="102" width="30" height="108" fill="rgba(16,12,10,0.18)" />
        <rect x="108" y="102" width="24" height="108" fill={ribbonColor} />
        <rect x="108" y="102" width="6" height="108" fill="rgba(255,250,235,0.22)" />
        {pattern === 'twine' && <path d="M44 156 H196 M44 162 H196" stroke="#CBB087" strokeWidth="3" strokeDasharray="5 3" />}
      </g>

      <g ref={lidRef} style={{ transformOrigin: '120px 104px' }}>
        <rect x="34" y="76" width="172" height="34" rx="2" fill={paperColor} stroke="rgba(26,16,10,0.42)" strokeWidth="3" />
        {pattern === 'stars' && <rect x="34" y="76" width="172" height="34" fill="url(#pat-stars)" />}
        {pattern === 'stripes' && <rect x="34" y="76" width="172" height="34" fill="url(#pat-stripes)" />}
        {pattern === 'snowflake' && <rect x="34" y="76" width="172" height="34" fill="url(#pat-snowflake)" />}
        <rect x="34" y="100" width="172" height="10" fill="rgba(16,12,10,0.2)" />
        <rect x="108" y="76" width="24" height="34" fill={ribbonColor} />

        <g ref={ribbonRef} style={{ transformOrigin: '120px 76px' }}>
          <path d="M120 78 C 88 32, 48 56, 82 78 Z" fill={ribbonColor} stroke="rgba(26,16,10,0.24)" strokeWidth="2" />
          <path d="M120 78 C 152 32, 192 56, 158 78 Z" fill={ribbonColor} stroke="rgba(26,16,10,0.24)" strokeWidth="2" />
          <ellipse cx="120" cy="76" rx="13" ry="10" fill={ribbonColor} stroke="rgba(26,16,10,0.24)" strokeWidth="2" />
        </g>
      </g>
    </svg>
  );
};

export const GiftRevealOverlay: React.FC<GiftRevealOverlayProps> = ({
  gift,
  recipientDisplayName,
  reducedMotion,
  onUnwrapSound,
  onChimeSound,
  onPaperSound,
  onFirstOpened,
  onBlindBoxUnboxed,
  onBackToTree,
  onReadMessage,
}) => {
  const alreadyOpened = Boolean(gift.openedAt);
  const isBlindBox = gift.giftType === 'blind_box';
  const [unwrapped, setUnwrapped] = useState(alreadyOpened || isBlindBox);
  const [unwrapping, setUnwrapping] = useState(false);
  const [mysteryRevealed, setMysteryRevealed] = useState(alreadyOpened);
  const [copiedCode, setCopiedCode] = useState(false);

  const lidRef = useRef<SVGGElement>(null);
  const ribbonRef = useRef<SVGGElement>(null);
  const glowRef = useRef<SVGEllipseElement>(null);
  const boxWrapRef = useRef<HTMLButtonElement>(null);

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
      }, 260);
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
    tl.to(ribbonRef.current, { y: -28, scale: 1.18, opacity: 0, duration: 0.42, ease: 'power2.out' })
      .to(boxWrapRef.current, { scale: 1.06, duration: 0.24, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0.08)
      .to(lidRef.current, { y: -88, x: 26, rotation: 16, opacity: 0, duration: 0.68, ease: 'power3.out' }, 0.26)
      .to(glowRef.current, { opacity: 1, scaleX: 1.6, scaleY: 2.2, transformOrigin: 'center', duration: 0.6, ease: 'power2.out' }, 0.3)
      .to(boxWrapRef.current, { opacity: 0, scale: 1.14, duration: 0.44, ease: 'power2.in' }, 0.8);
  };

  const imageAssets = gift.assets.filter((a) => a.assetType === 'image');
  const videoAssets = gift.assets.filter((a) => a.assetType === 'video');
  const audioAssets = gift.assets.filter((a) => a.assetType === 'audio');
  const fileAssets = gift.assets.filter((a) => a.assetType === 'document' || a.assetType === 'file');

  const photos = [
    ...imageAssets.map((a) => ({ url: a.signedUrl || a.storagePath, caption: a.caption })),
    ...(gift.payload.photos ?? []).filter(
      (p) => !imageAssets.some((a) => (a.signedUrl || a.storagePath) === p.url),
    ),
  ];

  const legacyVideoUrl =
    gift.giftType === 'video' &&
    gift.payload.mediaUrl &&
    !videoAssets.some((a) => (a.signedUrl || a.storagePath) === gift.payload.mediaUrl)
      ? gift.payload.mediaUrl
      : null;

  const legacyAudioUrl =
    gift.giftType === 'audio' &&
    gift.payload.mediaUrl &&
    !audioAssets.some((a) => (a.signedUrl || a.storagePath) === gift.payload.mediaUrl)
      ? gift.payload.mediaUrl
      : null;

  return (
    <div className="gift-stage-overlay" role="dialog" aria-label={gift.title}>
      {!unwrapped ? (
        <>
          <p className="gift-prompt-title">
            Go ahead. It&apos;s yours. <span style={{ color: 'var(--warm-cabin-light)' }}>— From {gift.senderName}</span>
          </p>
          <button
            ref={boxWrapRef}
            type="button"
            className="gift-box-btn"
            onClick={triggerUnwrap}
            disabled={unwrapping}
            aria-label={`Unwrap ${gift.title}`}
          >
            <span className="gift-halo" aria-hidden="true" />
            <span className="gift-sparkle" style={{ top: 18, left: 32, animationDelay: '0s' }} aria-hidden="true" />
            <span className="gift-sparkle" style={{ top: 54, right: 16, animationDelay: '1.1s', width: 6, height: 6 }} aria-hidden="true" />
            <span className="gift-sparkle" style={{ bottom: 68, left: 10, animationDelay: '2.2s', width: 7, height: 7 }} aria-hidden="true" />
            <GiftBoxSvg wrapping={gift.wrapping} lidRef={lidRef} ribbonRef={ribbonRef} glowRef={glowRef} />
            <span className="gift-tag">{recipientDisplayName}</span>
          </button>
          <p style={{ marginTop: 14, fontFamily: 'var(--font-pixel)', fontSize: '0.9rem', color: 'rgba(240,235,223,0.78)' }}>
            {unwrapping ? 'Unwrapping...' : 'Click or tap the ribbon to unwrap'}
          </p>
          <button type="button" className="ink-action-btn" style={{ marginTop: 12 }} onClick={onBackToTree}>
            ← Back to tree
          </button>
        </>
      ) : (
        <div className="parchment-surface gift-reveal-card">
          <div className="gift-reveal-kicker">
            {getGiftTypeLabel(gift.giftType)} · From {gift.senderName}
          </div>
          <h2 className="gift-reveal-title">{gift.title}</h2>
          {gift.description && <p className="gift-reveal-desc">{gift.description}</p>}

          {gift.giftType === 'blind_box' && (
            <Suspense
              fallback={
                <div className="blindbox-loading">
                  Preparing your 3D blind box on the workbench...
                </div>
              }
            >
              <BlindBox3DStage
                seriesId={gift.payload.blindBoxSeries}
                fixedFigureId={gift.payload.blindBoxFigureId}
                persistedFigureId={gift.payload.unboxedFigureId}
                reducedMotion={reducedMotion}
                onShakeSound={onPaperSound}
                onOpenBoxSound={onUnwrapSound}
                onRevealSound={onChimeSound}
                onFigureUnboxed={(figureId) => {
                  if (onBlindBoxUnboxed) {
                    onBlindBoxUnboxed(figureId);
                  } else if (!alreadyOpened) {
                    onFirstOpened();
                  }
                }}
              />
            </Suspense>
          )}

          {(gift.giftType === 'letter' || gift.giftType === 'physical_gift') && gift.payload.body && (
            <div className="gift-body-prose">{gift.payload.body}</div>
          )}

          {gift.giftType === 'physical_gift' && gift.payload.deliveryNote && (
            <p style={{ fontStyle: 'italic', color: 'var(--wax-crimson)', margin: '8px 0' }}>{gift.payload.deliveryNote}</p>
          )}

          {photos.length > 0 && (
            <div className="gift-album-grid">
              {photos.map((p, idx) => (
                <figure key={idx} className="gift-polaroid">
                  <img src={p.url} alt={p.caption ?? `Memory ${idx + 1}`} />
                  {p.caption && <figcaption>{p.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}

          {(videoAssets.length > 0 || legacyVideoUrl) && (
            <div className="gift-attachment-stack">
              {videoAssets.map((v, idx) => {
                const url = v.signedUrl || v.storagePath;
                const name = v.fileName || `Video ${idx + 1}`;
                return (
                  <div key={`${url}-${idx}`} className="gift-video-block">
                    <video className="gift-media-frame" controls playsInline src={url}>
                      Your browser does not support video playback.
                    </video>
                    <div className="gift-attachment-meta">
                      <span>{v.caption || name}</span>
                      <a href={url} download={name} target="_blank" rel="noopener noreferrer">
                        Download
                      </a>
                    </div>
                  </div>
                );
              })}
              {legacyVideoUrl && (
                <video className="gift-media-frame" controls playsInline src={legacyVideoUrl}>
                  Your browser does not support video playback.
                </video>
              )}
            </div>
          )}

          {(audioAssets.length > 0 || legacyAudioUrl) && (
            <div className="gift-attachment-stack">
              {audioAssets.map((a, idx) => {
                const url = a.signedUrl || a.storagePath;
                const name = a.fileName || `Audio ${idx + 1}`;
                return (
                  <div key={`${url}-${idx}`} className="gift-audio-block">
                    <div className="gift-attachment-meta" style={{ marginBottom: 4 }}>
                      <span>{a.caption || name}</span>
                      <a href={url} download={name} target="_blank" rel="noopener noreferrer">
                        Download
                      </a>
                    </div>
                    <audio controls style={{ width: '100%' }} src={url}>
                      Your browser does not support audio playback.
                    </audio>
                  </div>
                );
              })}
              {legacyAudioUrl && (
                <audio controls style={{ width: '100%' }} src={legacyAudioUrl}>
                  Your browser does not support audio playback.
                </audio>
              )}
            </div>
          )}

          {fileAssets.length > 0 && (
            <div className="gift-attachment-stack">
              {fileAssets.map((f, idx) => {
                const url = f.signedUrl || f.storagePath;
                const name = f.fileName || f.storagePath.split('/').pop() || `Attachment ${idx + 1}`;
                const isPdf = f.mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf');
                const sizeText = formatFileSize(f.sizeBytes);
                if (isPdf) {
                  return (
                    <div key={`${url}-${idx}`} className="gift-pdf-block">
                      <iframe className="gift-pdf-frame" src={url} title={name} />
                      <div className="gift-file-card">
                        <span className="gift-file-badge">PDF</span>
                        <div className="gift-file-info">
                          <strong>{name}</strong>
                          <span>
                            {f.caption ? `${f.caption} · ` : ''}
                            {sizeText || 'Document'}
                          </span>
                        </div>
                        <div className="gift-file-actions">
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            Open
                          </a>
                          <a href={url} download={name}>
                            Download
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={`${url}-${idx}`} className="gift-file-card">
                    <span className="gift-file-badge">
                      {f.assetType === 'document' ? 'DOC' : 'FILE'}
                    </span>
                    <div className="gift-file-info">
                      <strong>{name}</strong>
                      <span>
                        {f.caption ? `${f.caption} · ` : ''}
                        {sizeText || 'Attached keepsake'}
                      </span>
                    </div>
                    <div className="gift-file-actions">
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        Open
                      </a>
                      <a href={url} download={name}>
                        Download
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {gift.giftType === 'digital_code' && (
            <div className="gift-code-slip">
              <div className="gift-code-value">{gift.payload.code ?? 'XXXX-XXXX'}</div>
              {gift.payload.codeInstructions && (
                <p style={{ margin: '10px 0 6px', fontSize: '1.05rem', color: 'var(--ink-soft)' }}>
                  {gift.payload.codeInstructions}
                </p>
              )}
              <button
                type="button"
                className="ink-action-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(gift.payload.code ?? '').catch(() => undefined);
                  setCopiedCode(true);
                  onPaperSound();
                }}
              >
                {copiedCode ? 'Copied ✦' : 'Copy code'}
              </button>
            </div>
          )}

          {gift.giftType === 'external_link' && gift.payload.externalUrl && (
            <div>
              <a
                href={gift.payload.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gift-external-link"
              >
                {gift.payload.externalLabel || 'Open your surprise →'}
              </a>
            </div>
          )}

          {gift.giftType === 'playlist' && (
            <ul className="gift-playlist-list">
              {(gift.payload.tracks ?? []).map((t, i) => (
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

          {gift.giftType === 'mystery' && (
            <div style={{ margin: '14px 0' }}>
              {!mysteryRevealed ? (
                <>
                  <p className="gift-body-prose" style={{ fontStyle: 'italic' }}>
                    {gift.payload.mysteryClue || 'A secret tucked carefully beneath the ribbon...'}
                  </p>
                  <button
                    type="button"
                    className="ink-action-btn primary"
                    onClick={() => {
                      onChimeSound();
                      setMysteryRevealed(true);
                    }}
                  >
                    Reveal the mystery ✦
                  </button>
                </>
              ) : (
                <div className="gift-body-prose">{gift.payload.body}</div>
              )}
            </div>
          )}

          {gift.message && (
            <div className="gift-body-prose" style={{ marginTop: 18 }}>
              <em style={{ display: 'block', fontSize: '0.92rem', color: 'var(--ink-faded)', marginBottom: 6 }}>
                Personal note from {gift.senderName}:
              </em>
              {gift.message}
            </div>
          )}

          <div className="parchment-actions" style={{ marginTop: 24 }}>
            <button type="button" className="ink-action-btn" onClick={onBackToTree}>
              ← Back to tree
            </button>
            {onReadMessage && (
              <button
                type="button"
                className="ink-action-btn primary"
                onClick={() => {
                  onPaperSound();
                  onReadMessage();
                }}
              >
                Read full letter →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
