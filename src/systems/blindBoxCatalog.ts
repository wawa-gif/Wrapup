import type { BlindBoxSeriesId } from '../types/recipient';

export type BlindBoxRarity = 'Common' | 'Rare' | 'Secret';

export interface BlindBoxFigureDef {
  id: string;
  name: string;
  rarity: BlindBoxRarity;
  weight: number;
  oddsLabel: string;
  blurb: string;
  styleVariant: 'hirono' | 'fuggler_cat' | 'fuggler_classic';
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
