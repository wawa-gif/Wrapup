import type { SantaExpression } from '../types/narrative';

/**
 * Upgraded close-up pixel-art portrait renderer for WrapUp cutscenes.
 * Inspired by Until Then's expressive 2.5D close-up dialogue shots:
 *   • Native 224 × 196 pixel grid (`image-rendering: pixelated`)
 *   • Warm dark-umber outlines (#241612) — never harsh pure black
 *   • Dramatic two-tone directional hearth lighting (warm firelight left,
 *     cozy deep umber/crimson shadow right)
 *   • Organic layered beard tufts, cozy knit scarf texture, crow's-feet crinkles,
 *     dual eye catchlights, thoughtful hand pose & wax-sealed parchment ledger
 */

export const PORTRAIT_W = 224;
export const PORTRAIT_H = 196;

const OUTLINE = '#241612';
const COAT_LIT = '#bd4c40';
const COAT_MID = '#91322c';
const COAT_SHD = '#5e1e1a';
const COAT_RIM = '#f0a06e';
const KNIT_LIT = '#466a54';
const KNIT_SHD = '#263d30';
const FUR_LIT = '#fff7ec';
const FUR_MID = '#e9dfd2';
const FUR_SHD = '#b8afa4';
const SKIN_LIT = '#fce2c4';
const SKIN_MID = '#ecc09a';
const SKIN_SHD = '#c78f6c';
const BLUSH_LIT = '#eb9b84';
const BLUSH_SHD = '#c47563';
const BEARD_LIT = '#fff8ee';
const BEARD_MID = '#e7ddd1';
const BEARD_SHD = '#bbb2a7';
const GOLD_LIT = '#ffd996';
const GOLD_SHD = '#b5833e';
const EYE_DARK = '#2a1a14';
const EYE_IRIS = '#513223';
const CATCH = '#fff9ef';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: (dx: number, dy: number) => string,
) {
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
    for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
        ctx.fillStyle = fill(dx, dy);
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

function drawLitEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  litColor: string,
  midColor: string,
  shdColor: string,
  splitOffset = 2,
  withOutline = true,
) {
  for (let dy = -Math.ceil(ry) - 1; dy <= Math.ceil(ry) + 1; dy++) {
    for (let dx = -Math.ceil(rx) - 1; dx <= Math.ceil(rx) + 1; dx++) {
      const outer = (dx * dx) / ((rx + 1) * (rx + 1)) + (dy * dy) / ((ry + 1) * (ry + 1));
      const inner = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (inner <= 1) {
        const diag = dx + dy * 0.34 - splitOffset;
        ctx.fillStyle = diag < -rx * 0.24 ? litColor : diag < rx * 0.16 ? midColor : shdColor;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      } else if (withOutline && outer <= 1) {
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

function drawArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startA: number,
  endA: number,
  thickness: number,
  color: string,
) {
  ctx.fillStyle = color;
  const steps = Math.max(28, Math.ceil((rx + ry) * 2.6));
  for (let i = 0; i <= steps; i++) {
    const a = startA + ((endA - startA) * i) / steps;
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), thickness, thickness);
  }
}

export interface PortraitOptions {
  blinking?: boolean;
  speaking?: boolean;
}

const cache = new Map<string, HTMLCanvasElement>();

export function getSantaCutsceneFrame(
  expression: SantaExpression,
  opts: PortraitOptions = {},
): HTMLCanvasElement {
  const key = `${expression}_${opts.blinking ? 1 : 0}_${opts.speaking ? 1 : 0}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = PORTRAIT_W;
  c.height = PORTRAIT_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Subtle expressive head lean shifts matching reference poses
  const leanX = expression === 'searching' ? -4 : expression === 'fond' ? 3 : 0;
  const leanY = expression === 'delighted' ? -2 : expression === 'checking_list' ? 2 : 0;
  const cx = 104 + leanX;

  // --- 1. Crimson velvet shoulders & coat ---
  for (let y = 142; y < PORTRAIT_H; y++) {
    const p = (y - 142) / (PORTRAIT_H - 142);
    const halfW = Math.round(62 + Math.sin(p * Math.PI * 0.52) * 38);
    px(ctx, cx - halfW - 1, y, 2, 1, OUTLINE);
    px(ctx, cx + halfW - 1, y, 2, 1, OUTLINE);
    for (let x = cx - halfW; x < cx + halfW; x++) {
      const dx = x - cx;
      const col = dx < -22 ? COAT_LIT : dx < 18 ? COAT_MID : COAT_SHD;
      px(ctx, x, y, 1, 1, col);
    }
    // Warm hearth rim light along left shoulder edge
    if (y < 182) {
      px(ctx, cx - halfW + 1, y, 2, 1, COAT_RIM);
      px(ctx, cx - halfW + 3, y, 1, 1, '#d87654');
    }
    // Subtle velvet shoulder fold crease
    if (y > 158) {
      px(ctx, cx - 38 + Math.floor((y - 158) * 0.16), y, 1, 1, COAT_SHD);
      px(ctx, cx + 36 - Math.floor((y - 158) * 0.12), y, 1, 1, '#491613');
    }
  }
  drawArc(ctx, cx, 174, 86, 32, Math.PI * 1.12, Math.PI * 1.88, 2, OUTLINE);

  // Cozy hand-knitted pine scarf tucked inside collar
  for (let y = 142; y <= 156; y++) {
    for (let x = cx - 26; x <= cx + 26; x++) {
      const isKnit = ((x + y) & 3) === 0;
      px(ctx, x, y, 1, 1, x < cx - 2 ? (isKnit ? '#578267' : KNIT_LIT) : isKnit ? '#324f3e' : KNIT_SHD);
    }
  }

  // Fluffy collar fur trim & center strip
  drawLitEllipse(ctx, cx - 30, 148, 22, 12, FUR_LIT, FUR_MID, FUR_SHD, -2);
  drawLitEllipse(ctx, cx + 30, 148, 22, 12, FUR_LIT, FUR_MID, FUR_SHD, -8);
  px(ctx, cx - 9, 152, 18, 44, FUR_MID);
  px(ctx, cx - 9, 152, 7, 44, FUR_LIT);
  px(ctx, cx + 2, 152, 7, 44, FUR_SHD);
  // Subtle brass coat button
  drawLitEllipse(ctx, cx, 178, 4, 4, GOLD_LIT, GOLD_LIT, GOLD_SHD, 0);

  // --- 2. Droopy Santa cap hanging over right shoulder ---
  for (let y = 18 + leanY; y <= 78 + leanY; y++) {
    const p = (y - (18 + leanY)) / 60;
    const lx = cx - 48 + Math.round((1 - Math.sin(p * Math.PI * 0.6)) * 25);
    const rx = cx + 52 + Math.round(Math.pow(p, 1.28) * 38);
    px(ctx, lx - 1, y, 2, 1, OUTLINE);
    px(ctx, rx, y, 2, 1, OUTLINE);
    for (let x = lx; x < rx; x++) {
      const dx = x - cx;
      const col = dx < -12 ? COAT_LIT : dx < 20 ? COAT_MID : COAT_SHD;
      px(ctx, x, y, 1, 1, col);
    }
  }
  drawArc(ctx, cx + 5, 56 + leanY, 52, 36, Math.PI * 1.04, Math.PI * 1.9, 2, OUTLINE);
  drawArc(ctx, cx + 3, 57 + leanY, 49, 32, Math.PI * 1.08, Math.PI * 1.5, 2, COAT_RIM);
  // Organic cap droop fold crease
  drawArc(ctx, cx + 44, 54 + leanY, 22, 14, Math.PI * 1.15, Math.PI * 1.75, 1, '#4c1814');
  // Fluffy pom-pom
  drawLitEllipse(ctx, cx + 88, 79 + leanY, 14, 13, FUR_LIT, FUR_MID, FUR_SHD, -5);

  // --- 3. Flowing organic beard silhouette (layered tufts) ---
  drawLitEllipse(ctx, cx, 136 + leanY, 52, 38, BEARD_LIT, BEARD_MID, BEARD_SHD, -2);
  drawLitEllipse(ctx, cx - 32, 124 + leanY, 26, 26, BEARD_LIT, BEARD_MID, BEARD_SHD, 2);
  drawLitEllipse(ctx, cx + 32, 124 + leanY, 26, 26, BEARD_LIT, BEARD_MID, BEARD_SHD, -8);
  // Asymmetrical lower beard curl tuft
  drawLitEllipse(ctx, cx - 18, 162 + leanY, 16, 12, BEARD_LIT, BEARD_MID, BEARD_SHD, 1, false);
  drawLitEllipse(ctx, cx + 16, 161 + leanY, 17, 13, BEARD_MID, BEARD_SHD, BEARD_SHD, -4, false);

  // --- 4. Warm ears ---
  drawLitEllipse(ctx, cx - 45, 92 + leanY, 8, 12, SKIN_LIT, SKIN_LIT, SKIN_MID, 2);
  drawLitEllipse(ctx, cx + 45, 92 + leanY, 8, 12, SKIN_MID, SKIN_SHD, SKIN_SHD, -4);

  // --- 5. Expressive Face with sharp warm firelight split ---
  drawLitEllipse(ctx, cx, 90 + leanY, 43, 39, SKIN_LIT, SKIN_MID, SKIN_SHD, 5);

  // Side hair curls beneath cap brim
  drawLitEllipse(ctx, cx - 41, 79 + leanY, 10, 14, FUR_LIT, FUR_MID, FUR_SHD, 2);
  drawLitEllipse(ctx, cx + 41, 79 + leanY, 10, 14, FUR_MID, FUR_SHD, FUR_SHD, -5);

  // Subtle rosy warm cheeks
  drawEllipse(ctx, cx - 23, 102 + leanY, 10, 6, () => BLUSH_LIT);
  drawEllipse(ctx, cx + 23, 102 + leanY, 10, 6, () => BLUSH_SHD);

  // Soft beard overlap wrapping chin
  drawEllipse(ctx, cx, 131 + leanY, 39, 23, (dx, dy) =>
    dx + dy * 0.25 < -5 ? BEARD_LIT : dx + dy * 0.25 < 11 ? BEARD_MID : BEARD_SHD,
  );
  drawEllipse(ctx, cx - 21, 126 + leanY, 18, 15, (dx) => (dx < 2 ? BEARD_LIT : BEARD_MID));
  drawEllipse(ctx, cx + 21, 126 + leanY, 18, 15, (dx) => (dx < -4 ? BEARD_MID : BEARD_SHD));

  // --- 6. Fluffy Cap Brim ---
  drawLitEllipse(ctx, cx, 57 + leanY, 51, 14, FUR_LIT, FUR_MID, FUR_SHD, 0);
  drawLitEllipse(ctx, cx - 32, 60 + leanY, 19, 12, FUR_LIT, FUR_LIT, FUR_MID, 2);
  drawLitEllipse(ctx, cx + 32, 60 + leanY, 19, 12, FUR_MID, FUR_SHD, FUR_SHD, -6);

  // Warm brim contact shadow across forehead
  for (let x = cx - 37; x <= cx + 37; x++) {
    px(ctx, x, 69 + leanY, 1, 3, x < cx + 2 ? 'rgba(182,118,86,0.34)' : 'rgba(128,74,52,0.4)');
  }

  // --- 7. Expressive Anime-Pixel Eyes + Crow's Feet ---
  const gazeX = expression === 'searching' ? 4 : expression === 'thinking' ? -3 : 0;
  const gazeY = expression === 'checking_list' ? 3 : 0;
  const happyEyes = expression === 'delighted' || expression === 'fond' || opts.blinking;

  for (const side of [-1, 1] as const) {
    const ex = cx + side * 19;
    const ey = 89 + leanY;
    if (happyEyes) {
      drawArc(ctx, ex, ey + 2, 9.5, 6, Math.PI * 1.1, Math.PI * 1.9, 2, OUTLINE);
      drawArc(ctx, ex, ey + 1, 8.5, 5, Math.PI * 1.16, Math.PI * 1.84, 1, EYE_DARK);
      // Warm gentle crow's-feet crinkles
      px(ctx, ex + side * 11, ey - 1, 2, 1, '#a9725a');
      px(ctx, ex + side * 12, ey + 2, 2, 1, '#a9725a');
    } else {
      const openH = expression === 'surprised' ? 8 : 6;
      drawEllipse(ctx, ex, ey, 9.5, openH, () => '#faf5ed');
      drawArc(ctx, ex, ey + 1, 9.5, openH + 1, Math.PI * 1.06, Math.PI * 1.94, 2, OUTLINE);
      px(ctx, ex - 6, ey + openH, 12, 1, '#a5725a');
      const ix = ex + gazeX;
      const iy = ey + gazeY;
      drawEllipse(ctx, ix, iy, 5, openH - 1.3, (_dx, dy) => (dy < -1 ? EYE_DARK : EYE_IRIS));
      drawEllipse(ctx, ix, iy, 2.6, 2.8, () => EYE_DARK);
      // Dual catchlights (warm hearth reflection!)
      px(ctx, ix - 3, iy - 3, 2, 2, CATCH);
      px(ctx, ix + 1, iy + 1, 2, 1, '#ffd9a0');
    }
  }

  // --- 8. Round Gold Wire Spectacles with Glass Glint ---
  drawArc(ctx, cx - 19, 91 + leanY, 14, 12, 0, Math.PI * 2, 1, GOLD_LIT);
  drawArc(ctx, cx + 19, 91 + leanY, 14, 12, 0, Math.PI * 2, 1, GOLD_SHD);
  px(ctx, cx - 5, 90 + leanY, 10, 1, GOLD_LIT);
  px(ctx, cx - 40, 89 + leanY, 8, 1, GOLD_LIT);
  px(ctx, cx + 32, 89 + leanY, 8, 1, GOLD_SHD);
  // Subtle diagonal spectacle glint
  px(ctx, cx - 28, 84 + leanY, 2, 1, 'rgba(255,248,225,0.55)');
  px(ctx, cx - 26, 86 + leanY, 1, 1, 'rgba(255,248,225,0.45)');

  // --- 9. Expressive Fluffy Eyebrows ---
  const lLift = expression === 'surprised' ? -6 : expression === 'thinking' ? -4 : expression === 'checking_list' ? 2 : 0;
  const rLift = expression === 'surprised' ? -6 : expression === 'thinking' ? 2 : expression === 'checking_list' ? 1 : 0;
  drawLitEllipse(ctx, cx - 19, 74 + leanY + lLift, 11, 3.8, FUR_LIT, FUR_LIT, FUR_MID, 1);
  drawLitEllipse(ctx, cx + 19, 74 + leanY + rLift, 11, 3.8, FUR_MID, FUR_SHD, FUR_SHD, -3);

  // --- 10. Nose & directional nose-bridge shadow ---
  px(ctx, cx - 1, 91 + leanY, 2, 8, SKIN_SHD);
  drawLitEllipse(ctx, cx, 101 + leanY, 8, 6, '#f6bda1', '#e69f82', '#be775d', 1);
  px(ctx, cx - 3, 98 + leanY, 3, 2, '#fff2e4');

  // --- 11. Mouth (warm smile / laugh / speaking lip sync) ---
  const mx = cx;
  const my = 117 + leanY;
  if (expression === 'delighted' || opts.speaking) {
    const mh = expression === 'delighted' ? 8 : 5;
    drawEllipse(ctx, mx, my + 1, 10, mh, (_dx, dy) => (dy < -1 ? '#faf5ed' : '#7a332b'));
    drawArc(ctx, mx, my, 10, mh + 1, Math.PI * 0.1, Math.PI * 0.9, 1, OUTLINE);
  } else if (expression === 'surprised') {
    drawEllipse(ctx, mx, my + 2, 6, 7, () => '#6c2b24');
    drawArc(ctx, mx, my + 2, 6, 7, 0, Math.PI * 2, 1, OUTLINE);
  } else if (expression === 'thinking') {
    px(ctx, mx - 6, my + 2, 12, 2, '#7d4436');
  } else {
    drawArc(ctx, mx, my - 2, 12, 7, Math.PI * 0.2, Math.PI * 0.8, 2, '#7d4436');
  }

  // --- 12. Sweeping Full Mustache ---
  drawLitEllipse(ctx, cx - 18, 110 + leanY, 19, 8.5, BEARD_LIT, BEARD_LIT, BEARD_MID, 2);
  drawLitEllipse(ctx, cx + 18, 110 + leanY, 19, 8.5, BEARD_MID, BEARD_SHD, BEARD_SHD, -5);

  // --- 13. Pose props: Thoughtful hand (thinking) & Wax-sealed Ledger (checking_list/searching) ---
  if (expression === 'thinking') {
    drawLitEllipse(ctx, cx - 22, 140 + leanY, 10, 9, SKIN_LIT, SKIN_MID, SKIN_SHD, 2);
    px(ctx, cx - 24, 128 + leanY, 4, 8, SKIN_LIT);
  }

  if (expression === 'checking_list' || expression === 'searching') {
    const sx = cx + 32;
    const sy = 128 + leanY;
    for (let y = sy; y < sy + 54; y++) {
      for (let x = sx; x < sx + 56; x++) {
        const edge = x === sx || x === sx + 55 || y === sy || y === sy + 53;
        px(ctx, x, y, 1, 1, edge ? OUTLINE : x < sx + 26 ? '#f9f2e4' : '#e0d3bd');
      }
    }
    for (let row = 0; row < 5; row++) {
      px(ctx, sx + 9, sy + 11 + row * 8, 34 - (row % 2) * 10, 2, '#7d624c');
    }
    // Tiny crimson wax seal on ledger corner
    drawLitEllipse(ctx, sx + 43, sy + 42, 6, 6, '#bd4e44', '#8f3731', '#5a1e1a', 1);
    // Warm mittened hand holding scroll edge
    drawLitEllipse(ctx, sx + 4, sy + 28, 10, 9, COAT_LIT, COAT_MID, COAT_SHD, 1);
  }

  // Warm fireplace left-edge rim highlight on face
  drawArc(ctx, cx, 90 + leanY, 42, 38, Math.PI * 0.82, Math.PI * 1.18, 1, '#ffebd0');

  cache.set(key, c);
  return c;
}

export function renderSantaCutsceneCanvas(
  target: HTMLCanvasElement,
  expression: SantaExpression,
  opts: PortraitOptions = {},
): void {
  const frame = getSantaCutsceneFrame(expression, opts);
  const ctx = target.getContext('2d');
  if (!ctx) return;
  if (target.width !== PORTRAIT_W) target.width = PORTRAIT_W;
  if (target.height !== PORTRAIT_H) target.height = PORTRAIT_H;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PORTRAIT_W, PORTRAIT_H);
  ctx.drawImage(frame, 0, 0);
}
