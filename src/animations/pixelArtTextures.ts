import { Texture } from 'pixi.js';
import type { SantaExpression } from '../types/narrative';

/**
 * Until Then-inspired crisp 2D pixel-art world & character generator.
 * Native pixel canvas: 480 × 270 (16:9). All pixel textures use
 * `source.scaleMode = 'nearest'` so edges stay razor-sharp when upscaled,
 * while separate radial light-bloom textures add modern atmospheric lighting.
 */

export const PIXEL_W = 480;
export const PIXEL_H = 270;

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function toPixelTex(c: HTMLCanvasElement): Texture {
  const tex = Texture.from(c);
  tex.source.scaleMode = 'nearest';
  return tex;
}

function toSmoothTex(c: HTMLCanvasElement): Texture {
  return Texture.from(c);
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  y0: number,
  y1: number,
  colA: string,
  colB: string,
) {
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    for (let x = 0; x < w; x++) {
      const thresh = (BAYER4[y & 3][x & 3] + 0.5) / 16;
      ctx.fillStyle = t > thresh ? colB : colA;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawPixelPine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  width: number,
  dark: string,
  mid: string,
  snow: string,
  snowHighlight: string,
) {
  // Trunk
  px(ctx, cx - 2, baseY - 6, 4, 7, '#1b1a24');
  const tiers = 5;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const ty = baseY - 6 - Math.round(frac * (height - 14));
    const tw = Math.max(6, Math.round(width * (1 - frac * 0.65)));
    const th = Math.max(6, Math.round(height * 0.28));
    for (let row = 0; row < th; row++) {
      const span = Math.max(1, Math.round((row / th) * tw));
      const rx = cx - Math.floor(span / 2);
      const ry = ty - th + row;
      px(ctx, rx, ry, span, 1, row < th * 0.45 ? mid : dark);
      // Left-side snow dusting
      if (row <= 2 || row === Math.floor(th * 0.35)) {
        const capW = Math.max(1, Math.round(span * 0.85));
        px(ctx, rx, ry, capW, 1, snow);
        if (row <= 1 && capW > 2) px(ctx, rx + 1, ry, Math.max(1, Math.floor(capW * 0.45)), 1, snowHighlight);
      }
      // Subtle edge highlight
      if (span > 4 && row > 2) px(ctx, rx + span - 1, ry, 1, 1, snow);
    }
  }
}

function drawPixelCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

export interface PixelOutdoorTextures {
  sky: Texture;
  moon: Texture;
  mountainsFar: Texture;
  treesBack: Texture;
  midgroundHills: Texture;
  cabinBody: Texture;
  cabinWindowsGlow: Texture;
  cabinDoor: Texture;
  cabinLightSpill: Texture;
  foregroundSnow: Texture;
  footprint: Texture;
  walkFrames: Texture[];
  knockFrame: Texture;
  snowFlake: Texture;
  smokePuff: Texture;
  softGlow: Texture;
  sparkle: Texture;
}

export function createPixelOutdoorTextures(): PixelOutdoorTextures {
  const rand = seeded(20261225);

  // --- 1. Bayer-dithered midnight sky ---
  const [skyC, sCtx] = makeCanvas(PIXEL_W, PIXEL_H);
  drawDitherBand(sCtx, PIXEL_W, 0, 48, '#0c111d', '#101522');
  drawDitherBand(sCtx, PIXEL_W, 48, 108, '#101522', '#17233a');
  drawDitherBand(sCtx, PIXEL_W, 108, 168, '#17233a', '#1e2d49');
  drawDitherBand(sCtx, PIXEL_W, 168, 224, '#1e2d49', '#314b70');
  drawDitherBand(sCtx, PIXEL_W, 224, PIXEL_H, '#314b70', '#48658b');
  // Subtle horizontal pixel cloud streaks
  for (let i = 0; i < 18; i++) {
    const cx = Math.floor(rand() * PIXEL_W);
    const cy = 28 + Math.floor(rand() * 110);
    const cw = 26 + Math.floor(rand() * 68);
    px(sCtx, cx, cy, cw, 2, 'rgba(72,101,139,0.22)');
    px(sCtx, cx + 6, cy - 1, Math.max(8, cw - 14), 1, 'rgba(141,170,205,0.16)');
  }

  // --- 2. Crisp pixel crescent moon ---
  const [moonC, mCtx] = makeCanvas(44, 44);
  drawPixelCircle(mCtx, 22, 22, 11, '#dce5f0');
  drawPixelCircle(mCtx, 22, 22, 9, '#f0ebdf');
  drawPixelCircle(mCtx, 27, 18, 9, '#121a2d');

  // --- 3. Distant pixel mountains with moonlit ridges ---
  const [mtC, mtCtx] = makeCanvas(PIXEL_W + 64, PIXEL_H);
  const peaks: Array<[number, number, number]> = [
    [42, 130, 92], [116, 118, 108], [198, 134, 96], [278, 112, 118], [362, 126, 112], [446, 114, 126], [516, 136, 90],
  ];
  for (let x = 0; x < PIXEL_W + 64; x++) {
    let h = 196;
    for (const [pcx, py, hw] of peaks) {
      const d = Math.abs(x - pcx);
      if (d < hw) {
        const cand = py + Math.round((d / hw) * 76) + Math.round(Math.sin(x * 0.14) * 2);
        if (cand < h) h = cand;
      }
    }
    px(mtCtx, x, h, 1, PIXEL_H - h, '#1d2d47');
    px(mtCtx, x, h, 1, 6, '#3b567a');
    // Moonlight snow ridge on left faces
    for (const [pcx, py, hw] of peaks) {
      const dx = x - pcx;
      if (dx <= 0 && dx > -hw * 0.42 && Math.abs((py + Math.round((Math.abs(dx) / hw) * 76)) - h) <= 3) {
        px(mtCtx, x, h, 1, 2, '#8daacd');
        if (dx > -hw * 0.18) px(mtCtx, x, h, 1, 1, '#dce5f0');
      }
    }
  }

  // --- 4. Far pixel pine treeline ---
  const [tbC, tbCtx] = makeCanvas(PIXEL_W + 64, PIXEL_H);
  for (let x = 0; x < PIXEL_W + 64; x++) {
    const ry = 178 + Math.round(Math.sin(x * 0.015) * 6 + Math.cos(x * 0.032) * 3);
    px(tbCtx, x, ry, 1, PIXEL_H - ry, '#233654');
    px(tbCtx, x, ry, 1, 2, '#6283aa');
  }
  for (let i = 0; i < 30; i++) {
    const tx = 6 + i * 18 + Math.floor((rand() - 0.5) * 8);
    if (tx > 316 && tx < 424 && rand() > 0.3) continue; // gentle clearing behind cabin
    const th = 24 + Math.floor(rand() * 24);
    drawPixelPine(tbCtx, tx, 184 + Math.floor((rand() - 0.5) * 6), th, Math.round(th * 0.5), '#142034', '#1d2f4b', '#7b9ec3', '#c8d8ea');
  }

  // --- 5. Rolling dithered snow hills + curved pixel footpath ---
  const [mhC, mhCtx] = makeCanvas(PIXEL_W + 64, PIXEL_H);
  for (let x = 0; x < PIXEL_W + 64; x++) {
    const topY = 186 + Math.round(Math.sin(x * 0.012 + 0.5) * 8 + Math.cos(x * 0.025) * 3);
    px(mhCtx, x, topY, 1, 2, '#dce5f0');
    for (let y = topY + 2; y < PIXEL_H; y++) {
      const d = y - topY;
      let col = '#b8cde4';
      if (d > 56) col = '#537299';
      else if (d > 34) col = '#6f8eb5';
      else if (d > 14) col = '#8daacd';
      else if ((BAYER4[y & 3][x & 3] + 0.5) / 16 < d / 14) col = '#8daacd';
      px(mhCtx, x, y, 1, 1, col);
    }
  }

  // Winding snowy footpath leading to cabin steps (~360, 214)
  for (let i = 0; i <= 360; i++) {
    const u = i / 360;
    const p0x = -12, p0y = 242;
    const p1x = 128, p1y = 236;
    const p2x = 260, p2y = 222;
    const p3x = 362, p3y = 212;
    const inv = 1 - u;
    const bx = inv ** 3 * p0x + 3 * inv ** 2 * u * p1x + 3 * inv * u ** 2 * p2x + u ** 3 * p3x;
    const by = inv ** 3 * p0y + 3 * inv ** 2 * u * p1y + 3 * inv * u ** 2 * p2y + u ** 3 * p3y;
    const hw = Math.round(18 - u * 10);
    px(mhCtx, bx - hw, by - Math.round(hw * 0.35), hw * 2, Math.max(4, Math.round(hw * 0.7)), u > 0.74 ? '#d8c5ae' : '#dce5f0');
    px(mhCtx, bx - hw, by + Math.round(hw * 0.3), hw * 2, 1, '#6f8eb5');
  }

  // Midground framing pines
  drawPixelPine(mhCtx, 26, 198, 52, 26, '#142238', '#1d314d', '#8daacd', '#dce5f0');
  drawPixelPine(mhCtx, 52, 192, 36, 19, '#192942', '#233a5b', '#9db7d4', '#dce5f0');
  drawPixelPine(mhCtx, 294, 188, 40, 20, '#16253c', '#203452', '#8daacd', '#dce5f0');
  drawPixelPine(mhCtx, 456, 202, 62, 30, '#121d30', '#1a2c47', '#84a2c4', '#dce5f0');
  drawPixelPine(mhCtx, 488, 212, 46, 24, '#101828', '#182840', '#7c9bbf', '#dce5f0');

  // Little frosted pixel grass blades poking through snow
  const grassPts = [[82, 224], [142, 242], [208, 220], [262, 238], [414, 226], [438, 234]];
  for (const [gx, gy] of grassPts) {
    px(mhCtx, gx, gy - 4, 1, 4, '#48658b');
    px(mhCtx, gx + 2, gy - 6, 1, 6, '#364f72');
    px(mhCtx, gx + 2, gy - 6, 1, 1, '#dce5f0');
    px(mhCtx, gx + 4, gy - 3, 1, 3, '#48658b');
  }

  // --- 6. Cozy pixel-art Santa's cabin (150 × 124) ---
  const [cabC, cCtx] = makeCanvas(150, 124);
  // Shadow underneath cabin
  px(cCtx, 18, 108, 114, 8, 'rgba(18,28,46,0.45)');

  // Stone chimney stack
  px(cCtx, 98, 14, 18, 36, '#353e50');
  for (let r = 0; r < 6; r++) {
    px(cCtx, 99, 16 + r * 5, 16, 4, r % 2 === 0 ? '#495368' : '#3a4356');
  }
  // Chimney snow cap
  px(cCtx, 96, 11, 22, 5, '#dce5f0');
  px(cCtx, 97, 15, 20, 2, '#8daacd');

  // Timber walls & gable
  for (let y = 26; y <= 107; y++) {
    let lx = 26;
    let rx = 124;
    if (y < 54) {
      const p = (y - 26) / 28;
      lx = Math.round(75 - p * 49);
      rx = Math.round(75 + p * 49);
    }
    const plankTone = ((y >> 2) & 1) === 0 ? '#4a3025' : '#3c251c';
    px(cCtx, lx, y, rx - lx, 1, plankTone);
    if ((y & 3) === 3) px(cCtx, lx, y, rx - lx, 1, '#261712');
  }
  // Corner timber posts & stone base
  px(cCtx, 25, 54, 5, 53, '#2d1c15');
  px(cCtx, 120, 54, 5, 53, '#2d1c15');
  px(cCtx, 24, 102, 102, 6, '#3c4558');
  // Front wooden step with snow dusting
  px(cCtx, 42, 106, 30, 5, '#593b2a');
  px(cCtx, 42, 105, 30, 2, '#dce5f0');

  // Thick snow-blanketed pitched roof
  for (let i = 0; i <= 58; i++) {
    const ry = 20 + Math.round((i / 58) * 38);
    px(cCtx, 75 - i, ry, 5, 6, '#dce5f0');
    px(cCtx, 75 + i - 4, ry, 5, 6, '#dce5f0');
    px(cCtx, 75 - i, ry + 5, 5, 2, '#8daacd');
    px(cCtx, 75 + i - 4, ry + 5, 5, 2, '#8daacd');
    px(cCtx, 75 - i + 1, ry + 7, 4, 3, '#281b16');
    px(cCtx, 75 + i - 4, ry + 7, 4, 3, '#281b16');
  }
  // Tiny icicles along roof eaves
  for (const ix of [22, 34, 48, 104, 118, 128]) {
    px(cCtx, ix, 61, 1, 3 + (ix % 3), '#b9d4ed');
  }

  // Subtle New Year's bunting pennants draped under eaves & golden starburst crest on gable
  for (let x = 28; x <= 122; x += 2) {
    const gy = 58 + Math.round(Math.sin(((x - 28) / 94) * Math.PI * 2) * 2 + 2);
    px(cCtx, x, gy, 2, 1, '#e8ba7c');
    if ((x - 28) % 8 === 0 && x < 120) {
      const pCol = ((x - 28) / 8) % 2 === 0 ? '#e8ba7c' : '#273d66';
      px(cCtx, x, gy + 1, 5, 2, pCol);
      px(cCtx, x + 1, gy + 3, 3, 2, pCol);
      px(cCtx, x + 2, gy + 5, 1, 1, pCol);
    }
  }
  // Golden starburst medallion centered on gable
  px(cCtx, 74, 60, 2, 12, '#e8ba7c');
  px(cCtx, 69, 65, 12, 2, '#e8ba7c');
  px(cCtx, 72, 63, 6, 6, '#ffd98c');
  px(cCtx, 74, 65, 2, 2, '#fff7dc');

  // Recessed warm doorway opening (actual door sprite hinges over this)
  px(cCtx, 46, 73, 22, 34, '#21140f');
  px(cCtx, 48, 75, 18, 31, '#f4cf8e');
  px(cCtx, 50, 77, 14, 27, '#fff2cb');
  // Frame trim
  px(cCtx, 45, 72, 24, 2, '#62412e');
  px(cCtx, 45, 73, 2, 34, '#62412e');
  px(cCtx, 67, 73, 2, 34, '#62412e');

  // Hanging lantern left of door
  px(cCtx, 36, 79, 6, 1, '#1a1c24');
  px(cCtx, 41, 80, 1, 3, '#1a1c24');
  px(cCtx, 39, 83, 5, 2, '#1d1916');
  px(cCtx, 40, 85, 3, 4, '#fff1c4');
  px(cCtx, 39, 89, 5, 1, '#1d1916');

  // Right glowing window frame + attic round window frame
  px(cCtx, 82, 74, 30, 24, '#593b2a');
  px(cCtx, 80, 96, 34, 3, '#8daacd');
  drawPixelCircle(cCtx, 75, 45, 8, '#593b2a');

  // --- 6b. Flickering windows, fairy bulbs & lantern overlay ---
  const [cwC, cwCtx] = makeCanvas(150, 124);
  px(cwCtx, 84, 76, 26, 20, '#e8ba7c');
  px(cwCtx, 86, 78, 22, 16, '#fff0c2');
  // Mullions
  px(cwCtx, 96, 76, 2, 20, '#3a2419');
  px(cwCtx, 84, 85, 26, 2, '#3a2419');
  // Corner frost
  px(cwCtx, 84, 92, 4, 4, 'rgba(220,229,240,0.4)');
  // Attic circular glass
  drawPixelCircle(cwCtx, 75, 45, 6, '#e8ba7c');
  drawPixelCircle(cwCtx, 75, 45, 4, '#fff0c2');
  px(cwCtx, 74, 39, 2, 12, '#3a2419');
  px(cwCtx, 69, 44, 12, 2, '#3a2419');
  // Twinkling champagne-gold & ice-blue New Year's eaves string bulbs
  const eaveBulbs: Array<[number, number, string]> = [
    [30, 61, '#ffe694'],
    [40, 62, '#9bd6ff'],
    [50, 62, '#fff5d0'],
    [60, 61, '#ffe694'],
    [88, 60, '#9bd6ff'],
    [98, 61, '#fff5d0'],
    [108, 62, '#ffe694'],
    [118, 61, '#9bd6ff'],
  ];
  for (const [bx, by, col] of eaveBulbs) {
    px(cwCtx, bx, by, 2, 2, col);
  }
  px(cwCtx, 40, 85, 3, 4, '#fff6d6');

  // --- 6c. Hinged pixel cabin door (18 × 31) ---
  const [doorC, dCtx] = makeCanvas(18, 31);
  px(dCtx, 0, 0, 18, 31, '#5d3927');
  px(dCtx, 5, 0, 1, 31, '#331d14');
  px(dCtx, 12, 0, 1, 31, '#331d14');
  px(dCtx, 14, 16, 2, 2, '#e8ba7c'); // doorknob
  // Golden New Year's star medallion
  px(dCtx, 8, 6, 2, 8, '#e8ba7c');
  px(dCtx, 5, 9, 8, 2, '#e8ba7c');
  px(dCtx, 8, 9, 2, 2, '#fff4cf');

  // --- 6d. Spilled golden door light onto snow ---
  const [spillC, spCtx] = makeCanvas(140, 64);
  const spg = spCtx.createRadialGradient(70, 4, 4, 70, 28, 66);
  spg.addColorStop(0, 'rgba(255,235,180,0.72)');
  spg.addColorStop(0.45, 'rgba(232,186,124,0.34)');
  spg.addColorStop(1, 'rgba(217,140,85,0)');
  spCtx.fillStyle = spg;
  spCtx.beginPath();
  spCtx.moveTo(60, 0);
  spCtx.lineTo(80, 0);
  spCtx.lineTo(132, 62);
  spCtx.lineTo(8, 62);
  spCtx.closePath();
  spCtx.fill();

  // --- 7. Foreground pixel snowbanks ---
  const [fgC, fgCtx] = makeCanvas(PIXEL_W + 72, 64);
  for (let x = 0; x < PIXEL_W + 72; x++) {
    const sy = 26 + Math.round(Math.sin(x * 0.014) * 10 + Math.cos(x * 0.029) * 4);
    px(fgCtx, x, sy, 1, 2, '#8daacd');
    px(fgCtx, x, sy + 2, 1, 14, '#3d587c');
    px(fgCtx, x, sy + 16, 1, 48, '#1b2840');
  }

  // --- 8. Pixel footprint ---
  const [fpC, fpCtx] = makeCanvas(8, 4);
  px(fpCtx, 1, 1, 6, 2, 'rgba(72,101,139,0.68)');
  px(fpCtx, 2, 3, 4, 1, 'rgba(220,229,240,0.45)');

  // --- 9. Original pixel winter traveler sprites (36 × 48, 6-frame walk + knock) ---
  const walkFrames = [0, 1, 2, 3, 4, 5].map((p) => toPixelTex(drawPixelTraveler(p, false)));
  const knockFrame = toPixelTex(drawPixelTraveler(0, true));

  // --- 10. Crisp pixel snowflake & smoke + smooth volumetric light blooms ---
  const [sfC, sfCtx] = makeCanvas(4, 4);
  px(sfCtx, 1, 1, 2, 2, '#dce5f0');

  const [smC, smCtx] = makeCanvas(16, 16);
  drawPixelCircle(smCtx, 8, 8, 6, 'rgba(220,229,240,0.28)');
  drawPixelCircle(smCtx, 7, 7, 4, 'rgba(220,229,240,0.34)');

  const [glC, glCtx] = makeCanvas(256, 256);
  const glg = glCtx.createRadialGradient(128, 128, 6, 128, 128, 126);
  glg.addColorStop(0, 'rgba(255,228,172,0.52)');
  glg.addColorStop(0.45, 'rgba(232,186,124,0.2)');
  glg.addColorStop(1, 'rgba(217,140,85,0)');
  glCtx.fillStyle = glg;
  glCtx.fillRect(0, 0, 256, 256);

  const [spC, skCtx] = makeCanvas(8, 8);
  px(skCtx, 3, 0, 2, 8, '#fff4cf');
  px(skCtx, 0, 3, 8, 2, '#fff4cf');
  px(skCtx, 2, 2, 4, 4, '#fff8de');

  return {
    sky: toPixelTex(skyC),
    moon: toPixelTex(moonC),
    mountainsFar: toPixelTex(mtC),
    treesBack: toPixelTex(tbC),
    midgroundHills: toPixelTex(mhC),
    cabinBody: toPixelTex(cabC),
    cabinWindowsGlow: toPixelTex(cwC),
    cabinDoor: toPixelTex(doorC),
    cabinLightSpill: toSmoothTex(spillC),
    foregroundSnow: toPixelTex(fgC),
    footprint: toPixelTex(fpC),
    walkFrames,
    knockFrame,
    snowFlake: toPixelTex(sfC),
    smokePuff: toPixelTex(smC),
    softGlow: toSmoothTex(glC),
    sparkle: toPixelTex(spC),
  };
}

function drawPixelTraveler(phase: number, knocking: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(36, 48);
  const cx = 19;
  const footY = 44;
  const stride = knocking ? 0 : Math.round(Math.sin((phase / 6) * Math.PI * 2) * 4);
  const bob = knocking ? 0 : (phase % 3 === 1 ? 1 : 0);

  // Soft shadow
  px(ctx, cx - 6, footY, 12, 2, 'rgba(20,30,48,0.42)');

  // Flowing knitted golden-amber scarf tail
  const lift = Math.round(Math.sin(phase * 1.4) * 2);
  px(ctx, cx - 7, 20 - bob, 6, 3, '#d48c46');
  px(ctx, cx - 12, 21 - bob - lift, 6, 3, '#d48c46');
  px(ctx, cx - 15, 22 - bob - lift, 4, 3, '#a8672b');
  px(ctx, cx - 12, 21 - bob - lift, 1, 3, '#f0ebdf');

  // Legs & boots
  px(ctx, cx - 3 - Math.round(stride * 0.7), 34 - bob, 3, 9, '#1d293f');
  px(ctx, cx - 3 - Math.round(stride * 0.7), 42 - bob, 5, 3, '#3c251a');
  px(ctx, cx + 1 + Math.round(stride * 0.7), 34 - bob, 3, 9, '#263754');
  px(ctx, cx + 1 + Math.round(stride * 0.7), 42 - bob, 5, 3, '#4c3022');

  // Winter coat with cream trim
  px(ctx, cx - 5, 20 - bob, 10, 15, '#2d466b');
  px(ctx, cx - 6, 26 - bob, 12, 9, '#2d466b');
  px(ctx, cx - 5, 20 - bob, 3, 14, '#3d5c8a'); // rim light
  px(ctx, cx - 6, 34 - bob, 12, 2, '#dce5f0');

  // Arm & mitten
  if (knocking) {
    px(ctx, cx + 4, 21 - bob, 6, 3, '#3d5c8a');
    px(ctx, cx + 9, 17 - bob, 3, 4, '#3d5c8a');
    px(ctx, cx + 9, 15 - bob, 3, 3, '#d48c46');
  } else {
    px(ctx, cx + 2 - Math.round(stride * 0.4), 22 - bob, 3, 8, '#3d5c8a');
    px(ctx, cx + 2 - Math.round(stride * 0.4), 29 - bob, 3, 3, '#d48c46');
  }

  // Scarf collar
  px(ctx, cx - 5, 18 - bob, 10, 3, '#d48c46');

  // Head & rosy cheek
  px(ctx, cx - 4, 11 - bob, 9, 8, '#f0cfb0');
  px(ctx, cx + 2, 15 - bob, 2, 2, '#de8d7e');
  px(ctx, cx + 3, 13 - bob, 1, 2, '#241b17'); // eye

  // Cozy knitted winter beanie
  px(ctx, cx - 5, 7 - bob, 10, 5, '#3b5b82');
  px(ctx, cx - 4, 6 - bob, 8, 2, '#4d729f');
  px(ctx, cx - 5, 10 - bob, 10, 2, '#dce5f0');
  px(ctx, cx - 6, 4 - bob, 3, 3, '#dce5f0'); // pom-pom

  return c;
}

// =============================================================================
// PIXEL-ART CABIN INTERIOR TEXTURES (480 × 270)
// =============================================================================

export interface PixelCabinTextures {
  backdrop: Texture;
  windowSnowOverlay: Texture;
  fireplaceFlames: Texture[];
  tree: Texture;
  treeLights: Texture;
  presents: Texture;
  deskAndList: Texture;
  chair: Texture;
  santaBody: Texture;
  santaHeads: Record<SantaExpression, Texture>;
  santaBlink: Texture;
  candleFlame: Texture;
  warmGlow: Texture;
  sparkle: Texture;
  snowDot: Texture;
  lightShafts: Texture;
  foregroundProps: Texture;
  dustMote: Texture;
  interiorDoorFrame: Texture;
  interiorDoorLeaf: Texture;
  coldDoorGlow: Texture;
  travelerWalkFrames: Texture[];
  travelerIdle: Texture;
  wonderSpark: Texture;
}

export function createPixelCabinTextures(): PixelCabinTextures {
  const rand = seeded(20261224);

  // --- 1. Timber cabin interior room ---
  const [bgC, bCtx] = makeCanvas(PIXEL_W, PIXEL_H);
  // Warm log walls
  for (let y = 0; y < 182; y++) {
    const tone = ((y >> 3) & 1) === 0 ? '#4a2e21' : '#3d2419';
    px(bCtx, 0, y, PIXEL_W, 1, tone);
    if ((y & 7) === 7) px(bCtx, 0, y, PIXEL_W, 1, '#261610');
  }
  // Ceiling & vertical timber beams
  px(bCtx, 0, 0, PIXEL_W, 14, '#24140f');
  for (const bx of [68, 188, 308, 424]) {
    px(bCtx, bx, 0, 8, 182, '#2a1812');
    px(bCtx, bx + 8, 0, 1, 182, '#69432f');
  }
  // Warm wood floor planks
  for (let y = 182; y < PIXEL_H; y++) {
    const c = y < 210 ? '#3f261b' : y < 242 ? '#4d2f21' : '#361f16';
    px(bCtx, 0, y, PIXEL_W, 1, c);
    if ((y - 182) % 11 === 0) px(bCtx, 0, y, PIXEL_W, 1, '#22130e');
  }

  // Braided New Year's rug (midnight navy, champagne gold, warm plum) under armchair
  for (let dy = -26; dy <= 26; dy++) {
    for (let dx = -108; dx <= 108; dx++) {
      const dist = (dx / 108) ** 2 + (dy / 26) ** 2;
      if (dist <= 1) {
        const col = dist > 0.84 ? '#253759' : dist > 0.72 ? '#e8ba7c' : dist > 0.52 ? '#5c3340' : '#1d2d4a';
        px(bCtx, 242 + dx, 224 + dy, 1, 1, col);
      }
    }
  }

  // Bookshelf (right)
  px(bCtx, 326, 52, 62, 78, '#2d1c14');
  px(bCtx, 326, 52, 62, 2, '#5c3927');
  const books = ['#7c3531', '#2c4862', '#3c5a46', '#94673d', '#54354a'];
  for (let s = 0; s < 3; s++) {
    const sy = 76 + s * 24;
    px(bCtx, 326, sy, 62, 3, '#4e3122');
    let bx = 330;
    while (bx < 380) {
      const bw = 4 + Math.floor(rand() * 4);
      const bh = 11 + Math.floor(rand() * 8);
      px(bCtx, bx, sy - bh, bw, bh, books[Math.floor(rand() * books.length)]);
      px(bCtx, bx + 1, sy - bh + 2, bw - 2, 1, 'rgba(240,235,223,0.35)');
      bx += bw + 1;
    }
  }

  // Stone fireplace (left)
  px(bCtx, 36, 58, 88, 124, '#3d3e47');
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 5; c++) {
      px(bCtx, 38 + c * 17 + (r % 2 === 0 ? 0 : -4), 62 + r * 11, 14, 9, rand() > 0.5 ? '#51515b' : '#353640');
    }
  }
  // Wooden mantel + New Year's champagne-gold & midnight bunting + brass candlesticks + mantel clock
  px(bCtx, 30, 108, 100, 9, '#392217');
  // Three glowing brass candlesticks
  for (const cx of [44, 56, 108]) {
    px(bCtx, cx - 2, 106, 6, 2, '#d4a154');
    px(bCtx, cx, 98, 2, 8, '#f0ebdf');
    px(bCtx, cx, 94, 2, 4, '#ffd98c');
    px(bCtx, cx, 95, 1, 2, '#fff7dc');
  }
  // Miniature golden mantel clock centered on shelf
  px(bCtx, 72, 96, 16, 12, '#3a2217');
  px(bCtx, 74, 94, 12, 2, '#e8ba7c');
  drawPixelCircle(bCtx, 80, 102, 4, '#f0ebdf');
  px(bCtx, 80, 99, 1, 4, '#241612');
  px(bCtx, 80, 102, 2, 1, '#241612');
  // Draped gold & midnight-navy New Year's bunting pennants
  for (let x = 36; x <= 122; x += 2) {
    const gy = 117 + Math.round(Math.sin(((x - 36) / 86) * Math.PI) * 5);
    px(bCtx, x, gy, 2, 1, '#e8ba7c');
    if ((x - 36) % 10 === 0 && x < 118) {
      const pCol = ((x - 36) / 10) % 2 === 0 ? '#e8ba7c' : '#273d66';
      px(bCtx, x, gy + 1, 7, 3, pCol);
      px(bCtx, x + 1, gy + 4, 5, 3, pCol);
      px(bCtx, x + 2, gy + 7, 3, 2, pCol);
      px(bCtx, x + 3, gy + 9, 1, 1, pCol);
    }
  }
  // Hearth firebox & logs
  px(bCtx, 54, 132, 52, 50, '#170f0c');
  px(bCtx, 60, 171, 40, 7, '#3c2116');
  px(bCtx, 64, 166, 32, 6, '#2b160e');

  // Back frosty window showing cold blue winter night (x:160, y:42, w:74, h:70)
  const wx = 160, wy = 42, ww = 74, wh = 70;
  // Paint window sky explicitly inside bounds
  for (let y = 0; y < wh; y++) {
    for (let x = 0; x < ww; x++) {
      const t = y / wh;
      const col = t < 0.45 ? '#101522' : t < 0.8 ? '#1e2d49' : '#48658b';
      px(bCtx, wx + x, wy + y, 1, 1, col);
    }
  }
  // Tiny snowy ridge & pines through window
  px(bCtx, wx, wy + 52, ww, 18, '#8daacd');
  px(bCtx, wx, wy + 52, ww, 2, '#dce5f0');
  drawPixelPine(bCtx, wx + 20, wy + 56, 22, 11, '#142034', '#1d2f4b', '#8daacd', '#dce5f0');
  drawPixelPine(bCtx, wx + 56, wy + 58, 26, 13, '#111c2d', '#1a2b45', '#84a2c4', '#dce5f0');
  for (let i = 0; i < 10; i++) {
    px(bCtx, wx + 6 + Math.floor(rand() * (ww - 12)), wy + 5 + Math.floor(rand() * 34), 1, 1, '#dce5f0');
  }
  // Window mullions & wooden frame
  px(bCtx, wx - 4, wy - 4, ww + 8, 4, '#382016');
  px(bCtx, wx - 4, wy + wh, ww + 10, 6, '#4c2e20');
  px(bCtx, wx - 4, wy, 4, wh, '#382016');
  px(bCtx, wx + ww, wy, 4, wh, '#382016');
  px(bCtx, wx + Math.floor(ww / 2) - 1, wy, 3, wh, '#382016');
  px(bCtx, wx, wy + Math.floor(wh / 2) - 1, ww, 3, '#382016');

  // Frost corners overlay
  const [wsC, wsCtx] = makeCanvas(ww, wh);
  px(wsCtx, 0, wh - 6, 12, 6, 'rgba(220,229,240,0.22)');
  px(wsCtx, ww - 12, wh - 6, 12, 6, 'rgba(220,229,240,0.22)');

  // --- 2. Fireplace flame pixel frames (4 frames) ---
  const fireplaceFlames = [0, 1, 2, 3].map((f) => {
    const [fc, fCtx] = makeCanvas(48, 38);
    const sway = f === 0 ? -2 : f === 1 ? 2 : f === 2 ? -1 : 1;
    px(fCtx, 12, 22, 24, 15, '#c95c2b');
    px(fCtx, 15 + sway, 14, 18, 12, '#d98c55');
    px(fCtx, 18 + sway, 9 + (f % 2) * 2, 12, 10, '#e8ba7c');
    px(fCtx, 21, 18, 7, 14, '#fff2c4');
    px(fCtx, 9, 24 + (f % 2), 6, 12, '#d98c55');
    px(fCtx, 33, 25 - (f % 2), 6, 11, '#d98c55');
    return toPixelTex(fc);
  });

  // --- 3. Tall New Year's Midnight Grandfather Clock + Star Lanterns & Balloons (104 × 168) ---
  const [trC, trCtx] = makeCanvas(104, 168);
  // Subtle string cords for floating New Year's balloons behind clock
  px(trCtx, 18, 48, 1, 86, 'rgba(232,186,124,0.45)');
  px(trCtx, 86, 40, 1, 96, 'rgba(232,186,124,0.45)');
  px(trCtx, 14, 18, 1, 24, 'rgba(232,186,124,0.55)');
  px(trCtx, 90, 16, 1, 22, 'rgba(232,186,124,0.55)');

  // Floating champagne-gold & midnight-navy New Year's balloons
  drawPixelCircle(trCtx, 18, 52, 9, '#e8ba7c');
  drawPixelCircle(trCtx, 15, 49, 3, '#fff5d4');
  px(trCtx, 17, 61, 2, 2, '#c79652');
  drawPixelCircle(trCtx, 86, 44, 10, '#273d66');
  drawPixelCircle(trCtx, 83, 41, 3, '#4c6d9c');
  px(trCtx, 85, 54, 2, 2, '#1d2f52');
  drawPixelCircle(trCtx, 80, 62, 7, '#d9988c');
  drawPixelCircle(trCtx, 78, 60, 2, '#ffe6de');

  // Paper star lanterns flanking the clock
  for (const [lx, ly, col] of [[14, 28, '#ffd98c'], [90, 26, '#ffd98c']] as Array<[number, number, string]>) {
    px(trCtx, lx - 1, ly - 8, 2, 16, col);
    px(trCtx, lx - 8, ly - 1, 16, 2, col);
    drawPixelCircle(trCtx, lx, ly, 4, '#fff4cf');
  }

  // Carved walnut Grandfather Clock case
  px(trCtx, 28, 148, 48, 18, '#2f1c14'); // base plinth
  px(trCtx, 26, 146, 52, 3, '#5c3927');
  px(trCtx, 32, 68, 40, 80, '#462a1d'); // tall waist body
  px(trCtx, 34, 70, 36, 76, '#331e15');
  px(trCtx, 32, 68, 3, 80, '#623d2a'); // left hearth rim
  // Glass pendulum window
  px(trCtx, 40, 76, 24, 62, '#1c120e');
  px(trCtx, 41, 77, 22, 60, '#281a15');
  px(trCtx, 51, 78, 2, 42, '#c89b56'); // pendulum rod
  drawPixelCircle(trCtx, 52, 124, 6, '#e8ba7c'); // brass pendulum bob
  drawPixelCircle(trCtx, 50, 122, 2, '#fff5d4');
  // Subtle glass reflection diagonal
  px(trCtx, 42, 82, 2, 12, 'rgba(220,229,240,0.2)');

  // Hood housing clock face
  px(trCtx, 26, 30, 52, 40, '#4e2f20');
  px(trCtx, 24, 28, 56, 4, '#6a422d');
  px(trCtx, 26, 68, 52, 3, '#6a422d');
  // Carved swan-neck pediment & golden finial
  px(trCtx, 30, 22, 44, 7, '#4e2f20');
  px(trCtx, 38, 16, 28, 7, '#5c3927');
  px(trCtx, 51, 6, 2, 10, '#e8ba7c');
  drawPixelCircle(trCtx, 52, 9, 3, '#ffd98c');
  px(trCtx, 48, 8, 8, 2, '#fff4cf');

  // Glowing cream-and-gold clock face reading 12:00!
  drawPixelCircle(trCtx, 52, 50, 15, '#c99b56');
  drawPixelCircle(trCtx, 52, 50, 13, '#f6efe0');
  drawPixelCircle(trCtx, 52, 50, 11, '#fffaf0');
  // Hour ticks
  for (let h = 0; h < 12; h++) {
    const a = (h * Math.PI * 2) / 12;
    const tx = Math.round(52 + Math.cos(a) * 10);
    const ty = Math.round(50 + Math.sin(a) * 10);
    px(trCtx, tx, ty, h % 3 === 0 ? 2 : 1, h % 3 === 0 ? 2 : 1, '#3b2519');
  }
  // Both hands pointed straight up at midnight 12:00
  px(trCtx, 51, 41, 2, 10, '#241612');
  px(trCtx, 51, 49, 3, 2, '#b88236');

  // Draped golden fairy-light swag behind waist
  for (let x = 14; x <= 90; x += 2) {
    const sy = 136 + Math.round(Math.sin(((x - 14) / 76) * Math.PI) * 5);
    if ((x - 14) % 10 === 0) px(trCtx, x, sy, 2, 2, '#fff4cf');
  }

  // Twinkling lights layer matching star lanterns, clock & fairy bulbs
  const [tlC, tlCtx] = makeCanvas(104, 168);
  for (const [lx, ly, col] of [
    [14, 28, '#fff7dc'], [90, 26, '#fff7dc'], [52, 9, '#fff7dc'],
    [18, 49, '#fff4cf'], [86, 41, '#9bd6ff'], [52, 50, '#ffe8b0'],
    [24, 138, '#ffe694'], [44, 140, '#fff5d0'], [64, 140, '#ffe694'], [84, 138, '#9bd6ff'],
  ] as Array<[number, number, string]>) {
    px(tlCtx, lx - 1, ly - 1, 3, 3, col);
  }

  // --- 4. Wrapped New Year's presents beside clock ---
  const [prC, prCtx] = makeCanvas(104, 46);
  const box = (x: number, y: number, w: number, h: number, p: string, r: string) => {
    px(prCtx, x, y, w, h, p);
    px(prCtx, x + Math.floor(w / 2) - 1, y, 3, h, r);
    px(prCtx, x, y + Math.floor(h * 0.35), w, 3, r);
    px(prCtx, x + Math.floor(w / 2) - 4, y - 2, 8, 2, r);
  };
  box(10, 18, 26, 20, '#273d66', '#e8ba7c');
  box(34, 14, 28, 24, '#dfd6c3', '#d49b4b');
  box(64, 22, 24, 16, '#563452', '#f0b3a0');

  // --- 5. Wooden writing desk, ledger, quill, candle ---
  const [dkC, dkCtx] = makeCanvas(100, 76);
  px(dkCtx, 8, 36, 6, 38, '#382117');
  px(dkCtx, 86, 36, 6, 38, '#382117');
  px(dkCtx, 4, 30, 92, 10, '#5a3726');
  px(dkCtx, 2, 27, 96, 4, '#6f4631');
  // Unrolled parchment list
  px(dkCtx, 24, 29, 36, 8, '#f0ebdf');
  px(dkCtx, 28, 31, 24, 1, '#856c54');
  px(dkCtx, 28, 34, 20, 1, '#856c54');
  // Ink & quill
  px(dkCtx, 68, 22, 5, 6, '#1e2a3f');
  px(dkCtx, 71, 14, 2, 9, '#dce5f0');
  px(dkCtx, 73, 9, 2, 6, '#dce5f0');
  // Tall cream candle
  px(dkCtx, 14, 25, 8, 3, '#c9a15e');
  px(dkCtx, 16, 15, 4, 10, '#f0ebdf');

  // --- 6. Tufted midnight-navy velvet wingback armchair ---
  const [chC, chCtx] = makeCanvas(114, 126);
  px(chCtx, 16, 102, 6, 18, '#281711');
  px(chCtx, 92, 102, 6, 18, '#281711');
  px(chCtx, 16, 10, 82, 78, '#243554');
  px(chCtx, 12, 28, 16, 54, '#1b2842');
  px(chCtx, 86, 28, 16, 54, '#1b2842');
  px(chCtx, 10, 66, 20, 36, '#293d5e');
  px(chCtx, 84, 66, 20, 36, '#293d5e');
  px(chCtx, 20, 78, 74, 26, '#2f456b');
  px(chCtx, 20, 12, 74, 2, 'rgba(232,186,124,0.52)');

  // --- 7. Santa pixel body (New Year's midnight-navy velvet coat) & 7 expressive heads ---
  const [sbC, sbCtx] = makeCanvas(96, 102);
  px(sbCtx, 26, 90, 16, 8, '#221816');
  px(sbCtx, 54, 90, 16, 8, '#221816');
  px(sbCtx, 20, 26, 56, 56, '#273d66');
  px(sbCtx, 14, 34, 68, 42, '#273d66');
  // Cream fur center & hem
  px(sbCtx, 42, 24, 12, 58, '#ece7dc');
  px(sbCtx, 16, 74, 64, 9, '#ece7dc');
  // Belt & champagne-gold buckle
  px(sbCtx, 18, 54, 60, 7, '#291e1a');
  px(sbCtx, 42, 52, 12, 11, '#e8ba7c');
  px(sbCtx, 45, 55, 6, 5, '#291e1a');
  // Arms & warm hands
  px(sbCtx, 10, 34, 15, 28, '#1d2f52');
  px(sbCtx, 71, 34, 15, 28, '#1d2f52');
  px(sbCtx, 10, 56, 15, 6, '#ece7dc');
  px(sbCtx, 71, 56, 15, 6, '#ece7dc');
  px(sbCtx, 18, 62, 10, 8, '#f0cfb0');
  px(sbCtx, 68, 62, 10, 8, '#f0cfb0');

  const expressions: SantaExpression[] = [
    'warm',
    'surprised',
    'thinking',
    'checking_list',
    'searching',
    'delighted',
    'fond',
  ];
  const santaHeads = {} as Record<SantaExpression, Texture>;
  for (const expr of expressions) {
    santaHeads[expr] = toPixelTex(drawPixelSantaHead(expr, false));
  }
  const santaBlink = toPixelTex(drawPixelSantaHead('warm', true));

  // Candle flame & soft glows
  const [cfC, cfCtx] = makeCanvas(8, 12);
  px(cfCtx, 3, 2, 2, 8, '#e8ba7c');
  px(cfCtx, 2, 5, 4, 4, '#e8ba7c');
  px(cfCtx, 3, 5, 2, 4, '#fff6d6');

  const [wgC, wgCtx] = makeCanvas(256, 256);
  const wgg = wgCtx.createRadialGradient(128, 128, 8, 128, 128, 126);
  wgg.addColorStop(0, 'rgba(255,222,162,0.44)');
  wgg.addColorStop(0.45, 'rgba(217,140,85,0.18)');
  wgg.addColorStop(1, 'rgba(217,140,85,0)');
  wgCtx.fillStyle = wgg;
  wgCtx.fillRect(0, 0, 256, 256);

  const [spC, skCtx] = makeCanvas(6, 6);
  px(skCtx, 2, 0, 2, 6, '#fff2c6');
  px(skCtx, 0, 2, 6, 2, '#fff2c6');

  const [sdC, sdCtx] = makeCanvas(2, 2);
  px(sdCtx, 0, 0, 2, 2, '#dce5f0');

  // --- 8. 2.5D Volumetric light shafts & ambient occlusion wash ---
  const [lsC, lsCtx] = makeCanvas(PIXEL_W, PIXEL_H);
  // Subtle ambient occlusion along wall/floor seam & ceiling beams
  const ceilAo = lsCtx.createLinearGradient(0, 12, 0, 52);
  ceilAo.addColorStop(0, 'rgba(10,7,6,0.46)');
  ceilAo.addColorStop(1, 'rgba(10,7,6,0)');
  lsCtx.fillStyle = ceilAo;
  lsCtx.fillRect(0, 12, PIXEL_W, 40);
  const seamAo = lsCtx.createLinearGradient(0, 168, 0, 198);
  seamAo.addColorStop(0, 'rgba(12,8,6,0)');
  seamAo.addColorStop(0.55, 'rgba(12,8,6,0.34)');
  seamAo.addColorStop(1, 'rgba(12,8,6,0)');
  lsCtx.fillStyle = seamAo;
  lsCtx.fillRect(0, 168, PIXEL_W, 30);
  // Cool diagonal moonlit shaft slanting from frosty window (160..234, 42..112)
  const winBeam = lsCtx.createLinearGradient(180, 42, 310, 250);
  winBeam.addColorStop(0, 'rgba(141,170,205,0.18)');
  winBeam.addColorStop(0.55, 'rgba(141,170,205,0.06)');
  winBeam.addColorStop(1, 'rgba(141,170,205,0)');
  lsCtx.fillStyle = winBeam;
  lsCtx.beginPath();
  lsCtx.moveTo(162, 46);
  lsCtx.lineTo(234, 46);
  lsCtx.lineTo(352, PIXEL_H);
  lsCtx.lineTo(222, PIXEL_H);
  lsCtx.closePath();
  lsCtx.fill();
  // Warm amber fireplace reflection wash stretching across wooden floor
  const hearthFloor = lsCtx.createRadialGradient(84, 186, 12, 136, 224, 180);
  hearthFloor.addColorStop(0, 'rgba(255,204,132,0.32)');
  hearthFloor.addColorStop(0.45, 'rgba(217,140,85,0.15)');
  hearthFloor.addColorStop(1, 'rgba(217,140,85,0)');
  lsCtx.fillStyle = hearthFloor;
  lsCtx.beginPath();
  lsCtx.ellipse(132, 224, 185, 62, 0.08, 0, Math.PI * 2);
  lsCtx.fill();

  // --- 9. Blurred foreground lens-occlusion props (1.1a.png 2.5D depth feel) ---
  const [fpC, fpCtx] = makeCanvas(PIXEL_W + 48, PIXEL_H);
  // Bottom-left wooden table corner + steaming hot cocoa mug + little glowing candle stub
  px(fpCtx, 0, 232, 108, 38, '#1e120d');
  px(fpCtx, 0, 229, 110, 5, '#3b2419');
  px(fpCtx, 0, 229, 110, 2, 'rgba(232,186,124,0.22)');
  // Cocoa mug
  px(fpCtx, 38, 211, 20, 20, '#6e2a25');
  px(fpCtx, 38, 211, 6, 20, '#8d3b34');
  px(fpCtx, 58, 215, 5, 11, '#58201c');
  px(fpCtx, 40, 210, 16, 3, '#f0ebdf');
  // Little candle stub
  px(fpCtx, 74, 217, 10, 14, '#dcd2c0');
  px(fpCtx, 77, 209, 4, 8, '#e8ba7c');
  px(fpCtx, 78, 211, 2, 5, '#fff5d0');
  // Bottom-right golden New Year's paper-star garland & warm fairy-light bokeh
  for (let i = 0; i < 6; i++) {
    const bx = PIXEL_W + 32 - i * 18;
    const by = 244 - Math.round(Math.sin((i / 5) * Math.PI) * 14);
    px(fpCtx, bx - 10, by, 18, 2, 'rgba(232,186,124,0.65)');
    drawPixelCircle(fpCtx, bx, by + 2, 7 - (i % 2) * 2, i % 2 === 0 ? 'rgba(255,217,140,0.48)' : 'rgba(155,214,255,0.34)');
    px(fpCtx, bx - 1, by - 5, 2, 12, '#e8ba7c');
    px(fpCtx, bx - 5, by - 1, 10, 2, '#e8ba7c');
    px(fpCtx, bx - 2, by - 2, 4, 4, '#fff5d4');
  }

  // --- 10. Floating firelit dust mote ---
  const [dmC, dmCtx] = makeCanvas(8, 8);
  const dmg = dmCtx.createRadialGradient(4, 4, 0.5, 4, 4, 3.8);
  dmg.addColorStop(0, 'rgba(255,232,178,0.92)');
  dmg.addColorStop(0.5, 'rgba(232,186,124,0.36)');
  dmg.addColorStop(1, 'rgba(232,186,124,0)');
  dmCtx.fillStyle = dmg;
  dmCtx.fillRect(0, 0, 8, 8);

  // --- 11. Interior cabin doorway on far-left wall (for walking in!) ---
  const [idfC, idfCtx] = makeCanvas(34, 86);
  // Cold snowy night visible outside when door opens
  for (let y = 6; y < 82; y++) {
    for (let x = 3; x < 29; x++) {
      idfCtx.fillStyle = y < 52 ? '#131d33' : y < 66 ? '#2a4166' : '#8daacd';
      idfCtx.fillRect(x, y, 1, 1);
    }
  }
  // Tiny distant stars & snow edge through open doorway
  px(idfCtx, 8, 16, 1, 1, '#f0ebdf');
  px(idfCtx, 20, 26, 2, 2, '#dce5f0');
  px(idfCtx, 13, 38, 1, 1, '#dce5f0');
  px(idfCtx, 3, 66, 26, 2, '#dce5f0');
  // Thick rustic timber door frame trim
  px(idfCtx, 0, 0, 34, 7, '#2f1c14');
  px(idfCtx, 0, 0, 5, 86, '#3a2318');
  px(idfCtx, 28, 0, 6, 86, '#3a2318');
  px(idfCtx, 0, 81, 34, 5, '#4c3022');
  // Slight warm rim from interior firelight
  px(idfCtx, 33, 6, 1, 76, '#6f4631');

  // Hinged interior wooden door panel
  const [idlC, idlCtx] = makeCanvas(26, 75);
  px(idlCtx, 0, 0, 26, 75, '#4e2f20');
  px(idlCtx, 3, 3, 20, 30, '#3e2519');
  px(idlCtx, 3, 39, 20, 32, '#3e2519');
  px(idlCtx, 20, 36, 3, 3, '#e8ba7c'); // brass knob
  // Subtle golden New Year's star medallion
  px(idlCtx, 12, 12, 2, 12, '#e8ba7c');
  px(idlCtx, 7, 17, 12, 2, '#e8ba7c');
  px(idlCtx, 11, 16, 4, 4, '#fff4cf');

  // Cool blue moonlight spill across floorboards while door is ajar
  const [cdgC, cdgCtx] = makeCanvas(145, 68);
  const cdgg = cdgCtx.createLinearGradient(0, 12, 136, 56);
  cdgg.addColorStop(0, 'rgba(170,204,240,0.48)');
  cdgg.addColorStop(0.55, 'rgba(141,170,205,0.2)');
  cdgg.addColorStop(1, 'rgba(141,170,205,0)');
  cdgCtx.fillStyle = cdgg;
  cdgCtx.beginPath();
  cdgCtx.moveTo(0, 4);
  cdgCtx.lineTo(140, 28);
  cdgCtx.lineTo(118, 66);
  cdgCtx.lineTo(0, 56);
  cdgCtx.closePath();
  cdgCtx.fill();

  // Reuse outdoor traveler pixel sprite frames so continuity matches seamlessly
  const travelerWalkFrames = [0, 1, 2, 3, 4, 5].map((p) => toPixelTex(drawPixelTraveler(p, false)));
  const travelerIdle = toPixelTex(drawPixelTraveler(0, false));

  // Crisp golden wonder spark popped above traveler when spotting Santa
  const [wsSpC, wsSpCtx] = makeCanvas(14, 16);
  px(wsSpCtx, 5, 1, 4, 9, '#241612');
  px(wsSpCtx, 6, 2, 2, 7, '#ffe092');
  px(wsSpCtx, 5, 11, 4, 4, '#241612');
  px(wsSpCtx, 6, 12, 2, 2, '#fff5d4');
  px(wsSpCtx, 1, 5, 2, 1, '#ffd98c');
  px(wsSpCtx, 11, 5, 2, 1, '#ffd98c');

  return {
    backdrop: toPixelTex(bgC),
    windowSnowOverlay: toPixelTex(wsC),
    fireplaceFlames,
    tree: toPixelTex(trC),
    treeLights: toPixelTex(tlC),
    presents: toPixelTex(prC),
    deskAndList: toPixelTex(dkC),
    chair: toPixelTex(chC),
    santaBody: toPixelTex(sbC),
    santaHeads,
    santaBlink,
    candleFlame: toPixelTex(cfC),
    warmGlow: toSmoothTex(wgC),
    sparkle: toPixelTex(spC),
    snowDot: toPixelTex(sdC),
    lightShafts: toSmoothTex(lsC),
    foregroundProps: toPixelTex(fpC),
    dustMote: toSmoothTex(dmC),
    interiorDoorFrame: toPixelTex(idfC),
    interiorDoorLeaf: toPixelTex(idlC),
    coldDoorGlow: toSmoothTex(cdgC),
    travelerWalkFrames,
    travelerIdle,
    wonderSpark: toPixelTex(wsSpC),
  };
}

function drawPixelSantaHead(expr: SantaExpression, blinking: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(66, 66);
  const cx = 33, cy = 34;

  // Beard backdrop
  drawPixelCircle(ctx, cx, cy + 12, 18, '#ece7dc');
  drawPixelCircle(ctx, cx - 10, cy + 8, 12, '#ece7dc');
  drawPixelCircle(ctx, cx + 10, cy + 8, 12, '#ece7dc');

  // Face
  drawPixelCircle(ctx, cx, cy - 3, 14, '#f2cfb0');
  // Rosy cheeks
  px(ctx, cx - 11, cy - 1, 5, 3, '#e09a89');
  px(ctx, cx + 6, cy - 1, 5, 3, '#e09a89');

  // Fluffy lower beard
  drawPixelCircle(ctx, cx, cy + 14, 12, '#f5f1e8');
  // Mouth
  if (expr === 'delighted') px(ctx, cx - 4, cy + 6, 8, 4, '#6e3028');
  else if (expr === 'surprised') px(ctx, cx - 2, cy + 6, 4, 4, '#6e3028');
  else px(ctx, cx - 3, cy + 7, 6, 2, '#6e3b2b');

  // Mustache
  px(ctx, cx - 11, cy + 3, 10, 4, '#fbf7f0');
  px(ctx, cx + 1, cy + 3, 10, 4, '#fbf7f0');
  // Nose
  px(ctx, cx - 3, cy - 1, 6, 4, '#e49f86');

  // Eyes
  const lookX = expr === 'searching' ? 1 : expr === 'thinking' ? -1 : 0;
  const lookY = expr === 'checking_list' ? 1 : 0;
  if (blinking || expr === 'delighted' || expr === 'fond') {
    px(ctx, cx - 8, cy - 5, 5, 2, '#2b201c');
    px(ctx, cx + 3, cy - 5, 5, 2, '#2b201c');
  } else {
    px(ctx, cx - 7 + lookX, cy - 6 + lookY, 3, expr === 'surprised' ? 4 : 3, '#2b201c');
    px(ctx, cx + 4 + lookX, cy - 6 + lookY, 3, expr === 'surprised' ? 4 : 3, '#2b201c');
  }

  // Round spectacles
  ctx.strokeStyle = '#d9b16c';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 10, cy - 8, 8, 7);
  ctx.strokeRect(cx + 2, cy - 8, 8, 7);
  px(ctx, cx - 2, cy - 5, 4, 1, '#d9b16c');

  // Eyebrows
  const ly = expr === 'surprised' ? -2 : 0;
  px(ctx, cx - 10, cy - 11 + ly, 7, 2, '#f5f1e8');
  px(ctx, cx + 3, cy - 11 + (expr === 'thinking' ? -1 : ly), 7, 2, '#f5f1e8');

  // Droopy New Year's midnight-navy cap
  px(ctx, cx - 14, cy - 18, 28, 5, '#273d66');
  px(ctx, cx - 10, cy - 23, 22, 6, '#273d66');
  px(ctx, cx - 2, cy - 26, 20, 5, '#273d66');
  px(ctx, cx + 15, cy - 22, 7, 10, '#1d2f52');
  px(ctx, cx - 16, cy - 14, 32, 5, '#f0ece2');
  drawPixelCircle(ctx, cx + 21, cy - 11, 4, '#f0ece2');

  return c;
}
