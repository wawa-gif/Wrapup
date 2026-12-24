import { Texture } from 'pixi.js';
import type { SantaExpression } from '../types/narrative';

/**
 * Hand-painted offscreen HTML5 Canvas texture generator for WrapUp.
 * All layers use organic gouache brush dabs, irregular contours, stippled snow,
 * and subtle paper-grain noise so the world feels like a handcrafted indie storybook.
 */

export const STAGE_W = 1600;
export const STAGE_H = 900;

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
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement): Texture {
  return Texture.from(c);
}

/** Scatter soft gouache/watercolor brush dabs inside the current clip region */
function brushTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: string[],
  count: number,
  rand: () => number,
  maxAlpha = 0.08,
  minRx = 14,
  maxRx = 58,
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rx = minRx + rand() * (maxRx - minRx);
    const ry = rx * (0.28 + rand() * 0.48);
    const angle = (rand() - 0.5) * 0.8;
    ctx.globalAlpha = 0.02 + rand() * maxAlpha;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw an organic hand-drawn polygon silhouette with subtle wobble */
function drawWobblyHorizon(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  bottomY: number,
  rand: () => number,
  wobble = 6,
) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], bottomY);
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const mx = (x1 + x2) * 0.5 + (rand() - 0.5) * wobble;
    const my = (y1 + y2) * 0.5 + (rand() - 0.5) * wobble;
    ctx.quadraticCurveTo(mx, my, x2, y2);
  }
  ctx.lineTo(pts[pts.length - 1][0], bottomY);
  ctx.closePath();
}

/** Draw a painterly snow-laden pine tree */
function drawPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  width: number,
  bodyColor: string,
  snowColor: string,
  highlightColor: string,
  rand: () => number,
  sway = 0,
) {
  ctx.save();
  ctx.translate(x, baseY);

  // Subtle trunk
  ctx.fillStyle = '#141B29';
  ctx.fillRect(-width * 0.08, -height * 0.14, width * 0.16, height * 0.16);

  const tiers = 5;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const ty = -height * (0.14 + frac * 0.72);
    const tw = width * (1.0 - frac * 0.66);
    const th = height * (0.34 - frac * 0.06);
    const ox = sway * frac;

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(ox, ty - th);
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const f = s / steps;
      const sx = ox + (f - 0.5) * tw * 1.15;
      const sy = ty + Math.sin(f * Math.PI) * th * 0.16 + (rand() - 0.5) * 4;
      if (s === 1) ctx.lineTo(ox - tw * 0.56, ty + 3);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();

    // Soft snow cap on each tier
    ctx.fillStyle = snowColor;
    ctx.globalAlpha = 0.72 + frac * 0.2;
    ctx.beginPath();
    ctx.moveTo(ox, ty - th);
    ctx.quadraticCurveTo(ox - tw * 0.34, ty - th * 0.36, ox - tw * 0.48, ty - th * 0.08);
    ctx.quadraticCurveTo(ox - tw * 0.14, ty - th * 0.26, ox + (rand() - 0.5) * 6, ty - th * 0.16);
    ctx.quadraticCurveTo(ox + tw * 0.22, ty - th * 0.28, ox + tw * 0.46, ty - th * 0.06);
    ctx.quadraticCurveTo(ox + tw * 0.28, ty - th * 0.4, ox, ty - th);
    ctx.fill();

    // Tiny rim highlight
    ctx.fillStyle = highlightColor;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(ox + tw * 0.12, ty - th * 0.52, tw * 0.16, th * 0.1, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

/** Paint frosted winter grass tufts */
function drawGrassTuft(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rand: () => number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  const blades = 4 + Math.floor(rand() * 4);
  for (let i = 0; i < blades; i++) {
    const lean = (rand() - 0.5) * 18 * scale;
    const h = (14 + rand() * 18) * scale;
    ctx.strokeStyle = rand() > 0.42 ? '#48658B' : '#8DAACD';
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo((i - blades / 2) * 3.5 * scale, 0);
    ctx.quadraticCurveTo(lean * 0.4, -h * 0.5, lean, -h);
    ctx.stroke();

    // Snow tip
    ctx.fillStyle = '#DCE5F0';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(lean, -h, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface OutdoorTextures {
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
  paperGrain: Texture;
  snowFlake: Texture;
  smokePuff: Texture;
  softGlow: Texture;
  sparkle: Texture;
}

export function createOutdoorTextures(): OutdoorTextures {
  const rand = seeded(20261225);

  // --- 1. Deep night sky ---
  const [skyC, sCtx] = makeCanvas(STAGE_W, STAGE_H);
  const sg = sCtx.createLinearGradient(0, 0, 0, STAGE_H);
  sg.addColorStop(0, '#0D121E');
  sg.addColorStop(0.28, '#101522');
  sg.addColorStop(0.62, '#1E2D49');
  sg.addColorStop(0.86, '#304769');
  sg.addColorStop(1, '#48658B');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Subtle painterly night cloud wisps
  brushTexture(sCtx, STAGE_W, STAGE_H * 0.65, ['#253759', '#385178', '#151E31', '#48658B'], 150, rand, 0.08, 60, 210);
  // Soft milky haze behind cabin horizon
  const haze = sCtx.createRadialGradient(STAGE_W * 0.72, STAGE_H * 0.56, 20, STAGE_W * 0.72, STAGE_H * 0.56, 540);
  haze.addColorStop(0, 'rgba(141,170,205,0.16)');
  haze.addColorStop(0.55, 'rgba(72,101,139,0.08)');
  haze.addColorStop(1, 'rgba(16,21,34,0)');
  sCtx.fillStyle = haze;
  sCtx.fillRect(0, 0, STAGE_W, STAGE_H);

  // --- 2. Soft painted moon ---
  const [moonC, mCtx] = makeCanvas(260, 260);
  const mg = mCtx.createRadialGradient(130, 130, 18, 130, 130, 126);
  mg.addColorStop(0, 'rgba(220,229,240,0.42)');
  mg.addColorStop(0.42, 'rgba(141,170,205,0.16)');
  mg.addColorStop(1, 'rgba(141,170,205,0)');
  mCtx.fillStyle = mg;
  mCtx.fillRect(0, 0, 260, 260);
  mCtx.fillStyle = '#DCE5F0';
  mCtx.beginPath();
  mCtx.arc(130, 130, 32, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.fillStyle = '#141D30';
  mCtx.globalAlpha = 0.88;
  mCtx.beginPath();
  mCtx.arc(143, 123, 29, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.globalAlpha = 1;

  // --- 3. Distant mountains ---
  const [mtC, mtCtx] = makeCanvas(STAGE_W + 200, STAGE_H);
  const mtPts: Array<[number, number]> = [
    [0, 560], [160, 445], [290, 505], [470, 392], [650, 495], [820, 428],
    [980, 492], [1160, 378], [1340, 470], [1510, 404], [1690, 478], [1800, 520],
  ];
  drawWobblyHorizon(mtCtx, mtPts, STAGE_H, rand, 12);
  const mtg = mtCtx.createLinearGradient(0, 370, 0, 680);
  mtg.addColorStop(0, '#364F72');
  mtg.addColorStop(0.45, '#253856');
  mtg.addColorStop(1, '#1A2740');
  mtCtx.fillStyle = mtg;
  mtCtx.fill();
  mtCtx.save();
  mtCtx.clip();
  brushTexture(mtCtx, STAGE_W + 200, STAGE_H, ['#48658B', '#8DAACD', '#1E2D49'], 120, rand, 0.09, 30, 110);
  // Moonlight snow ridges on peaks
  for (const [px, py] of [[160, 445], [470, 392], [820, 428], [1160, 378], [1510, 404]]) {
    mtCtx.fillStyle = 'rgba(220,229,240,0.22)';
    mtCtx.beginPath();
    mtCtx.moveTo(px, py);
    mtCtx.lineTo(px - 68, py + 92);
    mtCtx.lineTo(px - 18, py + 76);
    mtCtx.lineTo(px + 8, py + 112);
    mtCtx.lineTo(px + 20, py + 44);
    mtCtx.closePath();
    mtCtx.fill();
  }
  mtCtx.restore();

  // --- 4. Background pine treeline ---
  const [tbC, tbCtx] = makeCanvas(STAGE_W + 200, STAGE_H);
  // Far snowy ridge
  drawWobblyHorizon(
    tbCtx,
    [[0, 585], [260, 548], [580, 578], [890, 535], [1220, 558], [1560, 536], [1800, 565]],
    STAGE_H,
    rand,
    10,
  );
  tbCtx.fillStyle = '#243550';
  tbCtx.fill();
  // Soft ridge highlight
  tbCtx.strokeStyle = 'rgba(141,170,205,0.28)';
  tbCtx.lineWidth = 4;
  tbCtx.stroke();
  for (let i = 0; i < 34; i++) {
    const tx = 15 + i * 52 + (rand() - 0.5) * 26;
    // Leave subtle clearing behind cabin around 1080..1360
    if (tx > 1060 && tx < 1350 && rand() > 0.32) continue;
    const h = 88 + rand() * 88;
    drawPine(tbCtx, tx, 598 + (rand() - 0.5) * 24, h, h * 0.48, '#19263D', '#7E9DC1', '#DCE5F0', rand, (rand() - 0.5) * 8);
  }

  // --- 5. Midground rolling snow + curved pathway ---
  const [mhC, mhCtx] = makeCanvas(STAGE_W + 160, STAGE_H);
  const hillPts: Array<[number, number]> = [
    [0, 622], [220, 598], [460, 636], [720, 608], [980, 616], [1240, 588], [1540, 602], [1760, 628],
  ];
  drawWobblyHorizon(mhCtx, hillPts, STAGE_H, rand, 12);
  const hlg = mhCtx.createLinearGradient(0, 585, 0, STAGE_H);
  hlg.addColorStop(0, '#A5BEDB');
  hlg.addColorStop(0.28, '#8DAACD');
  hlg.addColorStop(0.68, '#6281A6');
  hlg.addColorStop(1, '#3E587D');
  mhCtx.fillStyle = hlg;
  mhCtx.fill();
  mhCtx.save();
  mhCtx.clip();
  brushTexture(mhCtx, STAGE_W + 160, STAGE_H, ['#DCE5F0', '#8DAACD', '#48658B', '#C2D3E6'], 220, rand, 0.14, 34, 140);

  // Soft snow crest highlights
  mhCtx.fillStyle = 'rgba(220,229,240,0.42)';
  mhCtx.beginPath();
  mhCtx.ellipse(420, 638, 360, 48, -0.04, 0, Math.PI * 2);
  mhCtx.ellipse(1220, 602, 390, 54, 0.03, 0, Math.PI * 2);
  mhCtx.fill();

  // Gently curving snowy pathway from left edge to cabin front steps (approx x: 1188, y: 696)
  mhCtx.beginPath();
  mhCtx.moveTo(-40, 770);
  mhCtx.bezierCurveTo(280, 756, 560, 780, 820, 740);
  mhCtx.bezierCurveTo(990, 714, 1105, 706, 1178, 692);
  mhCtx.lineTo(1238, 706);
  mhCtx.bezierCurveTo(1142, 740, 995, 776, 825, 804);
  mhCtx.bezierCurveTo(540, 850, 260, 858, -40, 868);
  mhCtx.closePath();
  const pathGrad = mhCtx.createLinearGradient(0, 690, 1250, 830);
  pathGrad.addColorStop(0, 'rgba(220,229,240,0.52)');
  pathGrad.addColorStop(0.65, 'rgba(220,229,240,0.72)');
  pathGrad.addColorStop(1, 'rgba(232,186,124,0.48)');
  mhCtx.fillStyle = pathGrad;
  mhCtx.fill();
  // Soft depressed shadow edge along path
  mhCtx.strokeStyle = 'rgba(72,101,139,0.28)';
  mhCtx.lineWidth = 6;
  mhCtx.stroke();
  mhCtx.restore();

  // Midground pines framing the cabin & left horizon
  drawPine(mhCtx, 92, 650, 165, 86, '#1B2A42', '#9BB5D3', '#DCE5F0', rand, -4);
  drawPine(mhCtx, 178, 634, 118, 64, '#21324E', '#A5BEDB', '#DCE5F0', rand, 3);
  drawPine(mhCtx, 1495, 656, 215, 110, '#18253A', '#9AB4D3', '#DCE5F0', rand, 5);
  drawPine(mhCtx, 1585, 692, 160, 84, '#141F33', '#8DAACD', '#DCE5F0', rand, -2);
  drawPine(mhCtx, 978, 622, 134, 70, '#1D2D48', '#A5BEDB', '#DCE5F0', rand, -3);

  // Hand-painted grass tufts emerging from snow
  const tufts = [[210, 742, 0.9], [360, 792, 1.05], [510, 725, 0.78], [670, 788, 1.0], [880, 718, 0.8], [1345, 738, 1.1], [1425, 765, 0.9]];
  for (const [gx, gy, gs] of tufts) drawGrassTuft(mhCtx, gx, gy, gs, rand);

  // --- 6. Cozy wooden Santa's cabin (540 x 460 canvas) ---
  const [cabC, cCtx] = makeCanvas(540, 460);
  // Chimney stone stack
  cCtx.fillStyle = '#394152';
  cCtx.beginPath();
  cCtx.roundRect(352, 62, 66, 130, 5);
  cCtx.fill();
  // Chimney individual stones
  cCtx.strokeStyle = 'rgba(16,21,34,0.5)';
  cCtx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const sy = 76 + row * 22;
    cCtx.fillStyle = row % 2 === 0 ? '#4B5468' : '#3C4558';
    cCtx.fillRect(355, sy, 60, 18);
    cCtx.strokeRect(355, sy, 60, 18);
  }
  // Chimney snow rim
  cCtx.fillStyle = '#DCE5F0';
  cCtx.beginPath();
  cCtx.roundRect(344, 54, 82, 22, 10);
  cCtx.fill();
  cCtx.fillStyle = '#8DAACD';
  cCtx.beginPath();
  cCtx.roundRect(346, 68, 78, 8, 5);
  cCtx.fill();

  // Warm ambient ground snow shadow beneath cabin
  cCtx.fillStyle = 'rgba(20,30,48,0.42)';
  cCtx.beginPath();
  cCtx.ellipse(268, 412, 212, 28, 0, 0, Math.PI * 2);
  cCtx.fill();

  // Main wooden cabin walls
  const wallX = 96;
  const wallY = 205;
  const wallW = 342;
  const wallH = 198;
  const wallGrad = cCtx.createLinearGradient(wallX, wallY, wallX, wallY + wallH);
  wallGrad.addColorStop(0, '#4E352A');
  wallGrad.addColorStop(0.5, '#3D271E');
  wallGrad.addColorStop(1, '#2D1B14');
  cCtx.fillStyle = wallGrad;
  cCtx.beginPath();
  cCtx.moveTo(wallX, wallY + 4);
  cCtx.lineTo(wallX + wallW * 0.5, wallY - 102);
  cCtx.lineTo(wallX + wallW, wallY + 4);
  cCtx.lineTo(wallX + wallW, wallY + wallH);
  cCtx.lineTo(wallX, wallY + wallH);
  cCtx.closePath();
  cCtx.fill();

  // Horizontal log planks with hand-painted variation
  cCtx.save();
  cCtx.clip();
  for (let i = 0; i < 14; i++) {
    const ly = wallY - 96 + i * 22;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(98,66,48,0.34)' : 'rgba(24,14,10,0.28)';
    cCtx.fillRect(wallX - 6, ly, wallW + 12, 10);
    cCtx.strokeStyle = 'rgba(18,10,8,0.45)';
    cCtx.lineWidth = 1.6;
    cCtx.beginPath();
    cCtx.moveTo(wallX - 6, ly + 20);
    cCtx.quadraticCurveTo(wallX + wallW * 0.5, ly + 20 + (rand() - 0.5) * 3, wallX + wallW + 6, ly + 20);
    cCtx.stroke();
  }
  cCtx.restore();

  // Timber corner posts
  cCtx.fillStyle = '#332018';
  cCtx.fillRect(wallX - 4, wallY, 18, wallH);
  cCtx.fillRect(wallX + wallW - 14, wallY, 18, wallH);

  // Subtle wooden stone foundation & front step
  cCtx.fillStyle = '#3C465A';
  cCtx.fillRect(wallX - 6, wallY + wallH - 16, wallW + 12, 18);
  cCtx.fillStyle = '#5B4030';
  cCtx.beginPath();
  cCtx.roundRect(156, 396, 98, 16, 4);
  cCtx.fill();
  cCtx.fillStyle = 'rgba(220,229,240,0.5)';
  cCtx.beginPath();
  cCtx.roundRect(156, 394, 98, 6, 3);
  cCtx.fill();

  // Cozy pitched roof with thick snow blanket
  cCtx.fillStyle = '#2B1F1B';
  cCtx.beginPath();
  cCtx.moveTo(52, 224);
  cCtx.lineTo(267, 82);
  cCtx.lineTo(484, 224);
  cCtx.lineTo(474, 240);
  cCtx.lineTo(267, 108);
  cCtx.lineTo(62, 240);
  cCtx.closePath();
  cCtx.fill();

  // Thick organic snow cap on roof
  const snowRoofGrad = cCtx.createLinearGradient(0, 74, 0, 232);
  snowRoofGrad.addColorStop(0, '#DCE5F0');
  snowRoofGrad.addColorStop(0.7, '#B8CCE3');
  snowRoofGrad.addColorStop(1, '#8DAACD');
  cCtx.fillStyle = snowRoofGrad;
  cCtx.beginPath();
  cCtx.moveTo(48, 222);
  cCtx.quadraticCurveTo(132, 152, 267, 74);
  cCtx.quadraticCurveTo(400, 150, 488, 222);
  cCtx.quadraticCurveTo(492, 238, 470, 236);
  cCtx.quadraticCurveTo(432, 226, 398, 200);
  cCtx.quadraticCurveTo(334, 150, 267, 108);
  cCtx.quadraticCurveTo(200, 152, 134, 202);
  cCtx.quadraticCurveTo(96, 232, 62, 236);
  cCtx.quadraticCurveTo(42, 236, 48, 222);
  cCtx.closePath();
  cCtx.fill();
  // Little scalloped snow overhangs & tiny icicles
  cCtx.fillStyle = '#DCE5F0';
  for (let i = 0; i < 6; i++) {
    const lx = 70 + i * 26;
    const ly = 224 - i * 18;
    cCtx.beginPath();
    cCtx.ellipse(lx, ly + 8, 16, 10, -0.5, 0, Math.PI * 2);
    cCtx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const rx = 468 - i * 26;
    const ry = 224 - i * 18;
    cCtx.beginPath();
    cCtx.ellipse(rx, ry + 8, 16, 10, 0.5, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Subtle Christmas pine garland under eaves
  cCtx.strokeStyle = '#244134';
  cCtx.lineWidth = 8;
  cCtx.lineCap = 'round';
  cCtx.beginPath();
  cCtx.moveTo(98, 214);
  cCtx.quadraticCurveTo(182, 238, 267, 216);
  cCtx.quadraticCurveTo(352, 238, 436, 214);
  cCtx.stroke();

  // Warm recessed doorway frame (actual door animates separately!)
  cCtx.fillStyle = '#231510';
  cCtx.beginPath();
  cCtx.roundRect(166, 272, 78, 128, [34, 34, 0, 0]);
  cCtx.fill();
  // Interior warm glow inside the doorway opening (visible when door swings open)
  const doorGlow = cCtx.createRadialGradient(205, 345, 10, 205, 345, 86);
  doorGlow.addColorStop(0, '#FFF1CC');
  doorGlow.addColorStop(0.45, '#E8BA7C');
  doorGlow.addColorStop(0.85, '#D98C55');
  doorGlow.addColorStop(1, '#7A3E1D');
  cCtx.fillStyle = doorGlow;
  cCtx.beginPath();
  cCtx.roundRect(172, 278, 66, 120, [30, 30, 0, 0]);
  cCtx.fill();

  // Door outer timber trim
  cCtx.strokeStyle = '#60402E';
  cCtx.lineWidth = 6;
  cCtx.beginPath();
  cCtx.roundRect(169, 275, 72, 124, [32, 32, 0, 0]);
  cCtx.stroke();

  // Left-of-door warm lantern bracket
  cCtx.strokeStyle = '#1B1D26';
  cCtx.lineWidth = 3.5;
  cCtx.beginPath();
  cCtx.moveTo(132, 294);
  cCtx.lineTo(154, 294);
  cCtx.lineTo(154, 308);
  cCtx.stroke();
  // Lantern body
  cCtx.fillStyle = '#1E1A18';
  cCtx.fillRect(145, 308, 18, 5);
  cCtx.fillStyle = '#FFF0C2';
  cCtx.fillRect(147, 313, 14, 19);
  cCtx.fillStyle = '#1E1A18';
  cCtx.fillRect(145, 332, 18, 4);

  // Right glowing window frame (glow painted on separate flickering layer)
  cCtx.fillStyle = '#5B3D2C';
  cCtx.beginPath();
  cCtx.roundRect(288, 266, 114, 88, 6);
  cCtx.fill();
  cCtx.fillStyle = '#8DAACD';
  cCtx.beginPath();
  cCtx.roundRect(282, 348, 126, 12, 6);
  cCtx.fill();
  // Upper attic round window frame
  cCtx.fillStyle = '#5B3D2C';
  cCtx.beginPath();
  cCtx.arc(267, 174, 30, 0, Math.PI * 2);
  cCtx.fill();

  // Subtle tiny wreath accent on cabin gable
  cCtx.strokeStyle = '#264638';
  cCtx.lineWidth = 7;
  cCtx.beginPath();
  cCtx.arc(267, 238, 12, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.fillStyle = '#A8423B';
  cCtx.beginPath();
  cCtx.arc(267, 250, 3.5, 0, Math.PI * 2);
  cCtx.fill();

  // --- 6b. Flickering cabin windows & fairy bulbs overlay ---
  const [cwC, cwCtx] = makeCanvas(540, 460);
  // Right window warm glass
  const wg = cwCtx.createRadialGradient(345, 308, 8, 345, 308, 72);
  wg.addColorStop(0, '#FFF1CA');
  wg.addColorStop(0.5, '#E8BA7C');
  wg.addColorStop(1, '#D98C55');
  cwCtx.fillStyle = wg;
  cwCtx.beginPath();
  cwCtx.roundRect(296, 274, 98, 70, 3);
  cwCtx.fill();
  // Window mullions
  cwCtx.fillStyle = '#3E261B';
  cwCtx.fillRect(342, 274, 6, 70);
  cwCtx.fillRect(296, 306, 98, 6);
  // Soft frost corners inside window
  cwCtx.fillStyle = 'rgba(220,229,240,0.28)';
  cwCtx.beginPath();
  cwCtx.moveTo(296, 344);
  cwCtx.lineTo(318, 344);
  cwCtx.lineTo(296, 326);
  cwCtx.closePath();
  cwCtx.fill();

  // Attic circular window warm glass
  const ag = cwCtx.createRadialGradient(267, 174, 4, 267, 174, 24);
  ag.addColorStop(0, '#FFF1CA');
  ag.addColorStop(0.6, '#E8BA7C');
  ag.addColorStop(1, '#D98C55');
  cwCtx.fillStyle = ag;
  cwCtx.beginPath();
  cwCtx.arc(267, 174, 22, 0, Math.PI * 2);
  cwCtx.fill();
  cwCtx.fillStyle = '#3E261B';
  cwCtx.fillRect(265, 152, 4, 44);
  cwCtx.fillRect(245, 172, 44, 4);

  // Subtle warm fairy lights along eaves garland
  const bulbPts = [[122, 220], [164, 227], [214, 226], [318, 226], [368, 227], [412, 220]];
  for (const [bx, by] of bulbPts) {
    const bg = cwCtx.createRadialGradient(bx, by, 1, bx, by, 12);
    bg.addColorStop(0, '#FFF4D0');
    bg.addColorStop(0.4, 'rgba(232,186,124,0.75)');
    bg.addColorStop(1, 'rgba(232,186,124,0)');
    cwCtx.fillStyle = bg;
    cwCtx.beginPath();
    cwCtx.arc(bx, by, 12, 0, Math.PI * 2);
    cwCtx.fill();
  }
  // Lantern halo
  const lg = cwCtx.createRadialGradient(154, 322, 4, 154, 322, 74);
  lg.addColorStop(0, 'rgba(255,235,178,0.85)');
  lg.addColorStop(0.35, 'rgba(232,186,124,0.4)');
  lg.addColorStop(1, 'rgba(217,140,85,0)');
  cwCtx.fillStyle = lg;
  cwCtx.beginPath();
  cwCtx.arc(154, 322, 74, 0, Math.PI * 2);
  cwCtx.fill();

  // --- 6c. Hinged wooden cabin door (66 x 122) ---
  const [doorC, dCtx] = makeCanvas(66, 122);
  dCtx.fillStyle = '#5B3826';
  dCtx.beginPath();
  dCtx.roundRect(0, 0, 66, 122, [30, 30, 0, 0]);
  dCtx.fill();
  dCtx.strokeStyle = '#331E14';
  dCtx.lineWidth = 2;
  dCtx.beginPath();
  dCtx.moveTo(22, 4);
  dCtx.lineTo(22, 122);
  dCtx.moveTo(44, 4);
  dCtx.lineTo(44, 122);
  dCtx.stroke();
  // Brass doorknob
  dCtx.fillStyle = '#E8BA7C';
  dCtx.beginPath();
  dCtx.arc(54, 68, 4.2, 0, Math.PI * 2);
  dCtx.fill();
  // Little holly wreath on door
  dCtx.strokeStyle = '#2A4E3C';
  dCtx.lineWidth = 5;
  dCtx.beginPath();
  dCtx.arc(33, 38, 10, 0, Math.PI * 2);
  dCtx.stroke();
  dCtx.fillStyle = '#B84B42';
  dCtx.beginPath();
  dCtx.arc(33, 48, 3, 0, Math.PI * 2);
  dCtx.fill();

  // --- 6d. Spilled golden door light onto snow ---
  const [spillC, spCtx] = makeCanvas(460, 220);
  const spg = spCtx.createRadialGradient(230, 20, 12, 230, 105, 220);
  spg.addColorStop(0, 'rgba(255,236,184,0.72)');
  spg.addColorStop(0.4, 'rgba(232,186,124,0.34)');
  spg.addColorStop(1, 'rgba(217,140,85,0)');
  spCtx.fillStyle = spg;
  spCtx.beginPath();
  spCtx.moveTo(196, 0);
  spCtx.lineTo(264, 0);
  spCtx.lineTo(440, 210);
  spCtx.lineTo(20, 210);
  spCtx.closePath();
  spCtx.fill();

  // --- 7. Foreground snowbanks (framing edges cleanly) ---
  const [fgC, fgCtx] = makeCanvas(STAGE_W + 240, 240);
  fgCtx.beginPath();
  fgCtx.moveTo(0, 240);
  fgCtx.lineTo(0, 132);
  fgCtx.quadraticCurveTo(220, 96, 510, 178);
  fgCtx.quadraticCurveTo(880, 228, 1260, 166);
  fgCtx.quadraticCurveTo(1560, 118, 1840, 152);
  fgCtx.lineTo(1840, 240);
  fgCtx.closePath();
  const fgg = fgCtx.createLinearGradient(0, 96, 0, 240);
  fgg.addColorStop(0, '#8DAACD');
  fgg.addColorStop(0.55, '#4A688E');
  fgg.addColorStop(1, '#1E2D49');
  fgCtx.fillStyle = fgg;
  fgCtx.fill();
  fgCtx.save();
  fgCtx.clip();
  brushTexture(fgCtx, STAGE_W + 240, 240, ['#DCE5F0', '#2E4568', '#8DAACD'], 90, rand, 0.14, 30, 120);
  fgCtx.restore();
  drawGrassTuft(fgCtx, 135, 168, 1.35, rand);
  drawGrassTuft(fgCtx, 1690, 175, 1.25, rand);

  // --- 8. Snow footprint texture ---
  const [fpC, fpCtx] = makeCanvas(28, 14);
  fpCtx.fillStyle = 'rgba(72,101,139,0.52)';
  fpCtx.beginPath();
  fpCtx.ellipse(14, 7, 10, 4.8, 0, 0, Math.PI * 2);
  fpCtx.fill();
  fpCtx.strokeStyle = 'rgba(220,229,240,0.45)';
  fpCtx.lineWidth = 1.2;
  fpCtx.beginPath();
  fpCtx.ellipse(13, 8, 10, 4.4, 0, Math.PI * 0.15, Math.PI * 0.9);
  fpCtx.stroke();

  // --- 9. Player character (winter coat, boots, wool hat, trailing scarf) ---
  const walkFrames = [0, 1, 2, 3].map((phase) => toTex(drawTravelerCanvas(phase, false)));
  const knockFrame = toTex(drawTravelerCanvas(0, true));

  // --- 10. Subtle watercolor paper grain overlay ---
  const [pgC, pgCtx] = makeCanvas(256, 256);
  const pgRand = seeded(9911);
  for (let i = 0; i < 4200; i++) {
    const x = pgRand() * 256;
    const y = pgRand() * 256;
    pgCtx.fillStyle = pgRand() > 0.5 ? 'rgba(240,235,223,0.035)' : 'rgba(16,21,34,0.04)';
    pgCtx.fillRect(x, y, 2, 2);
  }

  // --- 11. Reusable soft particles ---
  const [sfC, sfCtx] = makeCanvas(32, 32);
  const sfg = sfCtx.createRadialGradient(16, 16, 1, 16, 16, 14);
  sfg.addColorStop(0, 'rgba(240,244,250,0.95)');
  sfg.addColorStop(0.48, 'rgba(220,229,240,0.55)');
  sfg.addColorStop(1, 'rgba(220,229,240,0)');
  sfCtx.fillStyle = sfg;
  sfCtx.fillRect(0, 0, 32, 32);

  const [smC, smCtx] = makeCanvas(96, 96);
  const smg = smCtx.createRadialGradient(48, 48, 6, 48, 48, 46);
  smg.addColorStop(0, 'rgba(220,229,240,0.34)');
  smg.addColorStop(0.55, 'rgba(141,170,205,0.16)');
  smg.addColorStop(1, 'rgba(141,170,205,0)');
  smCtx.fillStyle = smg;
  smCtx.beginPath();
  smCtx.arc(48, 48, 46, 0, Math.PI * 2);
  smCtx.fill();

  const [glC, glCtx] = makeCanvas(256, 256);
  const glg = glCtx.createRadialGradient(128, 128, 6, 128, 128, 126);
  glg.addColorStop(0, 'rgba(255,232,180,0.52)');
  glg.addColorStop(0.4, 'rgba(232,186,124,0.22)');
  glg.addColorStop(1, 'rgba(217,140,85,0)');
  glCtx.fillStyle = glg;
  glCtx.fillRect(0, 0, 256, 256);

  const [spC, skCtx] = makeCanvas(48, 48);
  skCtx.translate(24, 24);
  skCtx.fillStyle = '#FFF3CE';
  skCtx.beginPath();
  skCtx.moveTo(0, -18);
  skCtx.quadraticCurveTo(2, -2, 18, 0);
  skCtx.quadraticCurveTo(2, 2, 0, 18);
  skCtx.quadraticCurveTo(-2, 2, -18, 0);
  skCtx.quadraticCurveTo(-2, -2, 0, -18);
  skCtx.fill();

  return {
    sky: toTex(skyC),
    moon: toTex(moonC),
    mountainsFar: toTex(mtC),
    treesBack: toTex(tbC),
    midgroundHills: toTex(mhC),
    cabinBody: toTex(cabC),
    cabinWindowsGlow: toTex(cwC),
    cabinDoor: toTex(doorC),
    cabinLightSpill: toTex(spillC),
    foregroundSnow: toTex(fgC),
    footprint: toTex(fpC),
    walkFrames,
    knockFrame,
    paperGrain: toTex(pgC),
    snowFlake: toTex(sfC),
    smokePuff: toTex(smC),
    softGlow: toTex(glC),
    sparkle: toTex(spC),
  };
}

function drawTravelerCanvas(phase: number, knocking: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(120, 160);
  const cx = 64;
  const footY = 148;
  const stride = knocking ? 0 : Math.sin((phase / 4) * Math.PI * 2);
  const bob = knocking ? 0 : Math.abs(Math.cos((phase / 4) * Math.PI * 2)) * 3.5;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(22,34,56,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 2, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing knitted scarf tail reacting to breeze
  const scarfLift = Math.sin(phase * 1.6) * 8;
  ctx.fillStyle = '#B85447';
  ctx.beginPath();
  ctx.moveTo(cx - 4, 62 - bob);
  ctx.quadraticCurveTo(cx - 26, 60 - bob - scarfLift * 0.4, cx - 44, 72 - bob - scarfLift);
  ctx.lineTo(cx - 40, 82 - bob - scarfLift);
  ctx.quadraticCurveTo(cx - 22, 70 - bob, cx - 2, 72 - bob);
  ctx.closePath();
  ctx.fill();
  // Scarf stripe
  ctx.strokeStyle = '#E8BA7C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 34, 69 - bob - scarfLift * 0.8);
  ctx.lineTo(cx - 31, 79 - bob - scarfLift * 0.8);
  ctx.stroke();

  // Back leg & boot
  ctx.strokeStyle = '#1E2A40';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 3, 112 - bob);
  ctx.lineTo(cx - 4 - stride * 14, footY - 4);
  ctx.stroke();
  ctx.fillStyle = '#332018';
  ctx.beginPath();
  ctx.ellipse(cx - 1 - stride * 14, footY - 1, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front leg & boot
  ctx.strokeStyle = '#253552';
  ctx.beginPath();
  ctx.moveTo(cx + 5, 112 - bob);
  ctx.lineTo(cx + 4 + stride * 14, footY - 4);
  ctx.stroke();
  ctx.fillStyle = '#3D271E';
  ctx.beginPath();
  ctx.ellipse(cx + 8 + stride * 14, footY - 1, 9, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Winter coat (warm muted navy/slate with cream trim)
  ctx.fillStyle = '#2C4266';
  ctx.beginPath();
  ctx.moveTo(cx - 13, 62 - bob);
  ctx.quadraticCurveTo(cx, 56 - bob, cx + 14, 62 - bob);
  ctx.lineTo(cx + 21, 118 - bob);
  ctx.quadraticCurveTo(cx, 124 - bob, cx - 20, 118 - bob);
  ctx.closePath();
  ctx.fill();
  // Coat cream fur hem
  ctx.fillStyle = '#DCE5F0';
  ctx.beginPath();
  ctx.roundRect(cx - 20, 113 - bob, 41, 6, 3);
  ctx.fill();

  // Arm (raised when knocking)
  ctx.strokeStyle = '#354E75';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx + 8, 70 - bob);
  if (knocking) {
    ctx.lineTo(cx + 24, 68 - bob);
    ctx.lineTo(cx + 30, 56 - bob);
  } else {
    ctx.lineTo(cx + 12 - stride * 8, 96 - bob);
  }
  ctx.stroke();
  // Mitten
  ctx.fillStyle = '#B85447';
  ctx.beginPath();
  ctx.arc(knocking ? cx + 30 : cx + 12 - stride * 8, knocking ? 54 - bob : 98 - bob, 5, 0, Math.PI * 2);
  ctx.fill();

  // Scarf collar
  ctx.fillStyle = '#B85447';
  ctx.beginPath();
  ctx.roundRect(cx - 13, 55 - bob, 27, 11, 5);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F0D5BC';
  ctx.beginPath();
  ctx.arc(cx + 2, 43 - bob, 14, 0, Math.PI * 2);
  ctx.fill();
  // Rosy cheek
  ctx.fillStyle = 'rgba(217,120,104,0.42)';
  ctx.beginPath();
  ctx.arc(cx + 10, 46 - bob, 4, 0, Math.PI * 2);
  ctx.fill();

  // Cozy knitted beanie
  ctx.fillStyle = '#365475';
  ctx.beginPath();
  ctx.arc(cx + 1, 38 - bob, 15, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  // Hat rim
  ctx.fillStyle = '#DCE5F0';
  ctx.beginPath();
  ctx.roundRect(cx - 15, 34 - bob, 32, 7, 4);
  ctx.fill();
  // Hat pom-pom
  ctx.beginPath();
  ctx.arc(cx - 10, 22 - bob, 5.5, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

// =============================================================================
// INTERIOR CABIN TEXTURES
// =============================================================================

export interface CabinTextures {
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
  paperGrain: Texture;
}

export function createCabinTextures(): CabinTextures {
  const rand = seeded(20261224);

  // --- 1. Cozy timber interior walls, beams, floor, rug & window cutout ---
  const [bgC, bCtx] = makeCanvas(STAGE_W, STAGE_H);
  // Warm amber wood wall gradient
  const wg = bCtx.createLinearGradient(0, 0, 0, STAGE_H * 0.72);
  wg.addColorStop(0, '#2B1B15');
  wg.addColorStop(0.55, '#4A2F22');
  wg.addColorStop(1, '#3D251A');
  bCtx.fillStyle = wg;
  bCtx.fillRect(0, 0, STAGE_W, STAGE_H * 0.72);

  // Horizontal wooden wall logs
  for (let i = 0; i < 16; i++) {
    const y = i * 44;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(116,74,48,0.22)' : 'rgba(28,16,12,0.24)';
    bCtx.fillRect(0, y, STAGE_W, 24);
    bCtx.strokeStyle = 'rgba(22,12,8,0.45)';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.moveTo(0, y + 43);
    bCtx.quadraticCurveTo(STAGE_W * 0.5, y + 43 + (rand() - 0.5) * 4, STAGE_W, y + 43);
    bCtx.stroke();
  }

  // Timber ceiling beams
  bCtx.fillStyle = '#2A1812';
  bCtx.fillRect(0, 0, STAGE_W, 44);
  for (const bx of [220, 620, 1020, 1400]) {
    bCtx.fillRect(bx, 0, 26, 620);
    bCtx.fillStyle = 'rgba(232,186,124,0.08)';
    bCtx.fillRect(bx + 26, 0, 3, 620);
    bCtx.fillStyle = '#2A1812';
  }

  // Subtle wooden floor planks with perspective
  const fg = bCtx.createLinearGradient(0, 600, 0, STAGE_H);
  fg.addColorStop(0, '#3C251A');
  fg.addColorStop(0.5, '#4F3122');
  fg.addColorStop(1, '#2B1912');
  bCtx.fillStyle = fg;
  bCtx.fillRect(0, 600, STAGE_W, 300);
  bCtx.strokeStyle = 'rgba(18,10,6,0.46)';
  bCtx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const py = 610 + i * 38;
    bCtx.beginPath();
    bCtx.moveTo(0, py);
    bCtx.lineTo(STAGE_W, py);
    bCtx.stroke();
  }
  for (let i = -4; i <= 14; i++) {
    bCtx.beginPath();
    bCtx.moveTo(i * 130, 600);
    bCtx.lineTo(800 + (i * 130 - 800) * 1.45, STAGE_H);
    bCtx.stroke();
  }

  // Woven braided crimson/gold rug under armchair
  bCtx.fillStyle = '#5F2B28';
  bCtx.beginPath();
  bCtx.ellipse(810, 745, 360, 88, 0, 0, Math.PI * 2);
  bCtx.fill();
  bCtx.strokeStyle = '#E8BA7C';
  bCtx.globalAlpha = 0.45;
  bCtx.lineWidth = 6;
  bCtx.beginPath();
  bCtx.ellipse(810, 745, 318, 72, 0, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.strokeStyle = '#3B4F3E';
  bCtx.lineWidth = 4;
  bCtx.beginPath();
  bCtx.ellipse(810, 745, 274, 58, 0, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.globalAlpha = 1;

  // Bookshelf behind desk (right)
  bCtx.fillStyle = '#311E16';
  bCtx.fillRect(1080, 172, 210, 260);
  bCtx.strokeStyle = '#5B3928';
  bCtx.lineWidth = 5;
  bCtx.strokeRect(1080, 172, 210, 260);
  const bookColors = ['#6D3431', '#2B4258', '#3F5A45', '#8C6239', '#4A3142', '#7E4F33'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 250 + shelf * 84;
    bCtx.fillStyle = '#4A2F22';
    bCtx.fillRect(1080, sy, 210, 8);
    let bx = 1094;
    while (bx < 1265) {
      const bw = 12 + rand() * 14;
      const bh = 38 + rand() * 28;
      bCtx.fillStyle = bookColors[Math.floor(rand() * bookColors.length)];
      bCtx.fillRect(bx, sy - bh, bw, bh);
      bCtx.fillStyle = 'rgba(240,235,223,0.22)';
      bCtx.fillRect(bx + 2, sy - bh + 8, bw - 4, 3);
      bx += bw + 3;
    }
  }

  // Stone fireplace (left side)
  bCtx.fillStyle = '#404048';
  bCtx.beginPath();
  bCtx.roundRect(126, 200, 290, 412, [12, 12, 0, 0]);
  bCtx.fill();
  // Individual stones
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 4; c++) {
      const sx = 134 + c * 68 + (r % 2 === 0 ? 0 : -14);
      const sy = 212 + r * 38;
      bCtx.fillStyle = rand() > 0.5 ? '#515058' : '#3A3A44';
      bCtx.beginPath();
      bCtx.roundRect(Math.max(130, sx), sy, Math.min(62, 412 - sx), 32, 6);
      bCtx.fill();
    }
  }
  // Wooden mantelpiece
  bCtx.fillStyle = '#3B2318';
  bCtx.beginPath();
  bCtx.roundRect(106, 368, 330, 28, 6);
  bCtx.fill();
  // Garland & stockings on mantel
  bCtx.strokeStyle = '#264736';
  bCtx.lineWidth = 10;
  bCtx.beginPath();
  bCtx.moveTo(124, 392);
  bCtx.quadraticCurveTo(270, 418, 418, 392);
  bCtx.stroke();
  // Little hung stockings
  for (const [sx, col] of [[182, '#9E3E38'], [246, '#3A5E4B'], [320, '#9E3E38']] as Array<[number, string]>) {
    bCtx.fillStyle = col;
    bCtx.beginPath();
    bCtx.roundRect(sx, 404, 22, 34, 4);
    bCtx.fill();
    bCtx.beginPath();
    bCtx.ellipse(sx + 20, 434, 14, 9, 0.1, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillStyle = '#DCE5F0';
    bCtx.fillRect(sx - 2, 400, 26, 9);
  }
  // Fireplace hearth arch & firewood logs
  bCtx.fillStyle = '#1B110D';
  bCtx.beginPath();
  bCtx.roundRect(184, 438, 174, 166, [72, 72, 0, 0]);
  bCtx.fill();
  // Firewood logs
  bCtx.fillStyle = '#3C2217';
  bCtx.beginPath();
  bCtx.roundRect(208, 566, 126, 20, 8);
  bCtx.fill();
  bCtx.fillStyle = '#2B160F';
  bCtx.beginPath();
  bCtx.roundRect(222, 554, 98, 18, 8);
  bCtx.fill();

  // Hearth warm floor wash
  const hearthWash = bCtx.createRadialGradient(270, 590, 20, 270, 620, 440);
  hearthWash.addColorStop(0, 'rgba(217,140,85,0.42)');
  hearthWash.addColorStop(0.55, 'rgba(232,186,124,0.14)');
  hearthWash.addColorStop(1, 'rgba(217,140,85,0)');
  bCtx.fillStyle = hearthWash;
  bCtx.fillRect(0, 380, 740, 520);

  // Back window showing cold blue winter night (emotional contrast!)
  const winX = 532;
  const winY = 138;
  const winW = 248;
  const winH = 236;
  const nightW = bCtx.createLinearGradient(winX, winY, winX, winY + winH);
  nightW.addColorStop(0, '#101522');
  nightW.addColorStop(0.65, '#1E2D49');
  nightW.addColorStop(1, '#48658B');
  bCtx.fillStyle = nightW;
  bCtx.fillRect(winX, winY, winW, winH);
  // Distant snowy hills & pines through window
  bCtx.fillStyle = '#8DAACD';
  bCtx.beginPath();
  bCtx.moveTo(winX, winY + winH);
  bCtx.lineTo(winX, winY + 178);
  bCtx.quadraticCurveTo(winX + 120, winY + 148, winX + winW, winY + 186);
  bCtx.lineTo(winX + winW, winY + winH);
  bCtx.closePath();
  bCtx.fill();
  drawPine(bCtx, winX + 66, winY + 190, 74, 38, '#172338', '#90ACC9', '#DCE5F0', rand);
  drawPine(bCtx, winX + 192, winY + 198, 86, 44, '#141F33', '#84A2C2', '#DCE5F0', rand);
  // Tiny stars through window
  for (let i = 0; i < 14; i++) {
    bCtx.fillStyle = 'rgba(220,229,240,0.85)';
    bCtx.beginPath();
    bCtx.arc(winX + 16 + rand() * (winW - 32), winY + 14 + rand() * 110, 1 + rand() * 1.4, 0, Math.PI * 2);
    bCtx.fill();
  }
  // Window frost & mullions
  bCtx.strokeStyle = '#382117';
  bCtx.lineWidth = 14;
  bCtx.strokeRect(winX, winY, winW, winH);
  bCtx.fillStyle = '#382117';
  bCtx.fillRect(winX + winW / 2 - 5, winY, 10, winH);
  bCtx.fillRect(winX, winY + winH / 2 - 5, winW, 10);
  // Subtle wooden windowsill
  bCtx.fillStyle = '#4B2E20';
  bCtx.fillRect(winX - 18, winY + winH, winW + 36, 18);

  // Soft painterly grain across walls
  brushTexture(bCtx, STAGE_W, STAGE_H, ['#E8BA7C', '#1C100B', '#D98C55', '#5C3A28'], 160, rand, 0.05, 40, 150);

  // Window pane mask overlay for falling snow inside cabin window
  const [wsC, wsCtx] = makeCanvas(winW, winH);
  wsCtx.fillStyle = 'rgba(220,229,240,0.12)';
  wsCtx.beginPath();
  wsCtx.moveTo(0, winH);
  wsCtx.lineTo(42, winH);
  wsCtx.lineTo(0, winH - 36);
  wsCtx.closePath();
  wsCtx.fill();
  wsCtx.beginPath();
  wsCtx.moveTo(winW, winH);
  wsCtx.lineTo(winW - 42, winH);
  wsCtx.lineTo(winW, winH - 36);
  wsCtx.closePath();
  wsCtx.fill();

  // --- 2. Fireplace flame animation frames (3 frames) ---
  const fireplaceFlames = [0, 1, 2].map((f) => {
    const [fc, fCtx] = makeCanvas(160, 130);
    const sway = f === 0 ? -6 : f === 1 ? 7 : 1;
    const drawTongue = (x: number, w: number, h: number, col: string) => {
      fCtx.fillStyle = col;
      fCtx.beginPath();
      fCtx.moveTo(x - w, 122);
      fCtx.quadraticCurveTo(x - w * 0.7, 122 - h * 0.65, x + sway, 122 - h);
      fCtx.quadraticCurveTo(x + w * 0.7, 122 - h * 0.6, x + w, 122);
      fCtx.closePath();
      fCtx.fill();
    };
    drawTongue(80, 44, 88 + f * 6, '#D96D36');
    drawTongue(52, 24, 58 + (2 - f) * 5, '#D98C55');
    drawTongue(108, 26, 62 + f * 4, '#D98C55');
    drawTongue(80, 26, 62 + (f === 1 ? 8 : 0), '#F2C06F');
    drawTongue(80, 12, 34, '#FFF2C6');
    return toTex(fc);
  });

  // --- 3. Decorated Christmas tree (right side) ---
  const [trC, trCtx] = makeCanvas(340, 560);
  // Trunk
  trCtx.fillStyle = '#382016';
  trCtx.fillRect(152, 480, 36, 70);
  // Tree tiers
  for (let t = 0; t < 6; t++) {
    const frac = t / 5;
    const ty = 468 - frac * 315;
    const tw = 290 - frac * 195;
    const th = 148 - frac * 30;
    trCtx.fillStyle = t % 2 === 0 ? '#1E3C30' : '#25483A';
    trCtx.beginPath();
    trCtx.moveTo(170, ty - th);
    trCtx.quadraticCurveTo(170 - tw * 0.38, ty - th * 0.3, 170 - tw * 0.52, ty + 12);
    trCtx.quadraticCurveTo(170, ty + 28, 170 + tw * 0.52, ty + 12);
    trCtx.quadraticCurveTo(170 + tw * 0.38, ty - th * 0.3, 170, ty - th);
    trCtx.fill();
  }
  // Golden tinsel garland arcs
  trCtx.strokeStyle = 'rgba(232,186,124,0.58)';
  trCtx.lineWidth = 3.5;
  for (const [y, hw] of [[190, 52], [278, 86], [372, 118]]) {
    trCtx.beginPath();
    trCtx.moveTo(170 - hw, y);
    trCtx.quadraticCurveTo(170, y + 34, 170 + hw, y);
    trCtx.stroke();
  }
  // Vintage ornaments
  const orns: Array<[number, number, string]> = [
    [142, 224, '#B84A41'], [198, 250, '#E8BA7C'], [120, 314, '#E8BA7C'], [216, 304, '#B84A41'],
    [164, 336, '#8DAACD'], [92, 410, '#B84A41'], [152, 424, '#E8BA7C'], [228, 402, '#8DAACD'], [258, 434, '#B84A41'],
  ];
  for (const [ox, oy, col] of orns) {
    trCtx.fillStyle = col;
    trCtx.beginPath();
    trCtx.arc(ox, oy, 9, 0, Math.PI * 2);
    trCtx.fill();
    trCtx.fillStyle = 'rgba(255,244,218,0.6)';
    trCtx.beginPath();
    trCtx.arc(ox - 3, oy - 3, 2.6, 0, Math.PI * 2);
    trCtx.fill();
  }
  // Top star
  trCtx.save();
  trCtx.translate(170, 54);
  trCtx.fillStyle = '#F2C97D';
  trCtx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? 22 : 9;
    if (i === 0) trCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else trCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  trCtx.closePath();
  trCtx.fill();
  trCtx.restore();

  // Twinkling tree lights layer
  const [tlC, tlCtx] = makeCanvas(340, 560);
  const bulbs = [[154, 152], [186, 174], [134, 240], [202, 232], [168, 286], [116, 336], [228, 342], [140, 396], [204, 412], [78, 444], [254, 448], [170, 54]];
  for (const [lx, ly] of bulbs) {
    const lg = tlCtx.createRadialGradient(lx, ly, 1, lx, ly, ly === 54 ? 42 : 20);
    lg.addColorStop(0, '#FFF5D2');
    lg.addColorStop(0.45, 'rgba(232,186,124,0.65)');
    lg.addColorStop(1, 'rgba(232,186,124,0)');
    tlCtx.fillStyle = lg;
    tlCtx.beginPath();
    tlCtx.arc(lx, ly, ly === 54 ? 42 : 20, 0, Math.PI * 2);
    tlCtx.fill();
  }

  // --- 4. Wrapped presents pile under tree ---
  const [prC, prCtx] = makeCanvas(340, 150);
  const drawBox = (x: number, y: number, w: number, h: number, paper: string, ribbon: string) => {
    prCtx.fillStyle = 'rgba(20,12,8,0.34)';
    prCtx.beginPath();
    prCtx.ellipse(x + w / 2, y + h + 2, w * 0.54, 7, 0, 0, Math.PI * 2);
    prCtx.fill();
    prCtx.fillStyle = paper;
    prCtx.beginPath();
    prCtx.roundRect(x, y, w, h, 4);
    prCtx.fill();
    prCtx.fillStyle = ribbon;
    prCtx.fillRect(x + w * 0.44, y, w * 0.12, h);
    prCtx.fillRect(x, y + h * 0.36, w, h * 0.14);
    // Bow loops
    prCtx.beginPath();
    prCtx.ellipse(x + w * 0.42, y - 3, 9, 5, -0.3, 0, Math.PI * 2);
    prCtx.ellipse(x + w * 0.58, y - 3, 9, 5, 0.3, 0, Math.PI * 2);
    prCtx.fill();
  };
  drawBox(38, 66, 84, 62, '#8F3C37', '#E8BA7C');
  drawBox(118, 52, 92, 76, '#2F486B', '#DCE5F0');
  drawBox(212, 76, 76, 52, '#355444', '#D98C55');
  drawBox(152, 92, 62, 42, '#C79B62', '#7E2E2B');

  // --- 5. Wooden desk with Santa's handwritten list, quill & candles ---
  const [dkC, dkCtx] = makeCanvas(340, 260);
  // Desk legs & body
  dkCtx.fillStyle = '#382218';
  dkCtx.fillRect(28, 120, 20, 128);
  dkCtx.fillRect(292, 120, 20, 128);
  dkCtx.fillStyle = '#4E3022';
  dkCtx.fillRect(16, 108, 308, 38);
  // Tabletop
  dkCtx.fillStyle = '#623D2B';
  dkCtx.beginPath();
  dkCtx.roundRect(4, 96, 332, 22, 6);
  dkCtx.fill();
  // Unrolled parchment list
  dkCtx.fillStyle = '#F0EBDF';
  dkCtx.beginPath();
  dkCtx.moveTo(82, 104);
  dkCtx.lineTo(192, 94);
  dkCtx.lineTo(222, 118);
  dkCtx.lineTo(96, 126);
  dkCtx.closePath();
  dkCtx.fill();
  dkCtx.strokeStyle = 'rgba(84,60,42,0.45)';
  dkCtx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    dkCtx.beginPath();
    dkCtx.moveTo(108 + i * 2, 102 + i * 5);
    dkCtx.lineTo(176 + i * 4, 98 + i * 5);
    dkCtx.stroke();
  }
  // Ink bottle & feather quill
  dkCtx.fillStyle = '#1E2A3F';
  dkCtx.beginPath();
  dkCtx.roundRect(228, 76, 18, 22, 4);
  dkCtx.fill();
  dkCtx.strokeStyle = '#DCE5F0';
  dkCtx.lineWidth = 2.5;
  dkCtx.beginPath();
  dkCtx.moveTo(237, 78);
  dkCtx.quadraticCurveTo(252, 44, 272, 24);
  dkCtx.stroke();
  // Candle holder & tall cream candle
  dkCtx.fillStyle = '#C9A15E';
  dkCtx.beginPath();
  dkCtx.ellipse(58, 100, 18, 6, 0, 0, Math.PI * 2);
  dkCtx.fill();
  dkCtx.fillStyle = '#F0EBDF';
  dkCtx.fillRect(51, 56, 14, 44);
  // Warm book stack
  dkCtx.fillStyle = '#733834';
  dkCtx.fillRect(262, 82, 52, 14);
  dkCtx.fillStyle = '#31493E';
  dkCtx.fillRect(268, 70, 44, 12);

  // --- 6. Tufted wingback armchair ---
  const [chC, chCtx] = makeCanvas(380, 420);
  // Back shadow
  chCtx.fillStyle = 'rgba(20,10,6,0.45)';
  chCtx.beginPath();
  chCtx.ellipse(190, 392, 152, 26, 0, 0, Math.PI * 2);
  chCtx.fill();
  // Chair wooden legs
  chCtx.fillStyle = '#2B1912';
  chCtx.fillRect(72, 336, 18, 56);
  chCtx.fillRect(290, 336, 18, 56);
  // High wingback crimson velvet
  const cg = chCtx.createLinearGradient(0, 40, 0, 320);
  cg.addColorStop(0, '#7F322E');
  cg.addColorStop(0.55, '#682623');
  cg.addColorStop(1, '#4A1917');
  chCtx.fillStyle = cg;
  chCtx.beginPath();
  chCtx.roundRect(52, 28, 276, 264, [76, 76, 28, 28]);
  chCtx.fill();
  // Wing sides
  chCtx.fillStyle = '#5B221F';
  chCtx.beginPath();
  chCtx.roundRect(38, 92, 52, 174, 24);
  chCtx.roundRect(290, 92, 52, 174, 24);
  chCtx.fill();
  // Armrests & seat cushion
  chCtx.fillStyle = '#732A27';
  chCtx.beginPath();
  chCtx.roundRect(32, 224, 62, 118, 26);
  chCtx.roundRect(286, 224, 62, 118, 26);
  chCtx.fill();
  chCtx.fillStyle = '#873632';
  chCtx.beginPath();
  chCtx.roundRect(70, 268, 240, 74, 20);
  chCtx.fill();
  // Subtle gold trim stitching
  chCtx.strokeStyle = 'rgba(232,186,124,0.34)';
  chCtx.lineWidth = 3;
  chCtx.beginPath();
  chCtx.roundRect(62, 38, 256, 240, [68, 68, 22, 22]);
  chCtx.stroke();

  // --- 7. Santa body & layered expressions ---
  const [sbC, sbCtx] = makeCanvas(320, 340);
  // Boots peeking below coat
  sbCtx.fillStyle = '#241B19';
  sbCtx.beginPath();
  sbCtx.ellipse(116, 314, 30, 16, -0.1, 0, Math.PI * 2);
  sbCtx.ellipse(204, 314, 30, 16, 0.1, 0, Math.PI * 2);
  sbCtx.fill();
  // Cozy seated crimson coat body
  const scg = sbCtx.createLinearGradient(0, 70, 0, 290);
  scg.addColorStop(0, '#B0463E');
  scg.addColorStop(0.65, '#963731');
  scg.addColorStop(1, '#752823');
  sbCtx.fillStyle = scg;
  sbCtx.beginPath();
  sbCtx.moveTo(74, 88);
  sbCtx.quadraticCurveTo(160, 56, 246, 88);
  sbCtx.quadraticCurveTo(286, 178, 264, 268);
  sbCtx.quadraticCurveTo(160, 298, 56, 268);
  sbCtx.quadraticCurveTo(34, 178, 74, 88);
  sbCtx.closePath();
  sbCtx.fill();
  // Soft cream fur trim down center & hem
  sbCtx.fillStyle = '#ECE7DC';
  sbCtx.beginPath();
  sbCtx.roundRect(142, 76, 36, 200, 14);
  sbCtx.fill();
  sbCtx.beginPath();
  sbCtx.roundRect(54, 250, 212, 28, 14);
  sbCtx.fill();
  // Leather belt & brass buckle
  sbCtx.fillStyle = '#2B1F1B';
  sbCtx.fillRect(62, 186, 196, 24);
  sbCtx.strokeStyle = '#E8BA7C';
  sbCtx.lineWidth = 6;
  sbCtx.strokeRect(138, 180, 44, 36);
  // Warm seated arms resting comfortably on lap
  sbCtx.fillStyle = '#9D3B34';
  sbCtx.beginPath();
  sbCtx.roundRect(42, 106, 56, 106, 26);
  sbCtx.roundRect(222, 106, 56, 106, 26);
  sbCtx.fill();
  // Fur cuffs & gentle hands
  sbCtx.fillStyle = '#ECE7DC';
  sbCtx.beginPath();
  sbCtx.roundRect(42, 186, 58, 22, 10);
  sbCtx.roundRect(220, 186, 58, 22, 10);
  sbCtx.fill();
  sbCtx.fillStyle = '#F0D0B4';
  sbCtx.beginPath();
  sbCtx.arc(82, 218, 18, 0, Math.PI * 2);
  sbCtx.arc(238, 218, 18, 0, Math.PI * 2);
  sbCtx.fill();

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
    santaHeads[expr] = toTex(drawSantaHead(expr, false));
  }
  const santaBlink = toTex(drawSantaHead('warm', true));

  // --- 8. Candle flame & glows ---
  const [cfC, cfCtx] = makeCanvas(32, 48);
  const cfg = cfCtx.createRadialGradient(16, 28, 2, 16, 28, 16);
  cfg.addColorStop(0, '#FFF6D6');
  cfg.addColorStop(0.5, '#E8BA7C');
  cfg.addColorStop(1, 'rgba(217,140,85,0)');
  cfCtx.fillStyle = cfg;
  cfCtx.beginPath();
  cfCtx.ellipse(16, 26, 11, 18, 0, 0, Math.PI * 2);
  cfCtx.fill();
  cfCtx.fillStyle = '#FFF7DC';
  cfCtx.beginPath();
  cfCtx.ellipse(16, 28, 4.5, 9, 0, 0, Math.PI * 2);
  cfCtx.fill();

  const [wgC, wgCtx] = makeCanvas(320, 320);
  const wgg = wgCtx.createRadialGradient(160, 160, 10, 160, 160, 158);
  wgg.addColorStop(0, 'rgba(255,224,166,0.44)');
  wgg.addColorStop(0.45, 'rgba(217,140,85,0.2)');
  wgg.addColorStop(1, 'rgba(217,140,85,0)');
  wgCtx.fillStyle = wgg;
  wgCtx.fillRect(0, 0, 320, 320);

  const [spC, skCtx] = makeCanvas(48, 48);
  skCtx.translate(24, 24);
  skCtx.fillStyle = '#FFF2C6';
  skCtx.beginPath();
  skCtx.moveTo(0, -16);
  skCtx.quadraticCurveTo(2, -2, 16, 0);
  skCtx.quadraticCurveTo(2, 2, 0, 16);
  skCtx.quadraticCurveTo(-2, 2, -16, 0);
  skCtx.quadraticCurveTo(-2, -2, 0, -16);
  skCtx.fill();

  const [pgC, pgCtx] = makeCanvas(256, 256);
  const pgRand = seeded(5544);
  for (let i = 0; i < 3600; i++) {
    pgCtx.fillStyle = pgRand() > 0.5 ? 'rgba(240,235,223,0.032)' : 'rgba(24,14,10,0.04)';
    pgCtx.fillRect(pgRand() * 256, pgRand() * 256, 2, 2);
  }

  return {
    backdrop: toTex(bgC),
    windowSnowOverlay: toTex(wsC),
    fireplaceFlames,
    tree: toTex(trC),
    treeLights: toTex(tlC),
    presents: toTex(prC),
    deskAndList: toTex(dkC),
    chair: toTex(chC),
    santaBody: toTex(sbC),
    santaHeads,
    santaBlink,
    candleFlame: toTex(cfC),
    warmGlow: toTex(wgC),
    sparkle: toTex(spC),
    paperGrain: toTex(pgC),
  };
}

function drawSantaHead(expr: SantaExpression, blinking: boolean): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(220, 220);
  const cx = 110;
  const cy = 116;

  // Flowing soft white beard backdrop
  ctx.fillStyle = '#ECE7DC';
  ctx.beginPath();
  ctx.moveTo(cx - 56, cy - 6);
  ctx.quadraticCurveTo(cx - 72, cy + 58, cx - 22, cy + 88);
  ctx.quadraticCurveTo(cx, cy + 98, cx + 22, cy + 88);
  ctx.quadraticCurveTo(cx + 72, cy + 58, cx + 56, cy - 6);
  ctx.closePath();
  ctx.fill();

  // Warm face
  ctx.fillStyle = '#F2CFB0';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, 46, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy warm cheeks
  ctx.fillStyle = 'rgba(217,118,98,0.42)';
  ctx.beginPath();
  ctx.ellipse(cx - 26, cy - 2, 11, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 26, cy - 2, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy beard lower curl overlap
  ctx.fillStyle = '#F4F0E7';
  ctx.beginPath();
  ctx.ellipse(cx - 24, cy + 28, 28, 22, -0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 24, cy + 28, 28, 22, 0.2, 0, Math.PI * 2);
  ctx.ellipse(cx, cy + 44, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expression-driven mouth beneath mustache
  ctx.strokeStyle = '#6E3B2B';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (expr === 'delighted') {
    ctx.fillStyle = '#6E3028';
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 12, 0, Math.PI);
    ctx.fill();
  } else if (expr === 'surprised') {
    ctx.fillStyle = '#6E3028';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 22, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 16, expr === 'thinking' ? 7 : 12, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }

  // Mustache
  ctx.fillStyle = '#FAF6EF';
  ctx.beginPath();
  ctx.ellipse(cx - 18, cy + 11, 22, 10, -0.18, 0, Math.PI * 2);
  ctx.ellipse(cx + 18, cy + 11, 22, 10, 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Warm round nose
  ctx.fillStyle = '#E6A88E';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (with gaze shifts & blinking)
  const lookY = expr === 'checking_list' ? 4 : expr === 'searching' ? -3 : 0;
  const lookX = expr === 'searching' ? 5 : expr === 'thinking' ? -4 : 0;

  ctx.strokeStyle = '#2B201C';
  ctx.lineWidth = 3.2;
  if (blinking || expr === 'delighted' || expr === 'fond') {
    // Happy squinting crescent eyes
    for (const dx of [-18, 18]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 16, 7, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else {
    for (const dx of [-18, 18]) {
      ctx.fillStyle = '#2B201C';
      ctx.beginPath();
      ctx.arc(cx + dx + lookX, cy - 16 + lookY, expr === 'surprised' ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF6DE';
      ctx.beginPath();
      ctx.arc(cx + dx + lookX - 1.4, cy - 18 + lookY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Round gold wire spectacles
  ctx.strokeStyle = '#D9B16C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx - 18, cy - 14, 12, 0, Math.PI * 2);
  ctx.moveTo(cx - 6, cy - 14);
  ctx.lineTo(cx + 6, cy - 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 18, cy - 14, 12, 0, Math.PI * 2);
  ctx.stroke();

  // Expressive white eyebrows
  ctx.strokeStyle = '#F5F1E8';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const leftLift = expr === 'surprised' ? -8 : expr === 'thinking' ? -4 : expr === 'checking_list' ? 2 : 0;
  const rightLift = expr === 'surprised' ? -8 : expr === 'thinking' ? 2 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 28 + leftLift);
  ctx.lineTo(cx - 8, cy - 30 + leftLift * 0.5);
  ctx.moveTo(cx + 8, cy - 30 + rightLift * 0.5);
  ctx.lineTo(cx + 28, cy - 28 + rightLift);
  ctx.stroke();

  // Classic droopy Santa cap
  ctx.fillStyle = '#9E3A33';
  ctx.beginPath();
  ctx.moveTo(cx - 48, cy - 38);
  ctx.quadraticCurveTo(cx - 10, cy - 108, cx + 62, cy - 72);
  ctx.quadraticCurveTo(cx + 88, cy - 52, cx + 82, cy - 24);
  ctx.quadraticCurveTo(cx + 52, cy - 56, cx + 44, cy - 38);
  ctx.closePath();
  ctx.fill();
  // Fluffy cap brim
  ctx.fillStyle = '#F0ECE2';
  ctx.beginPath();
  ctx.roundRect(cx - 52, cy - 48, 104, 20, 10);
  ctx.fill();
  // Cap pom-pom
  ctx.beginPath();
  ctx.arc(cx + 80, cy - 22, 13, 0, Math.PI * 2);
  ctx.fill();

  return c;
}
