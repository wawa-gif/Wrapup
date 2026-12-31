import type { DialogueLine, NarrativeState } from '../types/narrative';
import type { PublicRecipientPayload } from '../types/recipient';

export const NARRATIVE_TRANSITIONS: Record<NarrativeState, NarrativeState[]> = {
  MAIN_MENU: ['WALKING', 'MY_GIFTS', 'PERSONALIZED_DIALOGUE', 'SEND_GIFT_INTRO', 'DOOR_OPENING'],
  WALKING: ['CABIN_ARRIVAL', 'MAIN_MENU'],
  CABIN_ARRIVAL: ['DOOR_OPENING', 'CABIN_INTERIOR', 'MAIN_MENU'],
  DOOR_OPENING: ['PEEKING_INSIDE', 'CABIN_INTERIOR', 'MAIN_MENU'],
  PEEKING_INSIDE: ['SANTA_REVEAL', 'CABIN_INTERIOR', 'MAIN_MENU'],
  SANTA_REVEAL: ['SANTA_NOTICES_PLAYER', 'CABIN_INTERIOR', 'MAIN_MENU'],
  SANTA_NOTICES_PLAYER: ['PLAYER_INVITED_INSIDE', 'CABIN_INTERIOR', 'MAIN_MENU'],
  PLAYER_INVITED_INSIDE: ['CABIN_INTERIOR', 'MAIN_MENU'],
  CABIN_INTERIOR: ['SANTA_DIALOGUE', 'SEND_GIFT_INTRO', 'MAIN_MENU'],
  SANTA_DIALOGUE: ['NAME_INPUT', 'GIFT_TREE', 'PERSONALIZED_DIALOGUE', 'DOOR_OPENING', 'MAIN_MENU'],
  SEND_GIFT_INTRO: ['SEND_GIFT_FLOW', 'MAIN_MENU'],
  SEND_GIFT_FLOW: ['MAIN_MENU', 'SEND_GIFT_INTRO'],
  MY_GIFTS: ['GIFT_REVEAL', 'LETTER', 'SEND_GIFT_FLOW', 'MAIN_MENU'],
  NAME_INPUT: ['RECIPIENT_VERIFICATION', 'MAIN_MENU'],
  RECIPIENT_VERIFICATION: ['NAME_INPUT', 'PERSONALIZED_DIALOGUE', 'MAIN_MENU'],
  PERSONALIZED_DIALOGUE: ['GIFT_TREE', 'GIFT_REVEAL', 'LETTER', 'ENDING', 'MAIN_MENU'],
  GIFT_TREE: ['GIFT_REVEAL', 'LETTER', 'ENDING', 'MAIN_MENU'],
  GIFT_REVEAL: ['GIFT_TREE', 'LETTER', 'MY_GIFTS', 'ENDING', 'MAIN_MENU'],
  LETTER: ['GIFT_TREE', 'GIFT_REVEAL', 'MY_GIFTS', 'ENDING', 'MAIN_MENU'],
  ENDING: ['GIFT_TREE', 'GIFT_REVEAL', 'LETTER', 'MY_GIFTS', 'DOOR_OPENING', 'MAIN_MENU'],
};

export function canTransition(from: NarrativeState, to: NarrativeState): boolean {
  return NARRATIVE_TRANSITIONS[from].includes(to);
}

export const ARRIVAL_LINE: DialogueLine = {
  speaker: 'Santa',
  text: 'Oh? A visitor at this hour?',
  expression: 'surprised',
  variant: 'muffled',
};

export const CUTSCENE_SANTA_NOTICES_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: 'Oh?', expression: 'surprised' },
  { speaker: 'Santa', text: 'I thought I heard someone outside.', expression: 'warm' },
];

export const CUTSCENE_INVITATION_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: "Don't be shy, little traveler.", expression: 'fond' },
  { speaker: 'Santa', text: "Come in. It's much warmer in here.", expression: 'delighted' },
];

export const SANTA_INTRO_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: 'Ho, ho, ho! Happy New Year! Come in, come in.', expression: 'delighted' },
  { speaker: 'Santa', text: "You must be freezing out there on New Year's night.", expression: 'warm' },
  { speaker: 'Santa', text: "I wasn't expecting another visitor after midnight.", expression: 'thinking' },
  { speaker: 'Santa', text: "Although... folks have been leaving quite a few special New Year's presents with me.", expression: 'fond' },
  { speaker: 'Santa', text: 'Tell me, little traveler.', expression: 'warm' },
  { speaker: 'Santa', text: 'What is your name?', expression: 'warm' },
];

export const SEND_GIFT_INTRO_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: 'Ho, ho, ho! Happy New Year, visitor!', expression: 'delighted' },
  { speaker: 'Santa', text: "Oh? You're not here to receive a present?", expression: 'surprised' },
  { speaker: 'Santa', text: "You're here to leave a New Year's gift for someone else?", expression: 'fond' },
  { speaker: 'Santa', text: 'How wonderful.', expression: 'delighted' },
  { speaker: 'Santa', text: 'Tell me, who is this special person?', expression: 'warm' },
];

export const SEND_GIFT_FAREWELL_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: "Wonderful! I'll make sure this reaches the right person.", expression: 'delighted', sfx: 'magic_chime' },
  { speaker: 'Santa', text: 'Thank you for starting the New Year with a little magic.', expression: 'fond' },
];

export const UNKNOWN_VISITOR_LINES: DialogueLine[] = [
  { speaker: 'Santa', text: "Hmm... I can't seem to find that name on my list.", expression: 'checking_list', sfx: 'paper_rustle' },
  { speaker: 'Santa', text: 'Perhaps you go by another name — or have a private invitation link?', expression: 'thinking' },
];

export const AMBIGUOUS_NAME_LINES: DialogueLine[] = [
  {
    speaker: 'Santa',
    text: 'Oh my — there are a couple of folks sharing that name on my ledger.',
    expression: 'checking_list',
    sfx: 'paper_rustle',
  },
  {
    speaker: 'Santa',
    text: 'Could you sign in or share your private invitation code so I hand you the right parcel?',
    expression: 'thinking',
  },
];

export const VERIFY_IDENTITY_LINE = (displayName: string, isClaimed: boolean): DialogueLine => ({
  speaker: 'Santa',
  text: isClaimed
    ? `Ah, ${displayName}! I do keep your parcels tucked safe under lock and key. Could you verify your account before I bring them out?`
    : `Ah, ${displayName}! I see your name in the ledger — please share your private invitation link or sign in to prove it's really you.`,
  expression: 'checking_list',
  sfx: 'paper_rustle',
});

export function buildPersonalizedLines(recipient: PublicRecipientPayload): DialogueLine[] {
  const name = recipient.displayName;
  const count = recipient.gifts.length;

  if (recipient.santaDialogue && recipient.santaDialogue.length > 0) {
    return recipient.santaDialogue.map((line, i) => ({
      speaker: 'Santa',
      text: line.text.replace(/\[Name\]/gi, name),
      expression: line.expression ?? (i === 0 ? 'delighted' : i === 2 ? 'searching' : 'warm'),
      sfx: i === 2 ? 'paper_rustle' : undefined,
    }));
  }

  if (count === 0) {
    return [
      { speaker: 'Santa', text: `Ah, ${name}! I remember you.`, expression: 'delighted' },
      { speaker: 'Santa', text: "It looks like the shelf under your name is quiet for now — no parcels left just yet.", expression: 'checking_list', sfx: 'paper_rustle' },
      { speaker: 'Santa', text: 'Feel free to warm up by the fire, or even leave a gift for someone else tonight.', expression: 'fond' },
    ];
  }

  if (count > 1) {
    return [
      { speaker: 'Santa', text: `Ah, ${name}! I remember you.`, expression: 'delighted' },
      { speaker: 'Santa', text: "It seems you've been quite popular this New Year!", expression: 'fond' },
      {
        speaker: 'Santa',
        text: `There are ${count} presents here with your name on them!`,
        expression: 'searching',
        sfx: 'magic_chime',
      },
    ];
  }

  return [
    { speaker: 'Santa', text: `Ah, ${name}!`, expression: 'delighted' },
    { speaker: 'Santa', text: 'Of course! I remember seeing your name on my list.', expression: 'checking_list', sfx: 'paper_rustle' },
    { speaker: 'Santa', text: 'Give me a moment...', expression: 'searching' },
    { speaker: 'Santa', text: 'Someone wanted to make sure you started the New Year with something special.', expression: 'fond' },
    { speaker: 'Santa', text: 'I believe this belongs to you.', expression: 'warm', sfx: 'magic_chime' },
  ];
}

export function buildFarewellLines(): DialogueLine[] {
  return [
    { speaker: 'Santa', text: "Well, I suppose it's time for you to head home.", expression: 'fond' },
    { speaker: 'Santa', text: "Remember, the best gifts aren't always the ones wrapped in paper.", expression: 'warm' },
    { speaker: 'Santa', text: 'Take care of yourself in the year ahead, little traveler.', expression: 'fond' },
    { speaker: 'Santa', text: 'And Happy New Year!', expression: 'delighted' },
  ];
}

export function buildGenericRecipient(enteredName: string): PublicRecipientPayload {
  const safeName = enteredName.trim() || 'Traveler';
  return {
    id: 'generic-traveler',
    displayName: safeName,
    fullName: safeName,
    isGenericFallback: true,
    santaDialogue: [
      { text: `Well then, ${safeName}, even if no private parcel is waiting on my shelf tonight...`, expression: 'warm' },
      { text: "No traveler leaves my cabin empty-handed on New Year's night.", expression: 'delighted' },
      { text: 'Here is a small keepsake from the midnight firelight.', expression: 'fond' },
    ],
    gifts: [
      {
        id: 'generic-wish',
        senderId: null,
        senderName: 'Santa',
        recipientId: 'generic-traveler',
        title: "A New Year's Blessing",
        description: "A small keepsake from Santa's midnight fireplace for every wandering soul.",
        message:
          'May 2027 bring you warmth when the nights run long, gentle company when you need it most, and small moments worth keeping all year through.',
        giftType: 'letter',
        payload: {
          body: 'May 2027 bring you warmth when the nights run long, gentle company when you need it most, and small moments worth keeping all year through.',
        },
        assets: [],
        wrapping: { paperColor: '#273D66', ribbonColor: '#E8BA7C', tagColor: '#F0EBDF', pattern: 'stars' },
        isAnonymous: false,
        status: 'wrapped',
        deliveryDate: null,
        createdAt: new Date().toISOString(),
        openedAt: null,
      },
    ],
    letter: {
      greeting: `Dear ${safeName},`,
      paragraphs: [
        'Thank you for wandering through the midnight snow tonight and knocking on the cabin door.',
        'The turning of a new year has always belonged to anyone willing to pause, watch the fireworks drift across the sky, and look up at the stars.',
        'May 2027 be calm, bright, and full of quiet kindness.',
      ],
      signature: 'Warmly, Santa',
      dateLabel: "New Year's 2027",
    },
  };
}
