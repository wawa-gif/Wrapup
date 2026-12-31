/**
 * Local-dev-only sample demo seeder for WrapUp.
 * Populates `.wrapup-local-data.json` (git-ignored) with a dedicated Demo Traveler
 * profile, sample gifts, Santa dialogue, an invitation link, and sample gifts for
 * any existing local signed-in user profile — WITHOUT modifying production Supabase
 * migrations or adding hardcoded gifts to Chelsea, Raeka, Paul, or Ram.
 *
 * Run / reset anytime with: npm run seed:demo
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_FILE = path.resolve(process.cwd(), '.wrapup-local-data.json');

const DEMO_PROFILE_ID = '22222222-2222-4222-8222-222222222201';
const DEMO_INVITE_TOKEN = 'wrapup-demo-2026';
const DEMO_PIN = '1225';

function normalizeName(input) {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function hashInviteToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

function hashPin(pin) {
  const salt = process.env.WRAPUP_SESSION_SECRET || 'wrapup-pin-salt-v1';
  return crypto.createHash('sha256').update(`${salt}:${pin.trim()}`).digest('hex');
}

function makeInitialSeed() {
  const now = new Date().toISOString();
  const initialDefs = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      username: 'chelsea',
      displayName: 'Chelsea',
      aliases: ['Chelsea', 'Che', 'Chloe', 'Chels'],
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      username: 'raeka',
      displayName: 'Raeka',
      aliases: ['Raeka', 'vyrae', 'Rika'],
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      username: 'paul',
      displayName: 'Paul',
      aliases: ['Paul', 'Pao', 'Siopao'],
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      username: 'ram',
      displayName: 'Ram',
      aliases: ['Ram', 'Miguel', 'Liwanag'],
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      username: 'michyla',
      displayName: 'Michyla',
      aliases: ['Michyla', 'Mio', 'Mich', 'Wiennie'],
    },
  ];

  const profiles = [];
  const aliases = [];
  for (const def of initialDefs) {
    profiles.push({
      id: def.id,
      authUserId: null,
      username: def.username,
      displayName: def.displayName,
      avatarUrl: null,
      isAdmin: false,
      createdAt: now,
      updatedAt: now,
    });
    for (const a of def.aliases) {
      aliases.push({
        id: crypto.randomUUID(),
        profileId: def.id,
        alias: a,
        normalizedAlias: normalizeName(a),
      });
    }
  }

  return {
    profiles,
    aliases,
    gifts: [],
    assets: [],
    invitations: [],
    dialogue: [],
    preferences: [],
    messages: [],
    authUsers: [],
  };
}

function loadStore() {
  if (!fs.existsSync(DATA_FILE)) {
    return makeInitialSeed();
  }
  const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(parsed.profiles)) {
    return makeInitialSeed();
  }
  return {
    profiles: parsed.profiles,
    aliases: parsed.aliases ?? [],
    gifts: parsed.gifts ?? [],
    assets: parsed.assets ?? [],
    invitations: parsed.invitations ?? [],
    dialogue: parsed.dialogue ?? [],
    preferences: parsed.preferences ?? [],
    messages: parsed.messages ?? [],
    authUsers: parsed.authUsers ?? [],
  };
}

function upsertById(list, item) {
  const idx = list.findIndex((entry) => entry.id === item.id);
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.push(item);
  }
}

function main() {
  const now = new Date().toISOString();
  const store = loadStore();

  // Locate any existing local signed-in user profile (never Chelsea/Raeka/Paul/Ram/Demo)
  const localUserProfile = store.profiles.find(
    (p) => p.authUserId && !p.id.startsWith('11111111-') && p.id !== DEMO_PROFILE_ID,
  );

  // Ensure Michyla profile + aliases exist even when upgrading an existing .wrapup-local-data.json
  const michylaId = '11111111-1111-4111-8111-111111111105';
  const existingMichyla = store.profiles.find((p) => p.id === michylaId);
  upsertById(store.profiles, {
    id: michylaId,
    authUserId: existingMichyla?.authUserId ?? null,
    username: existingMichyla?.username ?? 'michyla',
    displayName: 'Michyla',
    avatarUrl: existingMichyla?.avatarUrl ?? null,
    isAdmin: existingMichyla?.isAdmin ?? false,
    createdAt: existingMichyla?.createdAt ?? now,
    updatedAt: now,
  });
  store.aliases = store.aliases.filter((a) => a.profileId !== michylaId);
  ['Michyla', 'Mio', 'Mich', 'Wiennie'].forEach((alias, idx) => {
    store.aliases.push({
      id: `11111111-1111-4111-8111-11111111150${idx + 1}`,
      profileId: michylaId,
      alias,
      normalizedAlias: normalizeName(alias),
    });
  });

  // 1. Upsert dedicated unclaimed Demo Traveler profile
  upsertById(store.profiles, {
    id: DEMO_PROFILE_ID,
    authUserId: null,
    username: 'demo',
    displayName: 'Demo Traveler',
    avatarUrl: null,
    isAdmin: false,
    createdAt: now,
    updatedAt: now,
  });

  // Replace only Demo Traveler aliases (keeps all other aliases intact)
  store.aliases = store.aliases.filter((a) => a.profileId !== DEMO_PROFILE_ID);
  const demoAliases = ['Demo', 'Demo Traveler', 'Sample', 'Guest'];
  demoAliases.forEach((alias, idx) => {
    store.aliases.push({
      id: `22222222-2222-4222-8222-22222222230${idx + 1}`,
      profileId: DEMO_PROFILE_ID,
      alias,
      normalizedAlias: normalizeName(alias),
    });
  });

  // 2. Upsert 3 sample gifts for Demo Traveler (resets status to wrapped / unopened)
  const demoGifts = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      senderId: localUserProfile?.id ?? null,
      recipientId: DEMO_PROFILE_ID,
      title: 'A Note Beneath the Pine',
      description: 'A warm winter letter left by the fireside.',
      message:
        'May this quiet winter night remind you how deeply appreciated you are. Slow down, sip something warm, and carry a little cabin warmth into the new year.',
      giftType: 'letter',
      payload: {
        body: [
          'Dear Traveler,',
          '',
          'If you found your way through the snow tonight, I hope the lantern by the porch made you smile.',
          '',
          'This year had its long roads and loud days, yet you kept showing up with kindness and curiosity. That deserves a warm chair by the fire and a night with nowhere else to rush off to.',
          '',
          'Here is to unhurried mornings, gentle songs, and the small traditions that make December feel like home.',
        ].join('\n'),
      },
      wrappingStyle: 'stars',
      paperColor: '#8f2f2f',
      ribbonColor: '#e8ba7c',
      isAnonymous: false,
      pinHash: hashPin(DEMO_PIN),
      status: 'wrapped',
      deliveryDate: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      openedAt: null,
      updatedAt: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      senderId: localUserProfile?.id ?? null,
      recipientId: DEMO_PROFILE_ID,
      title: 'Midnight Snowfall Mixtape',
      description: 'Three quiet tracks for late-December walks.',
      message: 'No name on the tag this time — just warm wishes for the year ahead.',
      giftType: 'playlist',
      payload: {
        tracks: [
          {
            title: 'Lanterns in the Pines',
            artist: 'Winter Loom',
            note: 'For walking home when the streets turn quiet.',
          },
          {
            title: 'Paper Stars on the Window',
            artist: 'Hearthside Trio',
            note: 'Best with hot cocoa and warm socks.',
          },
          {
            title: 'December 24, 11:58 PM',
            artist: 'Northbound Piano',
            note: 'A gentle finale for the year.',
          },
        ],
      },
      wrappingStyle: 'snowflake',
      paperColor: '#2a4469',
      ribbonColor: '#f0ebdf',
      isAnonymous: true,
      pinHash: null,
      status: 'wrapped',
      deliveryDate: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      openedAt: null,
      updatedAt: now,
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      senderId: null,
      recipientId: DEMO_PROFILE_ID,
      title: 'The Quiet Lantern Riddle',
      description: 'A sealed keepsake with a small secret inside.',
      message: 'Every good winter story deserves a little mystery.',
      giftType: 'mystery',
      payload: {
        mysteryClue:
          'Warm in the palm, sweet on the tongue, best shared after a long walk through the snow...',
        body: 'Surprise! Redeem this card for a real cup of hot chocolate and a late-night pastry run — on the house, anytime this holiday season.',
      },
      wrappingStyle: 'twine',
      paperColor: '#2a5440',
      ribbonColor: '#d98c55',
      isAnonymous: false,
      pinHash: null,
      status: 'wrapped',
      deliveryDate: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      openedAt: null,
      updatedAt: now,
    },
  ];
  for (const gift of demoGifts) {
    upsertById(store.gifts, gift);
  }

  // 3. Upsert personalized Santa dialogue for Demo Traveler
  const demoDialogue = [
    {
      id: '44444444-4444-4444-8444-444444444401',
      recipientId: DEMO_PROFILE_ID,
      giftId: null,
      dialogueText: 'Ah, Demo Traveler! I wondered when you would knock tonight.',
      sequenceOrder: 1,
      expression: 'delighted',
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      recipientId: DEMO_PROFILE_ID,
      giftId: null,
      dialogueText: 'Let me check the brass-bound ledger... yes, three wrapped parcels tucked beneath the pine!',
      sequenceOrder: 2,
      expression: 'checking_list',
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      recipientId: DEMO_PROFILE_ID,
      giftId: null,
      dialogueText: 'Open them in any order you like. One of them even came from a secret friend.',
      sequenceOrder: 3,
      expression: 'warm',
    },
  ];
  for (const line of demoDialogue) {
    upsertById(store.dialogue, line);
  }

  // 4. Upsert deterministic profile_claim invitation for Demo Traveler
  upsertById(store.invitations, {
    id: '55555555-5555-4555-8555-555555555501',
    giftId: '33333333-3333-4333-8333-333333333301',
    recipientId: DEMO_PROFILE_ID,
    invitationType: 'profile_claim',
    tokenHash: hashInviteToken(DEMO_INVITE_TOKEN),
    rawTokenHint: DEMO_INVITE_TOKEN,
    expiresAt: null,
    claimedAt: null,
    createdAt: now,
  });

  // 5. If a local signed-in user exists, give them 2 sample received gifts + dialogue
  if (localUserProfile) {
    const ownerGifts = [
      {
        id: '33333333-3333-4333-8333-333333333311',
        senderId: null,
        recipientId: localUserProfile.id,
        title: 'Welcome to Your Workshop',
        description: 'A quick sample keepsake to test your My Gifts room.',
        message:
          'You can preview your own cabin experience here, and edit or delete these sample gifts anytime from /admin.',
        giftType: 'letter',
        payload: {
          body: [
            `Dear ${localUserProfile.displayName},`,
            '',
            'Welcome inside your local WrapUp sandbox! While Chelsea, Raeka, Paul, and Ram stay cleanly empty until you prepare their real gifts, these sample keepsakes let you test the full unwrapping and My Gifts room right away.',
            '',
            'Head over to the Sent tab in My Gifts to try copying an invite link or editing an unopened gift, or visit /admin to manage everything.',
          ].join('\n'),
        },
        wrappingStyle: 'stars',
        paperColor: '#8f2f2f',
        ribbonColor: '#e8ba7c',
        isAnonymous: false,
        pinHash: null,
        status: 'wrapped',
        deliveryDate: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        openedAt: null,
        updatedAt: now,
      },
      {
        id: '33333333-3333-4333-8333-333333333312',
        senderId: null,
        recipientId: localUserProfile.id,
        title: 'Fireside Hot Cocoa Pass',
        description: 'A sample digital code voucher ready to copy.',
        message: 'A sample digital voucher from a secret friend.',
        giftType: 'digital_code',
        payload: {
          code: 'WRAPUP-COCOA-2026',
          codeInstructions: 'Sample digital code gift — click Copy code to test the interactive slip!',
        },
        wrappingStyle: 'stripes',
        paperColor: '#5a3a63',
        ribbonColor: '#e8ba7c',
        isAnonymous: true,
        pinHash: null,
        status: 'wrapped',
        deliveryDate: null,
        createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
        openedAt: null,
        updatedAt: now,
      },
    ];
    for (const gift of ownerGifts) {
      upsertById(store.gifts, gift);
    }

    const ownerDialogue = [
      {
        id: '44444444-4444-4444-8444-444444444411',
        recipientId: localUserProfile.id,
        giftId: null,
        dialogueText: `Ho, ho, ho! Welcome back, ${localUserProfile.displayName}!`,
        sequenceOrder: 1,
        expression: 'delighted',
      },
      {
        id: '44444444-4444-4444-8444-444444444412',
        recipientId: localUserProfile.id,
        giftId: null,
        dialogueText: 'Two sample parcels are waiting for you by the tree so you can test the whole reveal.',
        sequenceOrder: 2,
        expression: 'warm',
      },
    ];
    for (const line of ownerDialogue) {
      upsertById(store.dialogue, line);
    }
  }

  // 6. Seed custom Santa dialogue, 1 3D blind box each & local invite links
  //    for Chelsea, Raeka, Paul, and Ram (zero pre-made letters — upload your own in /admin).
  const removedSeedGiftIds = new Set([
    '33333333-3333-4333-8333-333333331101', // old generated letter for Chelsea
    '33333333-3333-4333-8333-333333331201', // old generated letter for Raeka
    '33333333-3333-4333-8333-333333331203', // old extra Hirono for Raeka
    '33333333-3333-4333-8333-333333331301', // old generated letter for Paul
    '33333333-3333-4333-8333-333333331303', // old extra Hirono for Paul
    '33333333-3333-4333-8333-333333331401', // old generated letter for Ram
  ]);
  store.gifts = store.gifts.filter((g) => !removedSeedGiftIds.has(g.id));

  const friendsSeed = [
    {
      profileId: '11111111-1111-4111-8111-111111111101',
      displayName: 'Chelsea',
      inviteId: '55555555-5555-4555-8555-555555551101',
      inviteToken: 'wrapup-chelsea-2026',
      dialogue: [
        { id: '44444444-4444-4444-8444-444444441101', text: 'Ah, [Name]! All the way from China, and you still made it to the cabin tonight!', expression: 'delighted' },
        { id: '44444444-4444-4444-8444-444444441102', text: 'Different skyline, different winter air — yet the same stars shining over all of us.', expression: 'fond' },
        { id: '44444444-4444-4444-8444-444444441103', text: 'Someone tucked a very special Hirono blind box under the pine for you.', expression: 'warm' },
      ],
      gifts: [
        {
          id: '33333333-3333-4333-8333-333333331102',
          title: 'Hirono: In Between Places (3D Blind Box)',
          description: 'Shake, tear, and unbox your own little traveler.',
          message: "Since I can't hand you a real blind box right now, here is a tiny 3D one to shake and open tonight.",
          giftType: 'blind_box',
          payload: { blindBoxSeries: 'hirono_in_between' },
          wrappingStyle: 'snowflake',
          paperColor: '#2B3B4E',
          ribbonColor: '#D9A86C',
        },
      ],
    },
    {
      profileId: '11111111-1111-4111-8111-111111111102',
      displayName: 'Raeka',
      inviteId: '55555555-5555-4555-8555-555555551201',
      inviteToken: 'wrapup-raeka-2026',
      dialogue: [
        { id: '44444444-4444-4444-8444-444444441201', text: 'Oh, [Name]! Did you bring some of that calm Ilocos breeze with you?', expression: 'delighted' },
        { id: '44444444-4444-4444-8444-444444441202', text: 'Hope province life is giving you slow mornings, good food, and quiet nights.', expression: 'fond' },
        { id: '44444444-4444-4444-8444-444444441203', text: 'Someone left a cheeky little Fuggler Alley Cat blind box waiting for you by the tree!', expression: 'warm' },
      ],
      gifts: [
        {
          id: '33333333-3333-4333-8333-333333331202',
          title: 'Fuggler: Alley Cat (3D Blind Box)',
          description: 'Fuzzy, crooked-toothed, and full of mischief.',
          message: 'Shake the box first — then rip open the foil to meet your Alley Cat gremlin!',
          giftType: 'blind_box',
          payload: { blindBoxSeries: 'fuggler_alley_cat' },
          wrappingStyle: 'twine',
          paperColor: '#8B6B47',
          ribbonColor: '#E07A3F',
        },
      ],
    },
    {
      profileId: '11111111-1111-4111-8111-111111111103',
      displayName: 'Paul',
      inviteId: '55555555-5555-4555-8555-555555551301',
      inviteToken: 'wrapup-paul-2026',
      dialogue: [
        { id: '44444444-4444-4444-8444-444444441301', text: 'Ho, ho, ho! Well, well — look who finally paused his game to knock!', expression: 'delighted' },
        { id: '44444444-4444-4444-8444-444444441302', text: 'Let me guess... either mid-match, or quietly missing Raeka a little extra tonight?', expression: 'thinking' },
        { id: '44444444-4444-4444-8444-444444441303', text: 'Hold the queue for a minute, Pao — your matching Fuggler blind box is right under the tree.', expression: 'warm' },
      ],
      gifts: [
        {
          id: '33333333-3333-4333-8333-333333331302',
          title: 'Fuggler: Alley Cat (3D Blind Box)',
          description: 'Matching Alley Cat pull with Raeka!',
          message: 'Shake, tear, and compare pulls with Raeka.',
          giftType: 'blind_box',
          payload: { blindBoxSeries: 'fuggler_alley_cat' },
          wrappingStyle: 'twine',
          paperColor: '#8B6B47',
          ribbonColor: '#E07A3F',
        },
      ],
    },
    {
      profileId: '11111111-1111-4111-8111-111111111104',
      displayName: 'Ram',
      inviteId: '55555555-5555-4555-8555-555555551401',
      inviteToken: 'wrapup-ram-2026',
      dialogue: [
        { id: '44444444-4444-4444-8444-444444441401', text: 'Whoa there, [Name]! Did you just sprint straight out of a Roblox server into my cabin?', expression: 'surprised' },
        { id: '44444444-4444-4444-8444-444444441402', text: "Promise old Santa you'll drink some water and get real sleep tonight, alright?", expression: 'fond' },
        { id: '44444444-4444-4444-8444-444444441403', text: 'Someone left a chaotic little Fuggler blind box here with your name all over it.', expression: 'delighted' },
      ],
      gifts: [
        {
          id: '33333333-3333-4333-8333-333333331402',
          title: 'Fuggler: Classic Mischief (3D Blind Box)',
          description: 'A goofy plush gremlin to guard your desk while you sleep.',
          message: 'Shake, tear open the foil, and meet your chaotic little buddy.',
          giftType: 'blind_box',
          payload: { blindBoxSeries: 'fuggler_classic' },
          wrappingStyle: 'twine',
          paperColor: '#6D5440',
          ribbonColor: '#78B06E',
        },
      ],
    },
    {
      profileId: '11111111-1111-4111-8111-111111111105',
      displayName: 'Michyla',
      inviteId: '55555555-5555-4555-8555-555555551501',
      inviteToken: 'wrapup-michyla-2027',
      dialogue: [
        { id: '44444444-4444-4444-8444-444444441501', text: 'Ah, [Name]! Welcome in from the midnight snow — just in time to ring in the New Year!', expression: 'delighted' },
        { id: '44444444-4444-4444-8444-444444441502', text: 'Let me check my brass-bound ledger... yes, your name is right here beside the firelight.', expression: 'checking_list' },
        { id: '44444444-4444-4444-8444-444444441503', text: 'Someone tucked a Nyota: Where Moments Meet blind box right beside the midnight clock for you!', expression: 'warm' },
      ],
      gifts: [
        {
          id: '33333333-3333-4333-8333-333333331502',
          title: 'Nyota: Where Moments Meet (3D Blind Box)',
          description: 'Shake, tear open the foil, and meet Nyota & Lumi.',
          message: 'Happy New Year! Shake the box first — then tear open the foil to see which Nyota moment you pulled.',
          giftType: 'blind_box',
          payload: { blindBoxSeries: 'nyota_where_moments_meet' },
          wrappingStyle: 'stars',
          paperColor: '#6A8376',
          ribbonColor: '#F0C76B',
        },
      ],
    },
  ];

  for (const friend of friendsSeed) {
    friend.dialogue.forEach((d, idx) => {
      upsertById(store.dialogue, {
        id: d.id,
        recipientId: friend.profileId,
        giftId: null,
        dialogueText: d.text,
        sequenceOrder: idx + 1,
        expression: d.expression,
      });
    });

    friend.gifts.forEach((g, idx) => {
      upsertById(store.gifts, {
        id: g.id,
        senderId: localUserProfile?.id ?? null,
        recipientId: friend.profileId,
        title: g.title,
        description: g.description,
        message: g.message,
        giftType: g.giftType,
        payload: g.payload,
        wrappingStyle: g.wrappingStyle,
        paperColor: g.paperColor,
        ribbonColor: g.ribbonColor,
        isAnonymous: false,
        pinHash: null,
        status: 'wrapped',
        deliveryDate: null,
        createdAt: new Date(Date.now() - 1000 * 60 * (40 - idx * 5)).toISOString(),
        openedAt: null,
        updatedAt: now,
      });
    });

    upsertById(store.invitations, {
      id: friend.inviteId,
      giftId: friend.gifts[0]?.id ?? null,
      recipientId: friend.profileId,
      invitationType: 'profile_claim',
      tokenHash: hashInviteToken(friend.inviteToken),
      rawTokenHint: friend.inviteToken,
      expiresAt: null,
      claimedAt: null,
      createdAt: now,
    });
  }

  // 7. Upsert 1 sample visitor note for /admin Inbox
  upsertById(store.messages, {
    id: '66666666-6666-4666-8666-666666666601',
    recipientId: DEMO_PROFILE_ID,
    senderName: 'Demo Traveler',
    message: 'Thank you for the warmest cabin on Christmas Eve! ✦',
    createdAt: now,
  });

  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');

  console.log('WrapUp local demo & friend gifts seeded into .wrapup-local-data.json');
  console.log(`  • Demo Invite Link : http://localhost:5173/?invite=${DEMO_INVITE_TOKEN}`);
  console.log(`  • Demo Name / PIN  : "Demo" (or Sample / Guest) + PIN ${DEMO_PIN}`);
  console.log(`  • Chelsea (China)  : http://localhost:5173/?invite=wrapup-chelsea-2026 (Hirono)`);
  console.log(`  • Raeka (Ilocos)   : http://localhost:5173/?invite=wrapup-raeka-2026 (Fuggler Alley Cat)`);
  console.log(`  • Paul (Gaming)    : http://localhost:5173/?invite=wrapup-paul-2026 (Fuggler Alley Cat)`);
  console.log(`  • Ram (Roblox/Rest): http://localhost:5173/?invite=wrapup-ram-2026 (Fuggler Classic)`);
  console.log(`  • Michyla (NewYear): http://localhost:5173/?invite=wrapup-michyla-2027 (Nyota: Where Moments Meet)`);
  if (localUserProfile) {
    console.log(`  • Signed-in User   : ${localUserProfile.displayName} (2 sample received gifts)`);
  }
  console.log('  • Admin Workshop   : http://localhost:5173/admin (passcode: northpole)');
}

main();
