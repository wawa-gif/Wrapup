import React, { useRef, useState } from 'react';
import { uploadGiftMedia } from '../services/recipientApi';
import type { GiftAsset } from '../types/recipient';

interface GiftAssetUploaderProps {
  assets: GiftAsset[];
  onChange: (next: GiftAsset[]) => void;
  adminOverride?: boolean;
  compact?: boolean;
  label?: string;
  onImportLetterText?: (text: string, fileName: string) => void;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function badgeForAsset(asset: GiftAsset): string {
  const lower = (asset.fileName || asset.storagePath || '').toLowerCase();
  if (asset.mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'PDF';
  if (asset.assetType === 'document') return 'LETTER';
  if (asset.assetType === 'video') return 'VIDEO';
  if (asset.assetType === 'audio') return 'AUDIO';
  if (asset.assetType === 'image') return 'PHOTO';
  const dot = lower.lastIndexOf('.');
  if (dot >= 0 && lower.length - dot <= 5) return lower.slice(dot + 1).toUpperCase();
  return 'FILE';
}

export const GiftAssetUploader: React.FC<GiftAssetUploaderProps> = ({
  assets,
  onChange,
  adminOverride = false,
  compact = false,
  label = 'Attach Personal Files (letters, PDFs, videos, voice notes, photos, or anything else)',
  onImportLetterText,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const letterInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setError(null);
    let next = [...assets];

    for (const file of files) {
      setUploadingName(file.name);
      setProgress(0);
      try {
        const uploaded = await uploadGiftMedia(file, adminOverride, (pct) => setProgress(pct));
        next = [...next, { ...uploaded, displayOrder: next.length }];
        onChange(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : `Could not upload ${file.name}.`);
      }
    }

    setUploadingName(null);
    setProgress(0);
  };

  const handleImportLetter = async (file: File) => {
    if (!onImportLetterText) return;
    setError(null);
    try {
      const text = await file.text();
      if (!text.trim()) {
        setError('That text file appears to be empty.');
        return;
      }
      onImportLetterText(text, file.name);
    } catch {
      setError('Could not read that text file.');
    }
  };

  return (
    <div className={`asset-uploader ${compact ? 'compact' : ''}`}>
      <div className="asset-uploader-head">
        <span className="asset-uploader-label">{label}</span>
        {onImportLetterText && (
          <button
            type="button"
            className="asset-mini-btn"
            onClick={() => letterInputRef.current?.click()}
          >
            Import .txt / .md into letter
          </button>
        )}
      </div>

      {onImportLetterText && (
        <input
          ref={letterInputRef}
          type="file"
          hidden
          accept=".txt,.md,text/plain,text/markdown"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImportLetter(f);
            e.target.value = '';
          }}
        />
      )}

      <div
        className={`asset-dropzone ${dragging ? 'dragging' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length > 0) void handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              void handleFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
        <span className="asset-dropzone-title">
          {uploadingName ? `Uploading ${uploadingName}... ${progress}%` : 'Drop files here or click to browse'}
        </span>
        <span className="asset-dropzone-hint">
          Letters &amp; PDFs (25 MB) · Videos MP4/MOV/WebM (100 MB) · Audio (40 MB) · Photos (25 MB) · Other files (50 MB)
        </span>
      </div>

      {uploadingName && (
        <div className="asset-progress-track" aria-label={`Upload progress ${progress}%`}>
          <div className="asset-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      {error && <p className="asset-error">{error}</p>}

      {assets.length > 0 && (
        <div className="asset-list">
          {assets.map((asset, idx) => {
            const url = asset.signedUrl || asset.storagePath;
            const displayName = asset.fileName || asset.storagePath.split('/').pop() || `Attachment ${idx + 1}`;
            const sizeText = formatFileSize(asset.sizeBytes);
            return (
              <div key={`${asset.storagePath}-${idx}`} className="asset-item">
                <div className="asset-preview">
                  {asset.assetType === 'image' && url ? (
                    <img src={url} alt={asset.caption || displayName} />
                  ) : asset.assetType === 'video' && url ? (
                    <video src={url} muted playsInline preload="metadata" />
                  ) : (
                    <span className="asset-badge">{badgeForAsset(asset)}</span>
                  )}
                </div>

                <div className="asset-meta">
                  <div className="asset-name-row">
                    <span className="asset-name" title={displayName}>
                      {displayName}
                    </span>
                    {sizeText && <span className="asset-size">{sizeText}</span>}
                  </div>
                  {asset.assetType === 'audio' && url && (
                    <audio controls src={url} style={{ width: '100%', height: 30, marginTop: 4 }} />
                  )}
                  <input
                    className="asset-caption-input"
                    value={asset.caption ?? ''}
                    placeholder="Optional caption or note..."
                    onChange={(e) => {
                      const next = [...assets];
                      next[idx] = { ...asset, caption: e.target.value };
                      onChange(next);
                    }}
                  />
                </div>

                <button
                  type="button"
                  className="asset-remove-btn"
                  aria-label={`Remove ${displayName}`}
                  onClick={() => onChange(assets.filter((_, i) => i !== idx))}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
