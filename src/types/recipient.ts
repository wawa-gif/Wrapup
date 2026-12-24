import type { SantaExpression } from './narrative';

export type GiftType =
  | 'letter'
  | 'photo_album'
  | 'video'
  | 'audio'
  | 'digital_code'
  | 'external_link'
  | 'playlist'
  | 'physical_gift'
  | 'mystery';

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

export interface GiftItem {
  id: string;
  type: GiftType;
  title: string;
  description: string;
  /** Optional body text used by letter, physical_gift, or mystery reveals */
  body?: string;
  /** Single media URL for video or audio gifts */
  mediaUrl?: string;
  /** Photo album entries */
  photos?: PhotoItem[];
  /** Digital gift code or voucher */
  code?: string;
  codeInstructions?: string;
  /** External link destination */
  externalUrl?: string;
  externalLabel?: string;
  /** Playlist tracks */
  tracks?: PlaylistTrack[];
  /** Mystery clue shown before reveal */
  mysteryClue?: string;
  /** Physical gift hint / delivery note */
  deliveryNote?: string;
  /** Optional wrapping override for individual gifts */
  wrapping?: WrappingStyle;
}

export interface ChristmasLetter {
  greeting: string;
  paragraphs: string[];
  photos?: PhotoItem[];
  signature: string;
  dateLabel?: string;
}

/** Public recipient payload sent to the visitor ONLY after server-side lookup/PIN verification. */
export interface PublicRecipientPayload {
  id: string;
  displayName: string;
  fullName: string;
  isGenericFallback?: boolean;
  /** Signed session token used to authorize mark-opened and leave-message calls */
  accessToken?: string;
  santaDialogue: PersonalizedDialogueLine[];
  farewellDialogue?: PersonalizedDialogueLine[];
  wrapping: WrappingStyle;
  gifts: GiftItem[];
  letter: ChristmasLetter;
  giftOpened: boolean;
  openedAt: string | null;
}

/** Full admin record (never exposed to visitors or unauthenticated clients). */
export interface RecipientRecord {
  id: string;
  fullName: string;
  displayName: string;
  nicknames: string[];
  santaDialogue: PersonalizedDialogueLine[];
  farewellDialogue?: PersonalizedDialogueLine[];
  giftTitle: string;
  giftDescription: string;
  wrapping: WrappingStyle;
  gifts: GiftItem[];
  letter: ChristmasLetter;
  /** Optional plaintext PIN only when admin sets/updates it; stored hashed on server */
  pin?: string;
  hasPin?: boolean;
  /** Private link token for /?invite=<token> */
  inviteToken: string;
  giftOpened: boolean;
  openedAt: string | null;
  createdAt: string;
  updatedAt: string;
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
  | { found: true; requiresPin: true; displayName: string; pinError?: boolean }
  | { found: true; requiresPin: false; recipient: PublicRecipientPayload };
