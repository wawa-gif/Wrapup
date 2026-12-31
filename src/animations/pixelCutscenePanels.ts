import type { SantaExpression } from '../types/narrative';
import { getSantaCutsceneFrame, PORTRAIT_H, PORTRAIT_W } from './cutscenePortraits';

/**
 * High-detail multi-layered pixel-art panel renderer for the Entering Santa's Cabin
 * comic-panel cutscene. Matches Santa Claus's exact visual craft from
 * `cutscenePortraits.ts` (`#241612` warm umber outlines, Bayer dithering, two-tone
 * directional hearth lighting, cozy knit textures, dual eye catchlights, and direct
 * compositing of `getSantaCutsceneFrame` in Panel 05!).
 */

const INK = '#241612';
const COAT_LIT = '#3a5788';
const COAT_MID = '#273d66';
const COAT_SHD = '#182644';
const FUR_LIT = '#fff7ec';
const FUR_MID = '#e9dfd2';
const NAVY_LIT = '#3d5a86';
const NAVY_MID = '#2c4266';
const NAVY_SHD = '#1d2b44';
const BEANIE_LIT = '#4a6e98';
const BEANIE_SHD = '#2d4666';
const HAIR_DARK = '#2a1e1b';
const HAIR_MID = '#3d2c26';
const SKIN_LIT = '#fce2c4';
const SKIN_MID = '#ecc09a';
const SKIN_SHD = '#c78f6c';
const SCARF_LIT = '#dfa052';
const SCARF_MID = '#bd7b33';
const SCARF_SHD = '#8a541e';
const GOLD_LIT = '#ffd996';
const GOLD_MID = '#e8ba7c';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function mk(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string) {
  ctx.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
    }
  }
}

function litEll(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lit: string,
  mid: string,
  shd: string,
  split = 0,
  outlined = true,
) {
  for (let dy = -Math.ceil(ry) - 1; dy <= Math.ceil(ry) + 1; dy++) {
    for (let dx = -Math.ceil(rx) - 1; dx <= Math.ceil(rx) + 1; dx++) {
      const out = (dx * dx) / ((rx + 1) * (rx + 1)) + (dy * dy) / ((ry + 1) * (ry + 1));
      const inn = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (inn <= 1) {
        const d = dx + dy * 0.3 - split;
        px(ctx, cx + dx, cy + dy, 1, 1, d < -rx * 0.25 ? lit : d < rx * 0.16 ? mid : shd);
      } else if (outlined && out <= 1) {
        px(ctx, cx + dx, cy + dy, 1, 1, INK);
      }
    }
  }
}

function dither(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, a: string, b: string) {
  for (let y = 0; y < h; y++) {
    const t = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      px(ctx, x0 + x, y0 + y, 1, 1, t > (BAYER4[y & 3][x & 3] + 0.5) / 16 ? b : a);
    }
  }
}

function drawOnto(target: HTMLCanvasElement, source: HTMLCanvasElement) {
  if (target.width !== source.width) target.width = source.width;
  if (target.height !== source.height) target.height = source.height;
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(source, 0, 0);
}

const cache = new Map<string, HTMLCanvasElement>();
function cached(key: string, build: () => HTMLCanvasElement): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const built = build();
  cache.set(key, built);
  return built;
}

/* ============================================================================
   PANEL 01 — The Door (144 × 224)
   ============================================================================ */
export function drawP1Layer(layer: 'bg' | 'doorLeaf' | 'warmLight' | 'arm' | 'snow', target: HTMLCanvasElement) {
  const W = 144, H = 224;
  drawOnto(
    target,
    cached(`p1_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'bg') {
        dither(ctx, 0, 0, W, 80, '#101729', '#1b2944');
        dither(ctx, 0, 80, W, 144, '#1b2944', '#2e466b');
        // Subtle timber planks
        for (let y = 14; y < H; y += 16) px(ctx, 0, y, W, 2, 'rgba(12,18,30,0.45)');
        // Warm golden crack escaping doorway
        px(ctx, 84, 14, 34, 194, '#ffd98c');
        px(ctx, 90, 18, 22, 186, '#fff3cd');
        // Right dark foreground doorframe
        px(ctx, 118, 0, 26, H, '#201410');
        px(ctx, 118, 0, 2, H, GOLD_MID);
      } else if (layer === 'doorLeaf') {
        px(ctx, 8, 14, 80, 196, '#43281b');
        px(ctx, 6, 12, 84, 2, INK);
        px(ctx, 6, 210, 84, 2, INK);
        px(ctx, 6, 12, 2, 200, INK);
        px(ctx, 86, 12, 2, 200, INK);
        // Wood panels
        px(ctx, 16, 26, 60, 74, '#341e14');
        px(ctx, 16, 112, 60, 82, '#341e14');
        for (let y = 14; y < 210; y += 8) px(ctx, 82, y, 4, 4, '#69432f');
        // Brass handle plate & knob
        litEll(ctx, 74, 122, 6, 11, GOLD_LIT, GOLD_MID, '#8a612d', 1);
        litEll(ctx, 74, 122, 6, 6, '#fff2c8', GOLD_LIT, '#a67536', 1);
        // Tiny frost edge
        px(ctx, 86, 18, 2, 46, '#dce5f0');
      } else if (layer === 'warmLight') {
        const g = ctx.createRadialGradient(88, 122, 4, 88, 122, 64);
        g.addColorStop(0, 'rgba(255,232,175,0.65)');
        g.addColorStop(0.55, 'rgba(232,186,124,0.22)');
        g.addColorStop(1, 'rgba(232,186,124,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (layer === 'arm') {
        // Outstretched navy sleeve
        for (let i = 0; i < 66; i++) {
          const sx = -8 + i;
          const sy = 172 - Math.round(i * 0.56);
          px(ctx, sx, sy, 14, 22, NAVY_MID);
          px(ctx, sx, sy, 14, 5, NAVY_LIT);
          px(ctx, sx, sy, 14, 2, i > 42 ? GOLD_LIT : '#577aad'); // firelight rim
          px(ctx, sx, sy + 21, 14, 2, INK);
        }
        // Cream knit cuff
        litEll(ctx, 56, 142, 9, 13, FUR_LIT, FUR_MID, '#b6b0a6', 1);
        // Crimson mitten reaching toward handle
        litEll(ctx, 71, 132, 12, 9, SCARF_LIT, SCARF_MID, SCARF_SHD, 2);
        litEll(ctx, 64, 123, 5, 6, SCARF_LIT, SCARF_LIT, SCARF_MID, 1);
        px(ctx, 58, 132, 6, 3, GOLD_MID); // knit band
      } else if (layer === 'snow') {
        const pts = [[18, 42], [44, 88], [26, 136], [100, 62], [112, 152], [38, 192], [74, 34]];
        for (const [x, y] of pts) px(ctx, x, y, 2, 2, '#f0f5fa');
      }
      return c;
    }),
  );
}

/* ============================================================================
   PANEL 02 — Peeking Inside (200 × 168)
   ============================================================================ */
export function drawP2Layer(
  layer: 'bg' | 'torso' | 'scarf' | 'head' | 'pupils' | 'eyelids' | 'doorframeFg' | 'warmLight',
  target: HTMLCanvasElement,
) {
  const W = 200, H = 168;
  drawOnto(
    target,
    cached(`p2_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'bg') {
        dither(ctx, 0, 0, 120, H, '#101829', '#1f304c');
        dither(ctx, 120, 0, 80, H, '#2d3342', '#694025');
        // Soft warm bokeh glow inside cabin on right
        disc(ctx, 174, 48, 22, 'rgba(232,186,124,0.22)');
        disc(ctx, 184, 118, 16, 'rgba(217,140,85,0.26)');
      } else if (layer === 'torso') {
        litEll(ctx, 102, 162, 52, 34, NAVY_LIT, NAVY_MID, NAVY_SHD, 16);
        px(ctx, 132, 136, 3, 28, GOLD_LIT); // warm shoulder rim
      } else if (layer === 'scarf') {
        litEll(ctx, 100, 128, 34, 15, SCARF_SHD, SCARF_MID, SCARF_LIT, 6);
        px(ctx, 74, 132, 52, 3, GOLD_MID);
        litEll(ctx, 58, 146, 16, 18, SCARF_SHD, SCARF_SHD, SCARF_MID, 0);
      } else if (layer === 'head') {
        const cx = 104, cy = 82;
        // Back espresso hair
        litEll(ctx, cx - 2, cy + 2, 36, 34, HAIR_DARK, HAIR_DARK, HAIR_MID, 14);
        // Face with dramatic cold-left / warm-right split
        litEll(ctx, cx, cy, 29, 27, '#c7a498', SKIN_MID, SKIN_LIT, 8);
        // Blush cheek on warm right side
        litEll(ctx, cx + 18, cy + 10, 7, 4, '#e89680', '#e89680', '#e89680', 0, false);
        // Eyes sclera + dark upper lashes
        for (const sx of [-12, 12]) {
          const ex = cx + sx, ey = cy + 1;
          litEll(ctx, ex, ey, 7, 5.5, '#faf5ed', '#faf5ed', '#faf5ed', 0);
          px(ctx, ex - 6, ey - 5, 12, 2, INK);
        }
        // Subtle curious brows
        px(ctx, cx - 19, cy - 10, 12, 2, INK);
        px(ctx, cx + 7, cy - 11, 12, 2, INK);
        // Tiny nose & curious mouth
        px(ctx, cx + 4, cy + 6, 2, 5, SKIN_SHD);
        px(ctx, cx + 1, cy + 18, 8, 2, '#7d4436');
        // Tousled bangs
        for (const [bx, by, br] of [[-22, -16, 10], [-8, -22, 11], [10, -20, 10], [24, -14, 9]]) {
          litEll(ctx, cx + bx, cy + by, br, br - 2, HAIR_DARK, HAIR_DARK, HAIR_MID, 6, false);
        }
        // Knitted beanie + cream cuff
        litEll(ctx, cx, cy - 28, 32, 16, BEANIE_SHD, BEANIE_SHD, BEANIE_LIT, 8);
        litEll(ctx, cx, cy - 18, 34, 6, '#b7c6d8', '#dce5f0', '#fff7ec', 6);
        // Firelight rim along right hair/cheek edge
        px(ctx, cx + 27, cy - 6, 2, 18, GOLD_LIT);
      } else if (layer === 'pupils') {
        for (const ex of [92, 116]) {
          disc(ctx, ex + 2, 83, 3, '#2d1c16');
          px(ctx, ex + 3, 81, 2, 2, '#fff8ea');
        }
      } else if (layer === 'eyelids') {
        for (const ex of [92, 116]) {
          px(ctx, ex - 7, 81, 14, 5, SKIN_MID);
          px(ctx, ex - 7, 84, 14, 2, INK);
        }
      } else if (layer === 'warmLight') {
        const g = ctx.createLinearGradient(200, 70, 60, 100);
        g.addColorStop(0, 'rgba(255,222,158,0.58)');
        g.addColorStop(0.55, 'rgba(232,186,124,0.18)');
        g.addColorStop(1, 'rgba(232,186,124,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (layer === 'doorframeFg') {
        px(ctx, 0, 0, 48, H, '#1b110d');
        px(ctx, 48, 0, 2, H, GOLD_MID);
      }
      return c;
    }),
  );
}

/* Helper: draw cozy timber log cabin wall (zero noisy checkerboard dithering!) */
function drawTimberWall(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  for (let y = y0; y < y0 + h; y++) {
    const band = Math.floor((y - y0) / 10);
    const local = (y - y0) % 10;
    const base = band % 2 === 0 ? '#4d3122' : '#432a1d';
    const col = local === 0 ? '#5c3b29' : local === 9 ? '#261610' : base;
    px(ctx, x0, y, w, 1, col);
  }
}

/* Helper: draw tall New Year's Midnight Grandfather Clock + Star Lanterns & Balloons */
function drawMidnightClockAndLanterns(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale = 1,
) {
  const s = (n: number) => Math.round(n * scale);
  // Balloon strings
  px(ctx, cx - s(24), baseY - s(76), 1, s(60), 'rgba(232,186,124,0.45)');
  px(ctx, cx + s(24), baseY - s(82), 1, s(66), 'rgba(232,186,124,0.45)');
  // Floating champagne-gold & midnight-navy balloons
  disc(ctx, cx - s(24), baseY - s(76), Math.max(4, s(7)), GOLD_MID);
  px(ctx, cx - s(26), baseY - s(79), Math.max(1, s(2)), Math.max(1, s(2)), '#fff5d4');
  disc(ctx, cx + s(24), baseY - s(82), Math.max(4, s(8)), '#273d66');
  px(ctx, cx + s(22), baseY - s(85), Math.max(1, s(2)), Math.max(1, s(2)), '#9bd6ff');
  disc(ctx, cx + s(20), baseY - s(66), Math.max(3, s(5)), '#d9988c');

  // Walnut grandfather clock base & case
  px(ctx, cx - s(18), baseY - s(14), s(36), s(14), '#2f1c14');
  px(ctx, cx - s(14), baseY - s(68), s(28), s(56), '#462a1d');
  px(ctx, cx - s(12), baseY - s(66), s(24), s(52), '#331e15');
  px(ctx, cx - s(14), baseY - s(68), Math.max(1, s(2)), s(56), '#623d2a');
  // Glass pendulum window & gleaming brass bob
  px(ctx, cx - s(8), baseY - s(62), s(16), s(44), '#1c120e');
  px(ctx, cx - 1, baseY - s(60), 2, s(28), '#c89b56');
  disc(ctx, cx, baseY - s(28), Math.max(3, s(4)), GOLD_MID);
  px(ctx, cx - 1, baseY - s(29), 1, 1, '#fff5d4');

  // Clock hood & carved pediment
  px(ctx, cx - s(18), baseY - s(96), s(36), s(29), '#4e2f20');
  px(ctx, cx - s(20), baseY - s(98), s(40), Math.max(2, s(3)), '#6a422d');
  px(ctx, cx - s(14), baseY - s(103), s(28), s(6), '#4e2f20');
  // Radiant golden finial star atop clock
  const sy = baseY - s(110);
  const sg = ctx.createRadialGradient(cx, sy, 1, cx, sy, s(18));
  sg.addColorStop(0, 'rgba(255,244,196,0.9)');
  sg.addColorStop(0.45, 'rgba(232,186,124,0.34)');
  sg.addColorStop(1, 'rgba(232,186,124,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - s(20), sy - s(20), s(40), s(40));
  px(ctx, cx - 1, sy - s(5), 2, s(10), '#ffe69e');
  px(ctx, cx - s(5), sy - 1, s(10), 2, '#ffe69e');
  px(ctx, cx - 2, sy - 2, 4, 4, '#fff8de');

  // Glowing cream-and-gold clock face reading 12:00
  disc(ctx, cx, baseY - s(82), Math.max(6, s(11)), '#c99b56');
  disc(ctx, cx, baseY - s(82), Math.max(5, s(9)), '#f6efe0');
  px(ctx, cx - 1, baseY - s(89), 2, s(8), INK);
  px(ctx, cx - 1, baseY - s(82), s(3), 1, '#b88236');

  // Flanking golden paper star lanterns
  for (const lx of [cx - s(28), cx + s(28)]) {
    const ly = baseY - s(96);
    px(ctx, lx - 1, ly - s(5), 2, s(10), '#ffe69e');
    px(ctx, lx - s(5), ly - 1, s(10), 2, '#ffe69e');
    disc(ctx, lx, ly, Math.max(2, s(2)), '#fff8de');
  }
}

/* Helper: draw tufted midnight-navy velvet wingback armchair */
function drawWingbackChair(ctx: CanvasRenderingContext2D, cx: number, floorY: number, scale = 1) {
  const s = (n: number) => Math.round(n * scale);
  // Chair shadow
  litEll(ctx, cx, floorY + 2, s(34), s(6), 'rgba(18,10,6,0.44)', 'rgba(18,10,6,0.44)', 'rgba(18,10,6,0.44)', 0, false);
  // Wooden legs
  px(ctx, cx - s(24), floorY - s(10), s(5), s(12), '#281711');
  px(ctx, cx + s(19), floorY - s(10), s(5), s(12), '#281711');
  // High wingback velvet body
  px(ctx, cx - s(28), floorY - s(64), s(56), s(52), '#243554');
  px(ctx, cx - s(24), floorY - s(70), s(48), s(10), '#2b4066');
  // Gold stitched top trim
  px(ctx, cx - s(23), floorY - s(69), s(46), 1, 'rgba(232,186,124,0.55)');
  // Wing sides
  px(ctx, cx - s(32), floorY - s(56), s(8), s(36), '#1b2842');
  px(ctx, cx + s(24), floorY - s(56), s(8), s(36), '#1b2842');
  // Outlines
  px(ctx, cx - s(33), floorY - s(56), 1, s(38), INK);
  px(ctx, cx + s(32), floorY - s(56), 1, s(38), INK);
  // Cushioned armrests & seat
  px(ctx, cx - s(34), floorY - s(32), s(10), s(24), '#293d5e');
  px(ctx, cx + s(24), floorY - s(32), s(10), s(24), '#293d5e');
  px(ctx, cx - s(24), floorY - s(24), s(48), s(15), '#2f456b');
  px(ctx, cx - s(24), floorY - s(25), s(48), 1, '#4a6899');
  px(ctx, cx - s(26), floorY - s(10), s(52), 2, INK);
}

/* ============================================================================
   PANEL 03 — Over-the-Shoulder Cabin Reveal (288 × 144)
   ============================================================================ */
export function drawP3Layer(layer: 'bg' | 'fireFlames' | 'doorframeFg', target: HTMLCanvasElement) {
  const W = 288, H = 144;
  drawOnto(
    target,
    cached(`p3_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'bg') {
        drawTimberWall(ctx, 0, 0, W, 98);
        // Ceiling beam & vertical posts
        px(ctx, 0, 0, W, 8, '#24140f');
        for (const bx of [100, 192, 272]) px(ctx, bx, 0, 5, 98, '#2a1812');
        // Floorboards
        for (let y = 98; y < H; y++) {
          px(ctx, 0, y, W, 1, y < 118 ? '#3d2419' : '#4e3021');
          if ((y - 98) % 9 === 0) px(ctx, 0, y, W, 1, '#24140e');
        }
        // Braided New Year's rug (midnight navy, champagne gold, warm plum)
        litEll(ctx, 162, 126, 72, 14, '#253759', '#1d2d4a', '#162238', 0, false);
        litEll(ctx, 162, 126, 62, 10, '#e8ba7c', '#e8ba7c', '#c9964e', 0, false);
        litEll(ctx, 162, 126, 56, 8, '#5c3340', '#4f2b36', '#3d212a', 0, false);
        litEll(ctx, 162, 126, 44, 6, '#253759', '#1d2d4a', '#162238', 0, false);
        // Frosty window with tiny distant firework sparks
        px(ctx, 108, 22, 46, 44, '#14223a');
        px(ctx, 108, 52, 46, 14, '#8daacd');
        px(ctx, 118, 30, 1, 1, '#f0ebdf');
        px(ctx, 138, 36, 2, 2, '#dce5f0');
        px(ctx, 121, 32, 2, 2, '#ffe694');
        px(ctx, 117, 30, 1, 1, '#8fd8ff');
        px(ctx, 126, 31, 1, 1, '#f79aa0');
        px(ctx, 142, 29, 2, 2, '#d9c2ff');
        px(ctx, 106, 20, 50, 2, INK);
        px(ctx, 130, 22, 2, 44, '#362016');
        px(ctx, 108, 43, 46, 2, '#362016');
        // Stone fireplace
        px(ctx, 40, 28, 52, 70, '#3e3f49');
        for (let r = 0; r < 6; r++) {
          for (let col = 0; col < 3; col++) {
            px(ctx, 42 + col * 16, 30 + r * 11, 14, 9, (r + col) % 2 === 0 ? '#50505b' : '#34353f');
          }
        }
        px(ctx, 36, 56, 60, 6, '#392217');
        px(ctx, 50, 74, 32, 24, '#170f0c');
        // New Year's midnight grandfather clock + star lanterns + presents
        drawMidnightClockAndLanterns(ctx, 232, 110, 0.86);
        px(ctx, 202, 100, 15, 13, '#273d66');
        px(ctx, 209, 100, 2, 13, GOLD_MID);
        px(ctx, 219, 96, 18, 17, '#dfd6c3');
        px(ctx, 227, 96, 3, 17, '#d49b4b');
        px(ctx, 239, 102, 15, 11, '#563452');
        px(ctx, 246, 102, 2, 11, '#f0b3a0');
        // Cozy tufted wingback chair & pixel Santa reading list
        drawWingbackChair(ctx, 162, 114, 0.72);
        litEll(ctx, 162, 92, 15, 15, COAT_LIT, COAT_MID, COAT_SHD, 4);
        px(ctx, 159, 80, 6, 26, FUR_LIT);
        litEll(ctx, 162, 72, 9, 8, SKIN_LIT, SKIN_MID, SKIN_SHD, 2);
        litEll(ctx, 162, 78, 10, 6, FUR_LIT, FUR_MID, '#bdb3a8', 2);
        litEll(ctx, 162, 64, 10, 4, COAT_LIT, COAT_MID, COAT_SHD, 2);
        px(ctx, 152, 67, 20, 3, FUR_LIT);
        px(ctx, 148, 86, 12, 9, '#f0ebdf');
        // Warm fireplace light wash
        const g = ctx.createRadialGradient(66, 86, 8, 96, 96, 122);
        g.addColorStop(0, 'rgba(255,214,140,0.46)');
        g.addColorStop(1, 'rgba(217,140,85,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else if (layer === 'fireFlames') {
        px(ctx, 56, 84, 20, 12, '#d96d36');
        px(ctx, 60, 78, 12, 10, GOLD_MID);
        px(ctx, 63, 82, 6, 8, '#fff2c4');
      } else if (layer === 'doorframeFg') {
        px(ctx, 0, 0, 30, H, '#170f0b');
        px(ctx, 30, 0, 2, H, GOLD_MID);
        litEll(ctx, 28, 122, 22, 28, NAVY_SHD, NAVY_SHD, NAVY_MID, 14);
        disc(ctx, 32, 92, 13, HAIR_DARK);
        px(ctx, 43, 86, 2, 14, GOLD_LIT);
      }
      return c;
    }),
  );
}

/* ============================================================================
   PANEL 04 — Eyes Realization Close-up Strip (224 × 76)
   ============================================================================ */
export function drawP4Layer(layer: 'base' | 'eyebrows' | 'eyelids' | 'eyeReflections', target: HTMLCanvasElement) {
  const W = 224, H = 76;
  drawOnto(
    target,
    cached(`p4_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'base') {
        dither(ctx, 0, 0, W, H, SKIN_MID, SKIN_LIT);
        px(ctx, 0, 0, W, 12, '#dce5f0');
        px(ctx, 0, 12, W, 2, INK);
        for (let y = 12; y < H; y++) {
          const lw = 38 - Math.floor(y * 0.2);
          px(ctx, 0, y, lw, 1, HAIR_DARK);
          px(ctx, W - lw, y, lw, 1, HAIR_DARK);
        }
        px(ctx, 98, 12, 16, 12, HAIR_DARK);
        px(ctx, 114, 12, 12, 8, HAIR_MID);
        for (const ex of [72, 152]) {
          litEll(ctx, ex, 46, 20, 14, '#fffaf2', '#fffaf2', '#f0e8dd', 0);
          disc(ctx, ex + (ex < 112 ? 2 : -2), 46, 10, '#3a251d');
          disc(ctx, ex + (ex < 112 ? 2 : -2), 46, 5, '#1d1210');
        }
        litEll(ctx, 48, 68, 16, 7, '#e89680', '#e89680', '#e89680', 0, false);
        litEll(ctx, 176, 68, 16, 7, '#e89680', '#e89680', '#e89680', 0, false);
      } else if (layer === 'eyebrows') {
        px(ctx, 50, 22, 38, 4, INK);
        px(ctx, 136, 22, 38, 4, INK);
      } else if (layer === 'eyelids') {
        px(ctx, 50, 32, 44, 4, INK);
        px(ctx, 130, 32, 44, 4, INK);
      } else if (layer === 'eyeReflections') {
        for (const ex of [72, 152]) {
          px(ctx, ex - 6, 38, 5, 4, '#fff6e0');
          px(ctx, ex + 2, 50, 7, 3, GOLD_MID);
        }
      }
      return c;
    }),
  );
}

/* ============================================================================
   PANEL 05 — Santa Notices (320 × 180) — warm timber glow, NO noisy dots!
   ============================================================================ */
export function drawP5BgAndFx(layer: 'bg' | 'fireFlames' | 'listScroll' | 'arm', target: HTMLCanvasElement) {
  const W = 320, H = 180;
  drawOnto(
    target,
    cached(`p5_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'bg') {
        // Warm smooth timber-plank wall bathed in hearth glow
        drawTimberWall(ctx, 0, 0, W, H);
        const shade = ctx.createLinearGradient(0, 0, W, 0);
        shade.addColorStop(0, 'rgba(66,34,16,0.35)');
        shade.addColorStop(0.55, 'rgba(20,12,10,0.45)');
        shade.addColorStop(1, 'rgba(12,10,14,0.72)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, W, H);
        // Firelight radial glow from left
        const g = ctx.createRadialGradient(54, 108, 12, 54, 108, 146);
        g.addColorStop(0, 'rgba(255,214,136,0.52)');
        g.addColorStop(0.5, 'rgba(217,140,85,0.18)');
        g.addColorStop(1, 'rgba(217,140,85,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Warm champagne-gold & midnight-indigo New Year's lantern bokeh right
        disc(ctx, 272, 58, 18, 'rgba(232,186,124,0.32)');
        disc(ctx, 286, 86, 11, 'rgba(141,170,205,0.26)');
        disc(ctx, 258, 112, 14, 'rgba(255,224,154,0.36)');
        // Clean tufted wingback chair silhouette behind Santa
        drawWingbackChair(ctx, 168, 178, 1.85);
      } else if (layer === 'fireFlames') {
        px(ctx, 32, 128, 34, 24, '#d96e38');
        px(ctx, 38, 116, 22, 20, GOLD_MID);
        px(ctx, 44, 124, 10, 14, '#fff2c4');
      } else if (layer === 'listScroll') {
        px(ctx, 70, 134, 42, 44, '#f0ebdf');
        px(ctx, 68, 132, 46, 2, INK);
        px(ctx, 68, 132, 2, 48, INK);
        px(ctx, 110, 132, 2, 48, INK);
        for (let r = 0; r < 4; r++) px(ctx, 78, 144 + r * 8, 24 - (r % 2) * 8, 2, '#7d624c');
      } else if (layer === 'arm') {
        litEll(ctx, 224, 138, 18, 26, COAT_LIT, COAT_MID, COAT_SHD, 4);
        litEll(ctx, 232, 116, 12, 8, FUR_LIT, FUR_MID, '#bdb3a8', 1);
        litEll(ctx, 236, 102, 10, 11, SKIN_LIT, SKIN_MID, SKIN_SHD, 2);
      }
      return c;
    }),
  );
}

export function drawP5SantaPortrait(
  expression: SantaExpression,
  blinking: boolean,
  speaking: boolean,
  target: HTMLCanvasElement,
) {
  const W = 320, H = 180;
  if (target.width !== W) target.width = W;
  if (target.height !== H) target.height = H;
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  const frame = getSantaCutsceneFrame(expression, { blinking, speaking });
  const drawW = Math.round(PORTRAIT_W * 0.88);
  const drawH = Math.round(PORTRAIT_H * 0.88);
  ctx.drawImage(frame, Math.round((W - drawW) / 2) + 8, H - drawH + 4, drawW, drawH);
}

/* ============================================================================
   PANEL 06 — Cleaned-Up Wide Two-Shot Cabin Invitation (384 × 216)
   Reuses exact Santa portrait design, lush tree, tufted chair, cozy timber
   walls, rustic doorway, garland + lights, and expressive 3/4 traveler!
   ============================================================================ */
export function drawP6Layer(layer: 'bg' | 'santaArm' | 'playerGroup', target: HTMLCanvasElement) {
  const W = 384, H = 216;
  drawOnto(
    target,
    cached(`p6_v2_${layer}`, () => {
      const [c, ctx] = mk(W, H);
      if (layer === 'bg') {
        // 1. Warm horizontal timber log walls across entire room (NO noisy checkerboard!)
        drawTimberWall(ctx, 0, 0, W, 146);
        // Ceiling beam & vertical timber posts
        px(ctx, 0, 0, W, 10, '#24140f');
        for (const bx of [86, 198, 294]) {
          px(ctx, bx, 0, 7, 146, '#291711');
          px(ctx, bx + 7, 0, 1, 146, '#633f2b');
        }
        // New Year's gold & midnight-navy bunting pennants + warm fairy lights along top beam
        for (let x = 92; x < W - 8; x += 2) {
          const gy = 13 + Math.round(Math.sin(((x - 92) / 140) * Math.PI * 2) * 3);
          px(ctx, x, gy, 2, 1, GOLD_MID);
          if ((x - 92) % 12 === 0 && x < W - 16) {
            const pCol = ((x - 92) / 12) % 2 === 0 ? GOLD_MID : '#273d66';
            px(ctx, x, gy + 1, 7, 3, pCol);
            px(ctx, x + 1, gy + 4, 5, 2, pCol);
            px(ctx, x + 3, gy + 6, 1, 1, pCol);
          }
          if ((x - 92) % 24 === 0) px(ctx, x, gy + 1, 2, 2, '#fff5d4');
        }

        // 2. Warm wooden floorboards with perspective seams
        for (let y = 146; y < H; y++) {
          px(ctx, 0, y, W, 1, y < 170 ? '#3e251a' : y < 194 ? '#4d2f21' : '#351e15');
          if ((y - 146) % 11 === 0) px(ctx, 0, y, W, 1, '#22130d');
        }

        // 3. Frosty mullioned window in back center-left showing winter night & distant fireworks
        px(ctx, 114, 34, 58, 54, '#132038');
        px(ctx, 114, 72, 58, 16, '#8daacd');
        px(ctx, 114, 72, 58, 2, '#dce5f0');
        px(ctx, 126, 44, 1, 1, '#f0ebdf');
        px(ctx, 152, 48, 2, 2, '#dce5f0');
        // Tiny firework bursts in night sky
        px(ctx, 126, 51, 2, 2, '#ffe694');
        px(ctx, 122, 48, 1, 1, '#8fd8ff');
        px(ctx, 131, 49, 1, 1, '#f79aa0');
        px(ctx, 127, 46, 1, 1, '#fff5d4');
        px(ctx, 155, 42, 2, 2, '#d9c2ff');
        px(ctx, 152, 40, 1, 1, '#ffe694');
        px(ctx, 159, 44, 1, 1, '#8fd8ff');
        px(ctx, 110, 30, 66, 4, '#2f1c14');
        px(ctx, 110, 88, 66, 5, '#4c2f20');
        px(ctx, 110, 30, 4, 60, '#2f1c14');
        px(ctx, 172, 30, 4, 60, '#2f1c14');
        px(ctx, 141, 34, 3, 54, '#2f1c14');
        px(ctx, 114, 59, 58, 3, '#2f1c14');

        // 4. Rustic open wooden doorway on far left showing snowy pine night & firework sparks
        px(ctx, 0, 26, 62, 122, '#132138');
        // Distant moonlit snowy hill & pine silhouette outside
        px(ctx, 0, 124, 62, 24, '#8daacd');
        px(ctx, 0, 124, 62, 2, '#dce5f0');
        for (let r = 0; r < 22; r++) {
          const sp = Math.max(2, Math.round((r / 22) * 20));
          px(ctx, 18 - Math.floor(sp / 2), 96 + r, sp, 1, '#1a2f4d');
        }
        px(ctx, 12, 46, 2, 2, '#f0ebdf');
        px(ctx, 44, 62, 2, 2, '#dce5f0');
        px(ctx, 28, 38, 1, 1, '#f0ebdf');
        px(ctx, 35, 52, 2, 2, '#ffe694');
        px(ctx, 31, 49, 1, 1, '#f79aa0');
        px(ctx, 40, 50, 1, 1, '#8fd8ff');
        px(ctx, 36, 47, 1, 1, '#fff5d4');
        // Proper rustic timber doorframe trim + swung-open interior door leaf with wreath
        px(ctx, 0, 22, 68, 5, '#2b1a13');
        px(ctx, 60, 22, 8, 128, '#382218');
        px(ctx, 68, 22, 2, 128, '#6f4832'); // warm interior rim
        // Door leaf swung inward at left edge
        px(ctx, 0, 28, 12, 118, '#4e2f20');
        px(ctx, 11, 28, 2, 118, INK);
        // Subtle cool moonlight spilling softly onto floorboards (blends seamlessly!)
        const moonSpill = ctx.createLinearGradient(0, 146, 132, 180);
        moonSpill.addColorStop(0, 'rgba(141,170,205,0.38)');
        moonSpill.addColorStop(0.55, 'rgba(141,170,205,0.12)');
        moonSpill.addColorStop(1, 'rgba(141,170,205,0)');
        ctx.fillStyle = moonSpill;
        ctx.fillRect(0, 144, 140, 56);

        // 5. Rich braided midnight-navy / gold / plum rug under Santa
        litEll(ctx, 246, 178, 108, 21, '#253759', '#1d2d4a', '#162238', 0, false);
        litEll(ctx, 246, 178, 96, 17, '#e0b06e', '#e0b06e', '#b98847', 0, false);
        litEll(ctx, 246, 178, 90, 15, '#5c3340', '#4d2a35', '#3b2029', 0, false);
        litEll(ctx, 246, 178, 76, 12, '#253759', '#1d2d4a', '#162238', 0, false);

        // 6. New Year's midnight grandfather clock + star lanterns + wrapped presents right
        drawMidnightClockAndLanterns(ctx, 336, 158, 1.15);
        px(ctx, 294, 144, 22, 17, '#273d66');
        px(ctx, 303, 144, 4, 17, GOLD_MID);
        px(ctx, 318, 138, 24, 23, '#dfd6c3');
        px(ctx, 328, 138, 4, 23, '#d49b4b');
        px(ctx, 344, 148, 22, 14, '#563452');
        px(ctx, 353, 148, 4, 14, '#f0b3a0');

        // 7. Tufted crimson wingback armchair + High-Detail Santa Claus!
        drawWingbackChair(ctx, 250, 176, 1.12);
        // Boots resting on rug
        litEll(ctx, 236, 176, 7, 4, '#241a18', '#1b1210', '#120b09', 0);
        litEll(ctx, 264, 176, 7, 4, '#241a18', '#1b1210', '#120b09', 0);
        // Seated crimson coat body with cream trim & leather belt
        litEll(ctx, 250, 150, 26, 22, COAT_LIT, COAT_MID, COAT_SHD, 4);
        px(ctx, 245, 130, 10, 42, FUR_LIT);
        px(ctx, 228, 152, 44, 6, '#261a16'); // belt
        px(ctx, 245, 150, 10, 10, GOLD_LIT); // brass buckle
        px(ctx, 247, 152, 6, 6, '#261a16');
        px(ctx, 226, 166, 48, 5, FUR_LIT); // fur hem
        // Right resting arm on armrest
        litEll(ctx, 272, 144, 7, 12, COAT_MID, COAT_MID, COAT_SHD, 2);
        disc(ctx, 272, 156, 4, SKIN_MID);
        // Directly composite Santa's exact smiling portrait head from cutscenePortraits.ts!
        const santaFrame = getSantaCutsceneFrame('delighted', { blinking: false, speaking: false });
        // Crop tightly around head/beard/hat (x:28..196, y:14..148)
        ctx.drawImage(santaFrame, 28, 14, 168, 134, 214, 76, 72, 58);

        // 8. Soft golden hearthlight glow across right-center room
        const warm = ctx.createRadialGradient(232, 124, 16, 232, 124, 178);
        warm.addColorStop(0, 'rgba(255,222,158,0.34)');
        warm.addColorStop(0.55, 'rgba(217,140,85,0.12)');
        warm.addColorStop(1, 'rgba(217,140,85,0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, W, H);
      } else if (layer === 'santaArm') {
        // Natural curved welcoming left arm with cream fur cuff & warm open hand
        for (let i = 0; i < 22; i++) {
          const t = i / 21;
          const ax = Math.round(230 - t * 28);
          const ay = Math.round(138 - Math.sin(t * Math.PI * 0.7) * 14);
          disc(ctx, ax, ay, 5, t < 0.5 ? COAT_LIT : COAT_MID);
        }
        litEll(ctx, 200, 128, 6, 5, FUR_LIT, FUR_MID, '#bdb3a8', 1);
        litEll(ctx, 192, 124, 6, 5, SKIN_LIT, SKIN_MID, SKIN_SHD, 1);
        px(ctx, 188, 118, 2, 5, SKIN_LIT); // welcoming raised thumb
      } else if (layer === 'playerGroup') {
        // Detailed expressive 3/4-profile traveler matching Panel02PeekingFace!
        const cx = 86, by = 178;
        // Soft ground contact shadow
        litEll(ctx, cx, by + 2, 18, 5, 'rgba(14,10,8,0.44)', 'rgba(14,10,8,0.44)', 'rgba(14,10,8,0.44)', 0, false);
        // Legs & cozy winter boots
        px(ctx, cx - 8, by - 18, 6, 16, NAVY_SHD);
        px(ctx, cx + 2, by - 18, 6, 16, NAVY_MID);
        litEll(ctx, cx - 4, by - 2, 6, 3, '#3a2419', '#2b1a12', '#20130d', 0);
        litEll(ctx, cx + 6, by - 2, 6, 3, '#4c3022', '#3a2419', '#261710', 0);
        // Navy winter coat with cream fur hem & warm hearth rim highlight on right edge
        litEll(ctx, cx, by - 36, 15, 22, NAVY_SHD, NAVY_MID, NAVY_LIT, 5);
        px(ctx, cx - 13, by - 18, 26, 4, FUR_LIT);
        px(ctx, cx + 13, by - 48, 2, 28, GOLD_LIT); // warm cabin rim light
        // Slight bent arm wearing crimson mitten
        px(ctx, cx - 4, by - 42, 6, 14, NAVY_LIT);
        disc(ctx, cx + 2, by - 28, 4, SCARF_LIT);
        // Layered crimson scarf with gold stripe & trailing tail
        litEll(ctx, cx - 10, by - 48, 10, 4, SCARF_SHD, SCARF_MID, SCARF_MID, 0);
        litEll(ctx, cx, by - 54, 14, 6, SCARF_SHD, SCARF_MID, SCARF_LIT, 3);
        px(ctx, cx - 10, by - 52, 20, 2, GOLD_MID);
        // 3/4 expressive head facing Santa (right!)
        litEll(ctx, cx - 1, by - 68, 13, 12, HAIR_DARK, HAIR_DARK, HAIR_MID, 4);
        litEll(ctx, cx + 2, by - 67, 11, 10, SKIN_SHD, SKIN_MID, SKIN_LIT, 2);
        // Rosy cheek + crisp dark eye + white catchlight + small gentle mouth
        px(ctx, cx + 7, by - 64, 3, 2, '#e69782');
        px(ctx, cx + 6, by - 69, 3, 3, '#241815');
        px(ctx, cx + 7, by - 69, 1, 1, '#fff8ea');
        px(ctx, cx + 5, by - 61, 4, 1, '#7d4436');
        // Dark espresso tousled hair fringe
        px(ctx, cx - 9, by - 74, 18, 4, HAIR_DARK);
        px(ctx, cx - 10, by - 70, 5, 8, HAIR_DARK);
        // Knitted slate beanie, cream cuff & pom-pom
        litEll(ctx, cx, by - 79, 13, 8, BEANIE_SHD, BEANIE_SHD, BEANIE_LIT, 4);
        litEll(ctx, cx, by - 74, 14, 3, '#b8c8da', '#dce5f0', '#fff7ec', 4);
        disc(ctx, cx - 10, by - 84, 3.5, '#dce5f0');
      }
      return c;
    }),
  );
}
