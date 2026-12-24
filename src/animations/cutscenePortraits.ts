import type { SantaExpression } from '../types/narrative';

/**
 * High-detail close-up pixel-art portrait renderer for Santa cutscenes.
 * Inspired by Until Then's expressive close-up pixel-art dialogue shots:
 *   • Native 192 × 168 pixel grid rendered razor-sharp (`image-rendering: pixelated`)
 *   • Warm dark-umber outlines (#241612) instead of harsh black
 *   • Strong two-tone directional firelight shading (bright warm hearth light on
 *     the left half, cozy deep shadow on the right half)
 *   • 7 expressions + blinking + subtle speaking mouth animation
 */

export const PORTRAIT_W = 192;
export const PORTRAIT_H = 168;

const OUTLINE = '#241612';
const COAT_LIT = '#b9483d';
const COAT_MID = '#91322c';
const COAT_SHD = '#61201c';
const FUR_LIT = '#fff6ea';
const FUR_MID = '#e9dfd2';
const FUR_SHD = '#bdb3a8';
const SKIN_LIT = '#f9dec0';
const SKIN_MID = '#ecc09a';
const SKIN_SHD = '#c99270';
const BLUSH_LIT = '#eb9d86';
const BLUSH_SHD = '#c87765';
const BEARD_LIT = '#fff7ec';
const BEARD_MID = '#e8dfd4';
const BEARD_SHD = '#beb5aa';
const GOLD_LIT = '#ffd996';
const GOLD_SHD = '#b88542';
const EYE_DARK = '#2a1a14';
const EYE_IRIS = '#4a2e22';
const CATCH = '#fff9ee';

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
      const n = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (n <= 1) {
        ctx.fillStyle = fill(dx, dy);
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

/** Draw an outlined pixel ellipse with directional lighting split */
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
        // Diagonal two-tone firelight split from upper-left
        const diag = dx + dy * 0.35 - splitOffset;
        ctx.fillStyle = diag < -rx * 0.25 ? litColor : diag < rx * 0.16 ? midColor : shdColor;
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
  const steps = Math.max(24, Math.ceil((rx + ry) * 2.4));
  for (let i = 0; i <= steps; i++) {
    const a = startA + ((endA - startA) * i) / steps;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(cy + Math.sin(a) * ry);
    ctx.fillRect(x, y, thickness, thickness);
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

  const cx = 92; // slightly left-of-center so speech bubble sits naturally on the right

  // --- 1. Crimson velvet shoulders & coat ---
  for (let y = 122; y < PORTRAIT_H; y++) {
    const p = (y - 122) / (PORTRAIT_H - 122);
    const halfW = Math.round(52 + Math.sin(p * Math.PI * 0.52) * 34);
    px(ctx, cx - halfW - 1, y, 2, 1, OUTLINE);
    px(ctx, cx + halfW - 1, y, 2, 1, OUTLINE);
    for (let x = cx - halfW; x < cx + halfW; x++) {
      const dx = x - cx;
      const col = dx < -18 ? COAT_LIT : dx < 16 ? COAT_MID : COAT_SHD;
      px(ctx, x, y, 1, 1, col);
    }
    // Crisp coat rim highlight on left shoulder from fireplace
    if (y < 154) {
      px(ctx, cx - halfW + 1, y, 2, 1, '#e89364');
    }
  }
  // Shoulder top curve outline
  drawArc(ctx, cx, 148, 72, 26, Math.PI * 1.12, Math.PI * 1.88, 2, OUTLINE);

  // Coat collar fur trim
  drawLitEllipse(ctx, cx - 26, 130, 18, 10, FUR_LIT, FUR_MID, FUR_SHD, -2);
  drawLitEllipse(ctx, cx + 26, 130, 18, 10, FUR_LIT, FUR_MID, FUR_SHD, -8);

  // Center coat button / fur strip
  px(ctx, cx - 8, 132, 16, 36, FUR_MID);
  px(ctx, cx - 8, 132, 6, 36, FUR_LIT);
  px(ctx, cx + 2, 132, 6, 36, FUR_SHD);

  // --- 2. Droopy Santa cap back fold (hanging over right side) ---
  for (let y = 16; y <= 66; y++) {
    const p = (y - 16) / 50;
    const lx = cx - 42 + Math.round((1 - Math.sin(p * Math.PI * 0.6)) * 22);
    const rx = cx + 44 + Math.round(Math.pow(p, 1.3) * 32);
    px(ctx, lx - 1, y, 2, 1, OUTLINE);
    px(ctx, rx, y, 2, 1, OUTLINE);
    for (let x = lx; x < rx; x++) {
      const dx = x - cx;
      const col = dx < -10 ? COAT_LIT : dx < 18 ? COAT_MID : COAT_SHD;
      px(ctx, x, y, 1, 1, col);
    }
  }
  // Soft top cap crown arc
  drawArc(ctx, cx + 4, 48, 44, 30, Math.PI * 1.05, Math.PI * 1.9, 2, OUTLINE);
  // Warm firelight highlight along left edge of cap
  drawArc(ctx, cx + 2, 49, 41, 27, Math.PI * 1.08, Math.PI * 1.48, 2, '#ec986c');
  // Fluffy cap pom-pom on right droop
  drawLitEllipse(ctx, cx + 74, 68, 12, 11, FUR_LIT, FUR_MID, FUR_SHD, -5);

  // --- 3. Flowing expressive beard backdrop ---
  drawLitEllipse(ctx, cx, 118, 46, 34, BEARD_LIT, BEARD_MID, BEARD_SHD, -2);
  drawLitEllipse(ctx, cx - 26, 108, 24, 22, BEARD_LIT, BEARD_MID, BEARD_SHD, 2);
  drawLitEllipse(ctx, cx + 26, 108, 24, 22, BEARD_LIT, BEARD_MID, BEARD_SHD, -8);

  // --- 4. Warm ears peeking from sides ---
  drawLitEllipse(ctx, cx - 39, 80, 7, 10, SKIN_LIT, SKIN_LIT, SKIN_MID, 2);
  drawLitEllipse(ctx, cx + 39, 80, 7, 10, SKIN_MID, SKIN_SHD, SKIN_SHD, -4);

  // --- 5. Expressive head / face with two-tone firelight split ---
  drawLitEllipse(ctx, cx, 78, 37, 34, SKIN_LIT, SKIN_MID, SKIN_SHD, 4);

  // Subtle side hair curls
  drawLitEllipse(ctx, cx - 35, 68, 8, 12, FUR_LIT, FUR_MID, FUR_SHD, 2);
  drawLitEllipse(ctx, cx + 35, 68, 8, 12, FUR_MID, FUR_SHD, FUR_SHD, -5);

  // Rosy warm cheeks (stronger on lit side like reference)
  drawEllipse(ctx, cx - 20, 88, 9, 5, () => BLUSH_LIT);
  drawEllipse(ctx, cx + 20, 88, 9, 5, () => BLUSH_SHD);

  // --- 6. Fluffy lower beard overlap below chin ---
  drawEllipse(ctx, cx, 114, 34, 21, (dx, dy) =>
    dx + dy * 0.25 < -4 ? BEARD_LIT : dx + dy * 0.25 < 10 ? BEARD_MID : BEARD_SHD,
  );
  drawEllipse(ctx, cx - 18, 110, 15, 13, (dx) => (dx < 2 ? BEARD_LIT : BEARD_MID));
  drawEllipse(ctx, cx + 18, 110, 15, 13, (dx) => (dx < -4 ? BEARD_MID : BEARD_SHD));

  // --- 7. Fluffy cap fur brim framing forehead ---
  drawLitEllipse(ctx, cx, 50, 44, 12, FUR_LIT, FUR_MID, FUR_SHD, 0);
  drawLitEllipse(ctx, cx - 28, 52, 16, 10, FUR_LIT, FUR_LIT, FUR_MID, 2);
  drawLitEllipse(ctx, cx + 28, 52, 16, 10, FUR_MID, FUR_SHD, FUR_SHD, -6);

  // Gentle shadow cast under hat brim onto forehead
  for (let x = cx - 31; x <= cx + 31; x++) {
    px(ctx, x, 60, 1, 2, x < cx + 2 ? 'rgba(182,118,86,0.34)' : 'rgba(130,78,56,0.36)');
  }

  // --- 8. Expressive Eyes (Until Then-inspired large expressive eyes) ---
  const gazeX = expression === 'searching' ? 3 : expression === 'thinking' ? -2 : 0;
  const gazeY = expression === 'checking_list' ? 2 : 0;
  const happyEyes = expression === 'delighted' || expression === 'fond' || opts.blinking;

  for (const side of [-1, 1] as const) {
    const ex = cx + side * 16;
    const ey = 77;
    if (happyEyes) {
      // Warm joyful smiling crescent eyes (echoing screenshot 3!)
      drawArc(ctx, ex, ey + 2, 8, 5, Math.PI * 1.12, Math.PI * 1.88, 2, OUTLINE);
      drawArc(ctx, ex, ey + 1, 7, 4, Math.PI * 1.18, Math.PI * 1.82, 1, EYE_DARK);
    } else {
      const openH = expression === 'surprised' ? 7 : 5;
      // Sclera
      drawEllipse(ctx, ex, ey, 8, openH, () => '#faf5ed');
      // Thick upper lash arc
      drawArc(ctx, ex, ey + 1, 8, openH + 1, Math.PI * 1.08, Math.PI * 1.92, 2, OUTLINE);
      // Warm lower lid crease
      px(ctx, ex - 5, ey + openH, 10, 1, '#9e6c54');
      // Expressive iris + pupil
      const ix = ex + gazeX;
      const iy = ey + gazeY;
      drawEllipse(ctx, ix, iy, 4.2, openH - 1.2, (_dx, dy) => (dy < -1 ? EYE_DARK : EYE_IRIS));
      drawEllipse(ctx, ix, iy, 2.2, 2.4, () => EYE_DARK);
      // Crisp anime-pixel catchlight
      px(ctx, ix - 2, iy - 3, 2, 2, CATCH);
      px(ctx, ix + 1, iy + 1, 1, 1, 'rgba(255,245,220,0.6)');
    }
  }

  // --- 9. Round Gold Wire Spectacles ---
  drawArc(ctx, cx - 16, 79, 12, 10, 0, Math.PI * 2, 1, GOLD_LIT);
  drawArc(ctx, cx + 16, 79, 12, 10, 0, Math.PI * 2, 1, GOLD_SHD);
  px(ctx, cx - 4, 78, 8, 1, GOLD_LIT);
  px(ctx, cx - 34, 77, 7, 1, GOLD_LIT);
  px(ctx, cx + 27, 77, 7, 1, GOLD_SHD);

  // --- 10. Fluffy Expressive Eyebrows ---
  const lLift = expression === 'surprised' ? -5 : expression === 'thinking' ? -3 : expression === 'checking_list' ? 2 : 0;
  const rLift = expression === 'surprised' ? -5 : expression === 'thinking' ? 2 : expression === 'checking_list' ? 1 : 0;
  drawLitEllipse(ctx, cx - 16, 64 + lLift, 9, 3.2, FUR_LIT, FUR_LIT, FUR_MID, 1);
  drawLitEllipse(ctx, cx + 16, 64 + rLift, 9, 3.2, FUR_MID, FUR_SHD, FUR_SHD, -3);

  // --- 11. Warm Nose with nose-bridge shadow line ---
  px(ctx, cx - 1, 79, 2, 6, SKIN_SHD);
  drawLitEllipse(ctx, cx, 87, 7, 5.2, '#f4b99d', '#e49d80', '#c0785e', 1);
  px(ctx, cx - 3, 85, 2, 1, '#fff0e0'); // tiny nose highlight

  // --- 12. Mouth (animates smoothly while speaking!) ---
  const mx = cx;
  const my = 101;
  if (expression === 'delighted' || opts.speaking) {
    // Open warm talking smile / hearty laugh
    const mh = expression === 'delighted' ? 7 : 4;
    drawEllipse(ctx, mx, my + 1, 9, mh, (_dx, dy) => (dy < -1 ? '#faf5ed' : '#7a332b'));
    drawArc(ctx, mx, my, 9, mh + 1, Math.PI * 0.1, Math.PI * 0.9, 1, OUTLINE);
  } else if (expression === 'surprised') {
    drawEllipse(ctx, mx, my + 2, 5, 6, () => '#6c2b24');
    drawArc(ctx, mx, my + 2, 5, 6, 0, Math.PI * 2, 1, OUTLINE);
  } else if (expression === 'thinking') {
    px(ctx, mx - 5, my + 2, 10, 2, '#7d4436');
  } else {
    drawArc(ctx, mx, my - 2, 11, 6, Math.PI * 0.2, Math.PI * 0.8, 2, '#7d4436');
  }

  // --- 13. Full Sweeping Mustache (overlapping upper mouth rim) ---
  drawLitEllipse(ctx, cx - 15, 95, 16, 7.5, BEARD_LIT, BEARD_LIT, BEARD_MID, 2);
  drawLitEllipse(ctx, cx + 15, 95, 16, 7.5, BEARD_MID, BEARD_SHD, BEARD_SHD, -5);

  // --- 14. Glowing parchment ledger edge when checking list / searching ---
  if (expression === 'checking_list' || expression === 'searching') {
    const sx = cx + 28;
    const sy = 114;
    // Scroll body
    for (let y = sy; y < sy + 44; y++) {
      for (let x = sx; x < sx + 48; x++) {
        const edge = x === sx || x === sx + 47 || y === sy || y === sy + 43;
        px(ctx, x, y, 1, 1, edge ? OUTLINE : x < sx + 22 ? '#f7f1e3' : '#dfd4bf');
      }
    }
    // Handwritten ink squiggles
    for (let row = 0; row < 4; row++) {
      px(ctx, sx + 8, sy + 10 + row * 8, 28 - (row % 2) * 8, 2, '#7d624c');
    }
    // Warm mittened hand holding scroll edge
    drawLitEllipse(ctx, sx + 4, sy + 24, 9, 8, '#c24d40', '#96342c', '#69201b', 1);
  }

  // Soft firelight rim glint along leftmost face edge
  drawArc(ctx, cx, 78, 36, 33, Math.PI * 0.82, Math.PI * 1.18, 1, '#ffe9c6');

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
