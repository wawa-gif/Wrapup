import type { DialogueLine, NarrativeState } from '../types/narrative';
import type { PublicRecipientPayload } from '../types/recipient';

export const NARRATIVE_TRANSITIONS: Record<NarrativeState, NarrativeState[]> = {
  MAIN_MENU: ['WALKING', 'SANTA_INTRO', 'PERSONALIZED_DIALOGUE'],
  WALKING: ['ARRIVAL', 'MAIN_MENU'],
  ARRIVAL: ['ENTERING_CABIN', 'MAIN_MENU'],
  ENTERING_CABIN: ['SANTA_INTRO', 'MAIN_MENU'],
  SANTA_INTRO: ['NAME_INPUT', 'PERSONALIZED_DIALOGUE', 'MAIN_MENU'],
  NAME_INPUT: ['RECIPIENT_VERIFICATION', 'MAIN_MENU'],
  RECIPIENT_VERIFICATION: ['NAME_INPUT', 'PERSONALIZED_DIALOGUE', 'MAIN_MENU'],
  PERSONALIZED_DIALOGUE: ['GIFT_REVEAL', 'LETTER', 'ENDING', 'MAIN_MENU'],
  GIFT_REVEAL: ['LETTER', 'ENDING', 'MAIN_MENU'],
  LETTER: ['GIFT_REVEAL', 'ENDING', 'MAIN_MENU'],
  ENDING: ['GIFT_REVEAL', 'LETTER', 'MAIN_MENU'],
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

export const SANTA_INTRO_LINES: DialogueLine[] = [
  {
    speaker: 'Santa',
    text: 'Ho, ho, ho! Come in, come in.',
    expression: 'delighted',
  },
  {
    speaker: 'Santa',
    text: 'You must be freezing out there.',
    expression: 'warm',
  },
  {
    speaker: 'Santa',
    text: "I wasn't expecting another visitor tonight.",
    expression: 'thinking',
  },
  {
    speaker: 'Santa',
    text: 'Although... someone did leave a few special presents with me.',
    expression: 'fond',
  },
  {
    speaker: 'Santa',
    text: 'Tell me, little traveler.',
    expression: 'warm',
  },
  {
    speaker: 'Santa',
    text: 'What is your name?',
    expression: 'warm',
  },
];

export const UNKNOWN_VISITOR_LINES: DialogueLine[] = [
  {
    speaker: 'Santa',
    text: "Hmm... I can't seem to find that name on my list.",
    expression: 'checking_list',
    sfx: 'paper_rustle',
  },
  {
    speaker: 'Santa',
    text: 'Perhaps you go by another name?',
    expression: 'thinking',
  },
];

export const PIN_PROMPT_LINE = (displayName: string): DialogueLine => ({
  speaker: 'Santa',
  text: `Ah, ${displayName}! Before I reach behind the tree... there's a little seal on this parcel. Could you whisper the passcode left for you?`,
  expression: 'checking_list',
  sfx: 'paper_rustle',
});

export function buildPersonalizedLines(recipient: PublicRecipientPayload): DialogueLine[] {
  const name = recipient.displayName;
  if (recipient.santaDialogue && recipient.santaDialogue.length > 0) {
    return recipient.santaDialogue.map((line, i) => ({
      speaker: 'Santa',
      text: line.text.replace(/\[Name\]/gi, name),
      expression: line.expression ?? (i === 0 ? 'delighted' : i === 2 ? 'searching' : 'warm'),
      sfx: i === 2 ? 'paper_rustle' : undefined,
    }));
  }

  return [
    { speaker: 'Santa', text: `Ah, ${name}!`, expression: 'delighted' },
    { speaker: 'Santa', text: 'Of course! I remember seeing your name somewhere.', expression: 'checking_list', sfx: 'paper_rustle' },
    { speaker: 'Santa', text: 'Give me a moment...', expression: 'searching' },
    {
      speaker: 'Santa',
      text: 'Someone wanted to make sure you received something special this Christmas.',
      expression: 'fond',
    },
    { speaker: 'Santa', text: 'I believe this belongs to you.', expression: 'warm', sfx: 'magic_chime' },
  ];
}

export function buildFarewellLines(recipient?: PublicRecipientPayload | null): DialogueLine[] {
  if (recipient?.farewellDialogue && recipient.farewellDialogue.length > 0) {
    return recipient.farewellDialogue.map((line) => ({
      speaker: 'Santa',
      text: line.text.replace(/\[Name\]/gi, recipient.displayName),
      expression: line.expression ?? 'fond',
    }));
  }

  return [
    { speaker: 'Santa', text: "Well, I suppose it's time for you to head home.", expression: 'fond' },
    {
      speaker: 'Santa',
      text: "Remember, the best gifts aren't always the ones wrapped in paper.",
      expression: 'warm',
    },
    { speaker: 'Santa', text: 'Take care of yourself, little traveler.', expression: 'fond' },
    { speaker: 'Santa', text: 'And Merry Christmas.', expression: 'delighted' },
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
      {
        text: `Well then, ${safeName}, even if your parcel isn't on my private shelf tonight...`,
        expression: 'warm',
      },
      {
        text: 'No traveler leaves my cabin empty-handed on Christmas Eve.',
        expression: 'delighted',
      },
      {
        text: 'Here is a small keepsake from the firelight.',
        expression: 'fond',
      },
    ],
    wrapping: {
      paperColor: '#2B4263',
      ribbonColor: '#E8BA7C',
      tagColor: '#F0EBDF',
      pattern: 'stars',
    },
    gifts: [
      {
        id: 'generic-wish',
        type: 'letter',
        title: 'A Winter Blessing',
        description: 'A small keepsake from Santa’s fireplace for every wandering soul.',
        body: 'May the quiet magic of winter bring you warmth when the nights run long, gentle company when you need it most, and small moments worth keeping all year through.',
      },
    ],
    letter: {
      greeting: `Dear ${safeName},`,
      paragraphs: [
        'Thank you for wandering through the snow tonight and knocking on the cabin door.',
        'Though this little fireplace holds parcels prepared for a few familiar names, Christmas has always belonged to anyone willing to pause, listen to the wind, and look up at the stars.',
        'May your season be calm, bright, and full of quiet kindness.',
      ],
      signature: 'Warmly, Santa',
      dateLabel: 'Christmas Eve',
    },
    giftOpened: false,
    openedAt: null,
  };
}
