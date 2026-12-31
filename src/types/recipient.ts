import type { SantaExpression } from './narrative';

export type GiftType =
  | 'letter'
  | 'photo'
  | 'photo_album'
  | 'video'
  | 'audio'
  | 'playlist'
  | 'digital_code'
  | 'external_link'
  | 'physical_gift'
  | 'mystery'
  | 'file'
  | 'blind_box';

export type BlindBoxSeriesId =
  | 'hirono_in_between'
  | 'fuggler_alley_cat'
  | 'fuggler_classic'
  | 'mini_cars'
  | 'car_keys'
  | 'labubu'
  | 'popmarts'
  | 'actual_cars'
  | 'anime'
  | 'nyota_where_moments_meet';

export type WrappingPattern = 'solid' | 'stars' | 'stripes' | 'snowflake' | 'twine';

export interface WrappingStyle {
  paperColor: string;
  ribbonColor: string;
  tagColor: string;
  pattern: WrappingPattern;
}

export interface PersonalizedDialogueLine {
  text: string;
  expression?: SantaExpression;
}

export interface PhotoItem {
  url: string;
  caption?: string;
}

export interface PlaylistTrack {
  title: string;
  artist: string;
  url?: string;
  note?: string;
}

export interface GiftAsset {
  id?: string;
  assetType: 'image' | 'video' | 'audio' | 'document' | 'file';
  storagePath: string;
  signedUrl?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  caption?: string;
  displayOrder: number;
}

export interface GiftPayloadData {
  body?: string;
  code?: string;
  codeInstructions?: string;
  externalUrl?: string;
  externalLabel?: string;
  tracks?: PlaylistTrack[];
  mysteryClue?: string;
  deliveryNote?: string;
  photos?: PhotoItem[];
  mediaUrl?: string;
  blindBoxSeries?: BlindBoxSeriesId;
  blindBoxFigureId?: string;
  unboxedFigureId?: string;
}

/** Normalized social gift returned to verified recipients or senders. */
export interface SocialGift {
  id: string;
  senderId: string | null;
  senderName: string; // "A Secret Friend" when isAnonymous is true on recipient view
  recipientId: string;
  recipientDisplayName?: string;
  title: string;
  description: string;
  message: string;
  giftType: GiftType;
  payload: GiftPayloadData;
  assets: GiftAsset[];
  wrapping: WrappingStyle;
  isAnonymous: boolean;
  hasPin?: boolean;
  status: 'draft' | 'wrapped' | 'delivered' | 'opened';
  deliveryDate: string | null;
  isLockedByDate?: boolean;
  createdAt: string;
  openedAt: string | null;
  /** Optional shareable invite token (visible only to sender/admin) */
  inviteToken?: string;
}

export interface Profile {
  id: string;
  authUserId: string | null;
  username: string | null;
  displayName: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  aliases: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChristmasLetter {
  greeting: string;
  paragraphs: string[];
  photos?: PhotoItem[];
  signature: string;
  dateLabel?: string;
}

/** Legacy-friendly payload bundled around a verified recipient profile + all their gifts. */
export interface PublicRecipientPayload {
  id: string;
  displayName: string;
  fullName: string;
  isGenericFallback?: boolean;
  isClaimed?: boolean;
  canClaimProfile?: boolean;
  accessToken?: string;
  inviteToken?: string;
  santaDialogue: PersonalizedDialogueLine[];
  gifts: SocialGift[];
  letter: ChristmasLetter;
}

export interface RecipientMessage {
  id: string;
  recipientId: string | null;
  senderName: string;
  message: string;
  createdAt: string;
}

export type VerifyRecipientResponse =
  | { found: false; rateLimited?: boolean; message?: string }
  | { found: true; ambiguous: true; message: string }
  | { found: true; requiresVerification: true; displayName: string; isClaimed: boolean; hasPin: boolean; pinError?: boolean }
  | { found: true; requiresVerification: false; recipient: PublicRecipientPayload };

export interface AdminProfileSummary extends Profile {
  giftCount: number;
  openedCount: number;
  personalizedDialogue: PersonalizedDialogueLine[];
  gifts: SocialGift[];
  claimLinkToken?: string | null;
}

export interface SendGiftDraft {
  recipientMode: 'existing' | 'new';
  recipientProfileId?: string;
  recipientDisplayName: string;
  recipientAliases: string[];
  giftType: GiftType;
  title: string;
  description: string;
  message: string;
  payload: GiftPayloadData;
  assets: GiftAsset[];
  wrapping: WrappingStyle;
  isAnonymous: boolean;
  deliveryDate: string;
  pin: string;
}

export interface AuthSessionState {
  loading: boolean;
  mode: 'supabase' | 'local';
  authenticated: boolean;
  email: string | null;
  profile: Profile | null;
}
