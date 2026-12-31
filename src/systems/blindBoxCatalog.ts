import type { BlindBoxSeriesId } from '../types/recipient';

export type BlindBoxRarity = 'Common' | 'Rare' | 'Secret';

export interface BlindBoxFigureDef {
  id: string;
  name: string;
  rarity: BlindBoxRarity;
  weight: number;
  oddsLabel: string;
  blurb: string;
  styleVariant:
    | 'hirono'
    | 'fuggler_cat'
    | 'fuggler_classic'
    | 'mini_car'
    | 'car_key'
    | 'labubu'
    | 'popmart'
    | 'actual_car'
    | 'anime'
    | 'nyota';
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    skin: string;
    hair?: string;
    eye?: string;
  };
}

export interface BlindBoxSeriesDef {
  id: BlindBoxSeriesId;
  brand: string;
  seriesName: string;
  displayTitle: string;
  tagline: string;
  boxColors: {
    primary: string;
    secondary: string;
    accent: string;
    foil: string;
    text: string;
  };
  shakeHints: string[];
  figures: BlindBoxFigureDef[];
}

export const ALL_BLIND_BOX_SERIES: BlindBoxSeriesDef[] = [
  {
    id: 'hirono_in_between',
    brand: 'HIRONO',
    seriesName: 'In Between Places',
    displayTitle: 'Hirono — In Between Places',
    tagline: 'A quiet little traveler caught between departure and home.',
    boxColors: {
      primary: '#2B3B4E',
      secondary: '#E8DFCF',
      accent: '#D9A86C',
      foil: '#C8B99E',
      text: '#F5EFE3',
    },
    shakeHints: [
      'Something small and matte clinks softly inside the cardboard...',
      'Feels slightly top-heavy — like a tiny scarf or a miniature lantern.',
      'Give it a gentle shake: you can hear a tiny suitcase rattling around!',
    ],
    figures: [
      {
        id: 'departure_lantern',
        name: 'Platform Lantern',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Holding a warm glowing lantern and a well-traveled mini suitcase at a quiet winter platform.',
        styleVariant: 'hirono',
        palette: {
          primary: '#4A617A',
          secondary: '#D9A85B',
          accent: '#FFD993',
          skin: '#F1D4BA',
          hair: '#3E2E26',
          eye: '#2F231E',
        },
      },
      {
        id: 'cloud_postman',
        name: 'Paper Plane Drift',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Tucked in a muted sage overcoat with a cream beanie, sending a folded paper plane across the miles.',
        styleVariant: 'hirono',
        palette: {
          primary: '#627868',
          secondary: '#E8E0CE',
          accent: '#B58963',
          skin: '#F2D6BD',
          hair: '#4A362B',
          eye: '#2B221E',
        },
      },
      {
        id: 'midnight_window',
        name: 'Between Timezones',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Wrapped in a charcoal duffle coat and crimson scarf, guarding a tiny jar of borrowed starlight.',
        styleVariant: 'hirono',
        palette: {
          primary: '#363C47',
          secondary: '#9C3B37',
          accent: '#F5D68B',
          skin: '#F0D2B8',
          hair: '#2D221D',
          eye: '#251D1A',
        },
      },
      {
        id: 'drifting_cloud_secret',
        name: 'The Quiet Cloud',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Resting on a sculpted winter cloud with an ivory capelet and a floating golden star halo.',
        styleVariant: 'hirono',
        palette: {
          primary: '#EAE4D8',
          secondary: '#E4BC74',
          accent: '#FFE8A6',
          skin: '#F5DCC5',
          hair: '#5A4A42',
          eye: '#3B302A',
        },
      },
    ],
  },
  {
    id: 'fuggler_alley_cat',
    brand: 'FUGGLER',
    seriesName: 'Alley Cat Edition',
    displayTitle: 'Fuggler — Alley Cat Edition',
    tagline: 'Warning: suspiciously crooked teeth and chaotic alley-cat energy inside.',
    boxColors: {
      primary: '#8B6B47',
      secondary: '#2B221C',
      accent: '#E07A3F',
      foil: '#B0A39A',
      text: '#F7EFE2',
    },
    shakeHints: [
      'Feels fuzzy and lumpy... and you swear you hear tiny teeth chattering.',
      'Something soft with pointy ears just bonked the side of the box.',
      'Smells faintly like mischief, sardines, and bad decisions.',
    ],
    figures: [
      {
        id: 'alley_tabby',
        name: 'Midnight Dumpster Tabby',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Fuzzy charcoal tabby with a notched ear, X-button eye, six crooked chompers, and a prized fishbone charm.',
        styleVariant: 'fuggler_cat',
        palette: {
          primary: '#4A4E59',
          secondary: '#2B2E36',
          accent: '#C9CDD6',
          skin: '#C46970',
          eye: '#E8C547',
        },
      },
      {
        id: 'ginger_gremlin',
        name: 'Marmalade Roof Gremlin',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Orange fuzzy menace with half-lidded side-eye, a crooked buck-tooth grin, and a rogue bandana.',
        styleVariant: 'fuggler_cat',
        palette: {
          primary: '#CF6F38',
          secondary: '#F0E1C6',
          accent: '#395A7F',
          skin: '#B85D66',
          eye: '#DCE8E6',
        },
      },
      {
        id: 'calico_bandit',
        name: 'Calico Trash Bandit',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Patchwork cream, rust, and charcoal fuzzball wearing a tin-can crown like royalty of the back alley.',
        styleVariant: 'fuggler_cat',
        palette: {
          primary: '#E6D9C3',
          secondary: '#B85A34',
          accent: '#33343B',
          skin: '#C46F75',
          eye: '#92C78E',
        },
      },
      {
        id: 'gold_tooth_secret',
        name: 'Golden-Tooth Alley Boss',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Midnight-black plush cat flexing a gleaming metallic gold tooth and a velvet bowtie.',
        styleVariant: 'fuggler_cat',
        palette: {
          primary: '#23242B',
          secondary: '#9E2A2B',
          accent: '#E8BE54',
          skin: '#A84E57',
          eye: '#E8BE54',
        },
      },
    ],
  },
  {
    id: 'fuggler_classic',
    brand: 'FUGGLER',
    seriesName: 'Classic Mischief Edition',
    displayTitle: 'Fuggler — Classic Mischief',
    tagline: 'A funny-ugly little gremlin here to remind you to take a break.',
    boxColors: {
      primary: '#6D5440',
      secondary: '#1F2A38',
      accent: '#78B06E',
      foil: '#A8B2BA',
      text: '#F5EFE5',
    },
    shakeHints: [
      'A chunky plush thump — definitely has suspiciously human-looking teeth.',
      'Rattles like someone refused to log off and went feral at 3 AM.',
      'Soft, squishy, and mildly judgmental about your bedtime.',
    ],
    figures: [
      {
        id: 'sleepy_munch',
        name: '3 AM Controller Munch',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Dusty-indigo monster with tall floppy ears, sleepy eyes, and a mini gamepad pillow. Seriously, go rest!',
        styleVariant: 'fuggler_classic',
        palette: {
          primary: '#4E5D84',
          secondary: '#2E3852',
          accent: '#D98C55',
          skin: '#C46970',
          eye: '#E5ECF5',
        },
      },
      {
        id: 'lime_grinner',
        name: 'Chaotic Lime Grinner',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Moss-lime fuzzy grinner with mismatched button eyes, a wide toothy smile, and a stitched heart patch.',
        styleVariant: 'fuggler_classic',
        palette: {
          primary: '#7EA355',
          secondary: '#C94D4D',
          accent: '#E9E2D0',
          skin: '#B85D66',
          eye: '#F0D35E',
        },
      },
      {
        id: 'berry_snaggle',
        name: 'Berry Snaggletooth',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Plum-colored fuzzy goblin with stubby horns, a crooked snaggle grin, and a cozy winter scarf.',
        styleVariant: 'fuggler_classic',
        palette: {
          primary: '#6E4A73',
          secondary: '#DFC7A0',
          accent: '#D98C55',
          skin: '#C46F75',
          eye: '#A8D8EA',
        },
      },
      {
        id: 'pajama_secret',
        name: 'Golden Snore Monster',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Caramel-gold plush gremlin wearing a tilted nightcap with a glowing pom-pom and a gold tooth.',
        styleVariant: 'fuggler_classic',
        palette: {
          primary: '#C49A52',
          secondary: '#2F4668',
          accent: '#FFE599',
          skin: '#B35B63',
          eye: '#E8BE54',
        },
      },
    ],
  },
  {
    id: 'mini_cars',
    brand: 'MINI CARS',
    seriesName: 'Pocket Garage',
    displayTitle: 'Mini Cars — Pocket Garage',
    tagline: 'Chunky die-cast style pocket cruisers built for desk-edge drifting.',
    boxColors: {
      primary: '#233042',
      secondary: '#F2ECE1',
      accent: '#E66A3E',
      foil: '#C5C9CF',
      text: '#F7F3EB',
    },
    shakeHints: [
      'Tiny rubber tires just rolled back and forth inside the box.',
      'Definitely heavy for its size — feels like a chubby little pocket racer!',
      'Hear that soft rattle? Could be a spoiler or a tiny roof tree.',
    ],
    figures: [
      {
        id: 'pocket_gt',
        name: 'Turbo Pocket GT',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Chunky racing-red pocket coupe with cream racing stripes, big tires, and a cheeky rear wing.',
        styleVariant: 'mini_car',
        palette: { primary: '#C43D37', secondary: '#F2ECE1', accent: '#E8BA7C', skin: '#1E242E' },
      },
      {
        id: 'mint_keivan',
        name: 'Mint Delivery Kei',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Pastel-mint micro camper van with round headlamps and a miniature luggage rack up top.',
        styleVariant: 'mini_car',
        palette: { primary: '#78B7A4', secondary: '#F4EFE4', accent: '#D99E64', skin: '#263038' },
      },
      {
        id: 'sunburst_rally',
        name: 'Sunburst Mini Rally',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Amber-yellow compact rally hatch loaded with twin front fog lamps and gold rims.',
        styleVariant: 'mini_car',
        palette: { primary: '#E0A83A', secondary: '#253142', accent: '#FFF1B8', skin: '#1D222A' },
      },
      {
        id: 'holiday_mini_secret',
        name: 'Pine-Topped Snow Coupe',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Frost-white coupe carrying a tiny lit Christmas pine tree strapped to the roof.',
        styleVariant: 'mini_car',
        palette: { primary: '#E8ECF2', secondary: '#9E2A2B', accent: '#E8BE54', skin: '#254434' },
      },
    ],
  },
  {
    id: 'car_keys',
    brand: 'CAR KEYS',
    seriesName: 'Ignition Series',
    displayTitle: 'Car Keys — Ignition Series',
    tagline: 'Precision-sculpted collector key fobs resting on a brass cradle.',
    boxColors: {
      primary: '#191E26',
      secondary: '#D9B174',
      accent: '#C94D46',
      foil: '#9FA6B0',
      text: '#F5EFE5',
    },
    shakeHints: [
      'Clink! That crisp metallic jingle is unmistakably a key ring.',
      'Feels sleek, cool, and slightly weighted — like pressing Unlock on a dream car.',
      'Give it a swirl: something chrome tapped the inside of the box.',
    ],
    figures: [
      {
        id: 'midnight_fob',
        name: 'Stealth Carbon Key',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Matte-charcoal carbon fob with brushed steel trim, chrome key ring, and leather lanyard tag.',
        styleVariant: 'car_key',
        palette: { primary: '#2B3038', secondary: '#9DA5B0', accent: '#E07A3F', skin: '#5C3D2E' },
      },
      {
        id: 'rosso_sport_key',
        name: 'Rosso Corsa Key',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Glossy crimson supercar smart key with anodized alloy buttons and a matching racing tag.',
        styleVariant: 'car_key',
        palette: { primary: '#B32E2E', secondary: '#E5E8EC', accent: '#F0D35E', skin: '#2A2524' },
      },
      {
        id: 'skyline_blue_key',
        name: 'Bayside Ignition Key',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Classic deep-blue fob featuring a gleaming fold-out metal key blade and polished loop.',
        styleVariant: 'car_key',
        palette: { primary: '#2E5B94', secondary: '#D6DCE5', accent: '#8CC4FF', skin: '#232C3B' },
      },
      {
        id: 'gold_hyper_secret',
        name: '24K Hypercar Key',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Brushed-gold hypercar crest fob with a glowing crystal engine-start jewel.',
        styleVariant: 'car_key',
        palette: { primary: '#D4A54A', secondary: '#FFF1BF', accent: '#8CE8FF', skin: '#1E1A16' },
      },
    ],
  },
  {
    id: 'labubu',
    brand: 'LABUBU',
    seriesName: 'Forest Monster Series',
    displayTitle: 'Labubu — Forest Monster',
    tagline: 'Pointy-eared plush mischief with a signature nine-tooth grin.',
    boxColors: {
      primary: '#4A5F4D',
      secondary: '#F2E7D5',
      accent: '#E29E79',
      foil: '#D1C7B8',
      text: '#F7F1E7',
    },
    shakeHints: [
      'Two tall fuzzy ears brushed right against the top cardboard flap!',
      'Feels soft and plushy with a smooth vinyl face tucked inside.',
      'You swear you can hear a tiny mischievous giggle from the foil bag.',
    ],
    figures: [
      {
        id: 'macaron_cream',
        name: 'Toffee Macaron Imp',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Warm cream-toffee plush bunny suit, tall pointed ears, rosy cheeks, and a cheeky wide grin.',
        styleVariant: 'labubu',
        palette: { primary: '#DFC7A9', secondary: '#F2B8B5', accent: '#A86E4E', skin: '#F7E0CC', eye: '#2C221D' },
      },
      {
        id: 'berry_lychee',
        name: 'Lychee Plush Imp',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Soft dusty-pink onesie, matching pointed ears, and a tiny golden bell collar.',
        styleVariant: 'labubu',
        palette: { primary: '#DF9EA6', secondary: '#F7D6DA', accent: '#E8BE54', skin: '#F8E3D2', eye: '#382226' },
      },
      {
        id: 'sea_salt_winter',
        name: 'Sea-Salt Snow Imp',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Icy sea-salt blue monster bundled in a cozy knit winter scarf ready for snow.',
        styleVariant: 'labubu',
        palette: { primary: '#8CB1C4', secondary: '#DCEBF2', accent: '#C44D4D', skin: '#F5E0D0', eye: '#23313B' },
      },
      {
        id: 'golden_king_secret',
        name: 'Chestnut Crown Imp',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Cocoa-brown fuzzy forest king topped with a gleaming miniature golden crown.',
        styleVariant: 'labubu',
        palette: { primary: '#6B4B38', secondary: '#E8BE54', accent: '#FFE599', skin: '#F2D6BD', eye: '#2E1F16' },
      },
    ],
  },
  {
    id: 'popmarts',
    brand: 'POP MART',
    seriesName: 'Designer Vinyl Series',
    displayTitle: 'Pop Mart — Designer Vinyl',
    tagline: 'Glossy art-toy capsules from space bunnies to retro bots.',
    boxColors: {
      primary: '#3B2F4F',
      secondary: '#F5D6BA',
      accent: '#E8739A',
      foil: '#C8BEDB',
      text: '#F7F1F9',
    },
    shakeHints: [
      'A crisp satin-vinyl tap — sounds like a glossy helmet or antenna inside.',
      'Very well-balanced weight, just like a display-shelf art toy.',
      'Feels like pure pastel mystery wrapped in metallic foil.',
    ],
    figures: [
      {
        id: 'astro_bunny',
        name: 'Starlight Astro-Bunny',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Cute cream space-suit vinyl bunny wearing a glossy clear dome visor and golden ears.',
        styleVariant: 'popmart',
        palette: { primary: '#EAE4DA', secondary: '#E88AA6', accent: '#E8BE54', skin: '#F5DCC8', eye: '#2D2538' },
      },
      {
        id: 'cloud_bear',
        name: 'Pastel Cloud Bear',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Dreamy lavender bear vinyl figure wrapped in a sculpted fluffy cloud sash.',
        styleVariant: 'popmart',
        palette: { primary: '#B39EDB', secondary: '#F2EFF8', accent: '#F2C17A', skin: '#EFE7F7', eye: '#2E2240' },
      },
      {
        id: 'retro_bot',
        name: 'Mint Retro-Bot',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Boxy glossy mint-green robot with a bouncy spring antenna and glowing heart screen.',
        styleVariant: 'popmart',
        palette: { primary: '#83C5B8', secondary: '#F2E7D3', accent: '#E86A7A', skin: '#2A3338', eye: '#FFE599' },
      },
      {
        id: 'crystal_prince_secret',
        name: 'Prism Starlight',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Pearlescent star-child suspended inside two tilted golden orbital rings.',
        styleVariant: 'popmart',
        palette: { primary: '#EFEBF7', secondary: '#8EC5E8', accent: '#FFD978', skin: '#FAF0E6', eye: '#342B4F' },
      },
    ],
  },
  {
    id: 'actual_cars',
    brand: 'SCALE 1:64',
    seriesName: 'Dream Garage Edition',
    displayTitle: 'Actual Cars — 1:64 Garage',
    tagline: 'Sleek collector silhouettes with LED light bars and spoked rims.',
    boxColors: {
      primary: '#161B24',
      secondary: '#E2E7EE',
      accent: '#D94B43',
      foil: '#8D99AE',
      text: '#F2F5F9',
    },
    shakeHints: [
      'Low, wide, and solid — definitely a sleek scale-model silhouette inside.',
      'No bouncy ears here, just pure aerodynamic collector lines.',
      'You can almost hear a tiny V12 echoing through the cardboard.',
    ],
    figures: [
      {
        id: 'jdm_coupe',
        name: 'Midnight JDM GT',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Midnight-blue widebody coupe featuring a tall rear GT wing, dual exhausts, and bronze rims.',
        styleVariant: 'actual_car',
        palette: { primary: '#25436E', secondary: '#C99B5E', accent: '#E54B4B', skin: '#141923' },
      },
      {
        id: 'rosso_supercar',
        name: 'V12 Rosso Spyder',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Razor-low Italian crimson supercar with sculpted air intakes, LED blades, and tinted glass.',
        styleVariant: 'actual_car',
        palette: { primary: '#B82626', secondary: '#E5E8EC', accent: '#FFF1B8', skin: '#181A1F' },
      },
      {
        id: 'alpine_suv',
        name: 'Obsidian Off-Road G-Box',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Boxy matte-obsidian luxury SUV with round DRL lamps and a rear-mounted spare tire.',
        styleVariant: 'actual_car',
        palette: { primary: '#262A30', secondary: '#8E96A0', accent: '#FFE6A8', skin: '#111418' },
      },
      {
        id: 'chrome_hyper_secret',
        name: 'Liquid-Gold Hypercar',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Mirror-gold hypercar with obsidian canopy and glowing cyan aero strips.',
        styleVariant: 'actual_car',
        palette: { primary: '#D9AD4E', secondary: '#1B1D24', accent: '#75E8FF', skin: '#14161A' },
      },
    ],
  },
  {
    id: 'anime',
    brand: 'ANIME',
    seriesName: 'Chibi Legends Series',
    displayTitle: 'Anime — Chibi Legends',
    tagline: 'Original chibi heroes complete with dynamic hair, scarves, and glowing gear.',
    boxColors: {
      primary: '#231F36',
      secondary: '#F5EFE3',
      accent: '#F09B4E',
      foil: '#C4B7DC',
      text: '#FAF4E8',
    },
    shakeHints: [
      'A tiny cape or spiky hair lock ticked the inside corner of the box!',
      'Mounted on a collector stand — feels ready for the center of a shelf.',
      'Careful opening the foil, this hero has dramatic main-character energy.',
    ],
    figures: [
      {
        id: 'midnight_swordsman',
        name: 'Crimson-Scarf Bladesman',
        rarity: 'Common',
        weight: 38,
        oddsLabel: '1 / 3',
        blurb: 'Dark-haired chibi swordsman in a navy haori, billowing crimson scarf, and gleaming katana.',
        styleVariant: 'anime',
        palette: { primary: '#25324A', secondary: '#C43B3B', accent: '#DDE6F0', skin: '#F5D8C0', hair: '#232028', eye: '#D9534F' },
      },
      {
        id: 'starlight_mage',
        name: 'Astral Twin-Tail Mage',
        rarity: 'Rare',
        weight: 28,
        oddsLabel: '1 / 4',
        blurb: 'Lavender twin-tail spellcaster wearing a tilted starry witch hat and holding a crescent staff.',
        styleVariant: 'anime',
        palette: { primary: '#493A73', secondary: '#E8BE54', accent: '#FFE6A3', skin: '#F7DCD0', hair: '#B89EE8', eye: '#6BC5F8' },
      },
      {
        id: 'shonen_brawler',
        name: 'Solar Ace Striker',
        rarity: 'Rare',
        weight: 26,
        oddsLabel: '1 / 4',
        blurb: 'Spiky golden-haired hero in an orange combat jacket channeling a glowing ember orb.',
        styleVariant: 'anime',
        palette: { primary: '#E07A30', secondary: '#243044', accent: '#FFE17D', skin: '#F2CFAF', hair: '#F0C04A', eye: '#3B82D6' },
      },
      {
        id: 'celestial_hero_secret',
        name: 'Seraphim Mecha-Knight',
        rarity: 'Secret',
        weight: 8,
        oddsLabel: '1 / 12',
        blurb: 'Secret edition! Ivory-and-gold chibi knight spreading fanned energy wings with a radiant blade.',
        styleVariant: 'anime',
        palette: { primary: '#F2ECE1', secondary: '#D9A84E', accent: '#8CE8FF', skin: '#F6DFCE', hair: '#E6E9F2', eye: '#E8BE54' },
      },
    ],
  },
  {
    id: 'nyota_where_moments_meet',
    brand: 'NYOTA',
    seriesName: 'Where Moments Meet',
    displayTitle: 'Nyota — Where Moments Meet',
    tagline: 'Quiet, cozy vinyl plush moments with Nyota and her little cat Lumi.',
    boxColors: {
      primary: '#6A8376',
      secondary: '#F5EFE2',
      accent: '#F0C76B',
      foil: '#DFD2BF',
      text: '#FBF7EE',
    },
    shakeHints: [
      'Feels soft and plush inside — like a cozy woven sweater wrapped in tissue paper...',
      'Give it a gentle tilt: a tiny cat-ear bell chimes faintly from the corner!',
      'Something small and starry rests right beside the vinyl doll.',
    ],
    figures: [
      {
        id: 'hopscotch',
        name: 'Hopscotch',
        rarity: 'Common',
        weight: 16,
        oddsLabel: '1 / 8',
        blurb: 'Bright color-block cardigan in crimson, cream, and sunny yellow with big statement buttons.',
        styleVariant: 'nyota',
        palette: { primary: '#D45B54', secondary: '#F5EFE4', accent: '#F0C65B', skin: '#F7DFCC', hair: '#5B4438', eye: '#3A2A24' },
      },
      {
        id: 'hi_lumi',
        name: 'Hi Lumi',
        rarity: 'Common',
        weight: 16,
        oddsLabel: '1 / 8',
        blurb: 'Sunny yellow top, sky-blue trousers, a white cat-face crossbody bag, and Lumi right beside her.',
        styleVariant: 'nyota',
        palette: { primary: '#F2D677', secondary: '#7CA3C8', accent: '#FAF6EE', skin: '#F7DFCC', hair: '#6B5041', eye: '#3A2A24' },
      },
      {
        id: 'happy_harvest',
        name: 'Happy Harvest',
        rarity: 'Common',
        weight: 16,
        oddsLabel: '1 / 8',
        blurb: 'Warm autumn knitwear with a woven basket brimming with tiny golden harvest apples.',
        styleVariant: 'nyota',
        palette: { primary: '#C97E4A', secondary: '#DCE3CE', accent: '#E8B85C', skin: '#F7DFCC', hair: '#5A4032', eye: '#3A2A24' },
      },
      {
        id: 'star_catcher',
        name: 'Star Catcher',
        rarity: 'Rare',
        weight: 12,
        oddsLabel: '1 / 10',
        blurb: 'Sky-blue outfit with a striped red-and-gold party cone hat and a glowing star-catcher wand.',
        styleVariant: 'nyota',
        palette: { primary: '#7FAED8', secondary: '#D85E54', accent: '#F4CE65', skin: '#F7DFCC', hair: '#4E4256', eye: '#2D2638' },
      },
      {
        id: 'goodnight_kitty',
        name: 'Goodnight Kitty',
        rarity: 'Rare',
        weight: 12,
        oddsLabel: '1 / 10',
        blurb: 'Cozy polka-dot cat-ear pajamas with a golden collar bell and a tiny sleeping kitty at her feet.',
        styleVariant: 'nyota',
        palette: { primary: '#B5C6DF', secondary: '#F7F1E6', accent: '#EFC865', skin: '#F7DFCC', hair: '#564742', eye: '#322926' },
      },
      {
        id: 'three_pm',
        name: '3PM',
        rarity: 'Common',
        weight: 16,
        oddsLabel: '1 / 8',
        blurb: 'Wrapped in a soft afternoon-tea knit scarf, cradling a warm cream teacup and saucer.',
        styleVariant: 'nyota',
        palette: { primary: '#C8A27E', secondary: '#F5ECE0', accent: '#E6B87A', skin: '#F7DFCC', hair: '#5D4334', eye: '#362720' },
      },
      {
        id: 'lets_draw',
        name: "Let's Draw",
        rarity: 'Rare',
        weight: 11,
        oddsLabel: '1 / 10',
        blurb: 'Rose-blush smock, tilted blue artist beret, miniature sketchpad, and pastel paintbrush.',
        styleVariant: 'nyota',
        palette: { primary: '#E4B4C2', secondary: '#6E85A8', accent: '#F4CE74', skin: '#F7DFCC', hair: '#533E37', eye: '#352722' },
      },
      {
        id: 'sunny_nap',
        name: 'Sunny Nap',
        rarity: 'Common',
        weight: 16,
        oddsLabel: '1 / 8',
        blurb: 'Golden fleece hood and serene sleepy smile while hugging a fluffy cream cloud pillow.',
        styleVariant: 'nyota',
        palette: { primary: '#F2CA66', secondary: '#FFF5D9', accent: '#E89B62', skin: '#F7DFCC', hair: '#63493B', eye: '#3A2B24' },
      },
      {
        id: 'spring_outing_secret',
        name: 'Spring Outing',
        rarity: 'Secret',
        weight: 3,
        oddsLabel: '1 / 72',
        blurb: 'Secret edition! Fuzzy gray dragon onesie with curved yellow horns, tiny plush wings, and spring sparkles.',
        styleVariant: 'nyota',
        palette: { primary: '#8F969E', secondary: '#EAE4D7', accent: '#F4CA5E', skin: '#F7DFCC', hair: '#565C63', eye: '#31353B' },
      },
    ],
  },
];

export function getBlindBoxSeries(id?: string | null): BlindBoxSeriesDef {
  return ALL_BLIND_BOX_SERIES.find((s) => s.id === id) ?? ALL_BLIND_BOX_SERIES[0];
}

export function getBlindBoxFigure(
  seriesId?: string | null,
  figureId?: string | null,
): BlindBoxFigureDef | undefined {
  if (!figureId) return undefined;
  const series = getBlindBoxSeries(seriesId);
  return series.figures.find((f) => f.id === figureId);
}

export function rollBlindBoxFigure(seriesId?: string | null): BlindBoxFigureDef {
  const series = getBlindBoxSeries(seriesId);
  const total = series.figures.reduce((sum, f) => sum + f.weight, 0);
  let r = Math.random() * total;
  for (const fig of series.figures) {
    r -= fig.weight;
    if (r <= 0) return fig;
  }
  return series.figures[0];
}
