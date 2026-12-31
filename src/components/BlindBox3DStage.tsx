import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import {
  getBlindBoxFigure,
  getBlindBoxSeries,
  rollBlindBoxFigure,
  type BlindBoxFigureDef,
  type BlindBoxSeriesDef,
} from '../systems/blindBoxCatalog';
import {
  buildActualCarFigure,
  buildAnimeFigure,
  buildCarKeyFigure,
  buildLabubuFigure,
  buildMiniCarFigure,
  buildNyotaFigure,
  buildPopmartFigure,
} from '../systems/blindBoxModels';
import type { BlindBoxSeriesId } from '../types/recipient';

interface BlindBox3DStageProps {
  seriesId?: BlindBoxSeriesId;
  fixedFigureId?: string;
  persistedFigureId?: string;
  reducedMotion?: boolean;
  onShakeSound?: () => void;
  onOpenBoxSound?: () => void;
  onRevealSound?: () => void;
  onFigureUnboxed?: (figureId: string) => void;
}

type UnboxStage = 'sealed' | 'foil' | 'revealed';

// ── Procedural Canvas Textures ──────────────────────────────────────────────
function makeBoxFaceTexture(
  series: BlindBoxSeriesDef,
  side: 'front' | 'side' | 'top',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = side === 'top' ? 512 : 640;
  const ctx = c.getContext('2d')!;
  const isFuggler = series.brand === 'FUGGLER';

  // Base cardboard fill
  ctx.fillStyle = series.boxColors.primary;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle paper/kraft grain
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    const a = Math.random() * 0.08;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Border framing
  ctx.strokeStyle = series.boxColors.accent;
  ctx.lineWidth = side === 'top' ? 14 : 10;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

  if (side === 'top') {
    // Tear-strip perforation
    ctx.fillStyle = series.boxColors.secondary;
    ctx.fillRect(28, 210, c.width - 56, 92);
    ctx.strokeStyle = series.boxColors.accent;
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(28, 210);
    ctx.lineTo(c.width - 28, 210);
    ctx.moveTo(28, 302);
    ctx.lineTo(c.width - 28, 302);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = series.boxColors.accent;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ TEAR HERE ✦', c.width / 2, 268);
    ctx.fillStyle = series.boxColors.text;
    ctx.font = 'bold 42px serif';
    ctx.fillText(series.brand, c.width / 2, 130);
    ctx.font = 'italic 26px serif';
    ctx.fillText('BLIND BOX', c.width / 2, 415);
  } else if (side === 'front') {
    // Header ribbon
    ctx.fillStyle = series.boxColors.secondary;
    ctx.fillRect(36, 46, c.width - 72, 92);
    ctx.fillStyle = isFuggler ? '#F7EFE2' : series.boxColors.primary;
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(series.brand, c.width / 2, 112);

    // Center emblem artwork
    const cx = c.width / 2;
    const cy = 325;
    if (isFuggler) {
      // Toothy warning medallion
      ctx.fillStyle = '#231C18';
      ctx.beginPath();
      ctx.arc(cx, cy, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 8;
      ctx.stroke();
      // Mismatched eyes
      ctx.fillStyle = '#F7EFE2';
      ctx.beginPath();
      ctx.arc(cx - 46, cy - 30, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141110';
      ctx.beginPath();
      ctx.arc(cx - 42, cy - 28, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx + 28, cy - 48);
      ctx.lineTo(cx + 66, cy - 10);
      ctx.moveTo(cx + 66, cy - 48);
      ctx.lineTo(cx + 28, cy - 10);
      ctx.stroke();
      // Crooked grin
      ctx.fillStyle = '#A84E57';
      ctx.fillRect(cx - 66, cy + 20, 132, 46);
      for (let t = 0; t < 6; t++) {
        ctx.fillStyle = t === 4 ? '#E8BE54' : '#F4EFE4';
        const th = t % 2 === 0 ? 18 : 14;
        ctx.fillRect(cx - 58 + t * 20, cy + 22, 15, th);
        ctx.fillRect(cx - 56 + t * 20, cy + 64 - 14, 15, 14);
      }
      ctx.fillStyle = series.boxColors.accent;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('WARNING: WEIRD TEETH', cx, cy + 165);
    } else if (series.id === 'mini_cars' || series.id === 'actual_cars') {
      // Racing emblem badge + sleek silhouette
      ctx.fillStyle = '#141922';
      ctx.beginPath();
      ctx.arc(cx, cy, 126, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 8;
      ctx.stroke();
      // Speed stripes
      ctx.fillStyle = series.boxColors.accent;
      ctx.fillRect(cx - 88, cy + 36, 176, 8);
      ctx.fillStyle = series.boxColors.secondary;
      ctx.fillRect(cx - 68, cy + 52, 136, 5);
      // Stylized car silhouette
      ctx.fillStyle = series.boxColors.secondary;
      ctx.beginPath();
      ctx.moveTo(cx - 78, cy + 18);
      ctx.lineTo(cx - 56, cy - 22);
      ctx.lineTo(cx + 28, cy - 28);
      ctx.lineTo(cx + 76, cy + 4);
      ctx.lineTo(cx + 80, cy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = series.boxColors.accent;
      ctx.beginPath();
      ctx.arc(cx - 46, cy + 20, 18, 0, Math.PI * 2);
      ctx.arc(cx + 46, cy + 20, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = series.boxColors.accent;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(series.id === 'mini_cars' ? 'POCKET DIECAST' : 'SCALE 1:64 EDITION', cx, cy + 165);
    } else if (series.id === 'car_keys') {
      // Brushed crest & key silhouette
      ctx.fillStyle = '#11151C';
      ctx.beginPath();
      ctx.arc(cx, cy, 126, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.secondary;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = series.boxColors.secondary;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy - 42, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = series.boxColors.secondary;
      ctx.fillRect(cx - 28, cy - 12, 56, 86);
      ctx.fillStyle = series.boxColors.accent;
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = series.boxColors.secondary;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('IGNITION COLLECTIBLE', cx, cy + 165);
    } else if (series.id === 'labubu') {
      // Pointed bunny-monster silhouette & sawtooth smile
      ctx.fillStyle = '#2F3D31';
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = series.boxColors.secondary;
      ctx.beginPath();
      ctx.ellipse(cx - 34, cy - 46, 16, 48, -0.15, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy - 46, 16, 48, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, 62, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B1F1B';
      ctx.beginPath();
      ctx.arc(cx - 22, cy + 10, 8, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy + 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2B1F1B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy + 20, 32, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.fillStyle = series.boxColors.accent;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('FOREST MONSTER PLUSH', cx, cy + 165);
    } else if (series.id === 'popmarts') {
      // Glossy pastel starburst capsule
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 128);
      grad.addColorStop(0, '#FFF1DA');
      grad.addColorStop(0.55, series.boxColors.accent);
      grad.addColorStop(1, 'rgba(59,47,79,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.secondary;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 104, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('✦', cx, cy + 24);
      ctx.fillStyle = series.boxColors.secondary;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('DESIGNER ART TOY', cx, cy + 165);
    } else if (series.id === 'anime') {
      // Dynamic manga speedlines + starburst
      ctx.fillStyle = '#171324';
      ctx.beginPath();
      ctx.arc(cx, cy, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 48, cy + Math.sin(ang) * 48);
        ctx.lineTo(cx + Math.cos(ang) * 124, cy + Math.sin(ang) * 124);
        ctx.stroke();
      }
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 126, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFF3D4';
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText('★', cx, cy + 22);
      ctx.fillStyle = series.boxColors.accent;
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('CHIBI LEGENDS', cx, cy + 165);
    } else if (series.id === 'nyota_where_moments_meet') {
      // Dreamy sage/cream crescent moon & Lumi cat-ear silhouette emblem
      const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 134);
      grad.addColorStop(0, '#FFF5D8');
      grad.addColorStop(0.55, series.boxColors.accent);
      grad.addColorStop(1, 'rgba(106,131,118,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 134, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B3A33';
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.stroke();
      // Cute cat-ear Lumi silhouette perched inside crescent
      ctx.fillStyle = series.boxColors.secondary;
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy - 10);
      ctx.lineTo(cx - 32, cy - 52);
      ctx.lineTo(cx - 8, cy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 42, cy - 10);
      ctx.lineTo(cx + 32, cy - 52);
      ctx.lineTo(cx + 8, cy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3A2A24';
      ctx.beginPath();
      ctx.arc(cx - 16, cy + 10, 6, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy + 10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = series.boxColors.accent;
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('✦', cx - 68, cy - 58);
      ctx.fillText('✧', cx + 68, cy - 42);
      ctx.fillStyle = series.boxColors.secondary;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('WHERE MOMENTS MEET · PLUSH', cx, cy + 165);
    } else {
      // Quiet moonlit star medallion
      const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 136);
      grad.addColorStop(0, '#FFE4A3');
      grad.addColorStop(0.55, 'rgba(217,168,108,0.28)');
      grad.addColorStop(1, 'rgba(43,59,78,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 136, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 112, 0, Math.PI * 2);
      ctx.stroke();
      // Silhouette arch & lantern star
      ctx.fillStyle = '#1E2A38';
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 88, Math.PI, 0);
      ctx.lineTo(cx + 88, cy + 78);
      ctx.lineTo(cx - 88, cy + 78);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE4A3';
      ctx.beginPath();
      ctx.arc(cx, cy - 18, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D9A86C';
      ctx.font = 'italic 30px serif';
      ctx.fillText('✦  ?  ✦', cx, cy + 44);
    }

    // Series title footer
    ctx.fillStyle = series.boxColors.text;
    ctx.font = 'bold 34px serif';
    ctx.fillText(series.seriesName, c.width / 2, 540);
    ctx.fillStyle = series.boxColors.accent;
    ctx.font = '24px sans-serif';
    ctx.fillText('1 OF 4 TO COLLECT · SECRET 1/12', c.width / 2, 586);
  } else {
    // Side checklist
    ctx.fillStyle = series.boxColors.text;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LINEUP', c.width / 2, 92);
    ctx.fillStyle = series.boxColors.accent;
    ctx.fillRect(100, 110, c.width - 200, 4);

    series.figures.forEach((fig, i) => {
      const y = 175 + i * 96;
      ctx.fillStyle = fig.palette.primary;
      ctx.beginPath();
      ctx.arc(88, y - 6, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = series.boxColors.accent;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = series.boxColors.text;
      ctx.font = 'bold 26px serif';
      ctx.fillText(fig.name, 132, y - 8);
      ctx.fillStyle = fig.rarity === 'Secret' ? '#FFE484' : series.boxColors.accent;
      ctx.font = '20px sans-serif';
      ctx.fillText(`${fig.rarity.toUpperCase()} · ${fig.oddsLabel}`, 132, y + 20);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = series.boxColors.accent;
    ctx.font = 'italic 22px serif';
    ctx.fillText('WrapUp · Edition 2026', c.width / 2, 588);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlushTexture(baseHex: string, spotHex?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fuzzy dappled fibers
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 3 + Math.random() * 6;
    const ang = Math.random() * Math.PI * 2;
    ctx.strokeStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  if (spotHex) {
    ctx.fillStyle = spotHex;
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(
        30 + Math.random() * 196,
        30 + Math.random() * 196,
        24 + Math.random() * 28,
        18 + Math.random() * 22,
        Math.random() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeHironoFaceTexture(skinHex: string, eyeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);

  // Soft rosy cheeks
  const drawCheek = (cx: number) => {
    const g = ctx.createRadialGradient(cx, 152, 4, cx, 152, 34);
    g.addColorStop(0, 'rgba(218,125,112,0.42)');
    g.addColorStop(1, 'rgba(218,125,112,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, 152, 34, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCheek(206);
  drawCheek(306);

  // Expressive melancholic round eyes (front center around x=256)
  const drawEye = (cx: number) => {
    // Upper eyelid shadow
    ctx.strokeStyle = 'rgba(65,45,35,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, 128, 17, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Iris
    ctx.fillStyle = eyeHex;
    ctx.beginPath();
    ctx.ellipse(cx, 134, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft catchlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 4, 129, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 4, 139, 1.8, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(222);
  drawEye(290);

  // Subtle wistful brows
  ctx.strokeStyle = '#3B2B23';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(208, 108);
  ctx.lineTo(234, 102);
  ctx.moveTo(304, 108);
  ctx.lineTo(278, 102);
  ctx.stroke();

  // Tiny soft pout/nose
  ctx.fillStyle = 'rgba(182,124,102,0.4)';
  ctx.beginPath();
  ctx.arc(256, 150, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8B5A4C';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(256, 176, 10, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFoilTexture(tintHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, tintHex);
  grad.addColorStop(0.5, '#F0EDE6');
  grad.addColorStop(1, tintHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crinkle facets
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(60,55,50,0.2)';
    ctx.lineWidth = 2 + Math.random() * 3;
    ctx.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ── 3D Builders ─────────────────────────────────────────────────────────────
function buildBlindBoxAssembly(series: BlindBoxSeriesDef) {
  const group = new THREE.Group();
  const frontTex = makeBoxFaceTexture(series, 'front');
  const sideTex = makeBoxFaceTexture(series, 'side');
  const topTex = makeBoxFaceTexture(series, 'top');

  const matFront = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.84, metalness: 0.04 });
  const matSide = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.86, metalness: 0.04 });
  const matTop = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.82, metalness: 0.06 });
  const matPlain = new THREE.MeshStandardMaterial({ color: series.boxColors.primary, roughness: 0.9 });

  const w = 1.55;
  const h = 1.98;
  const d = 1.25;

  // Hollow box walls so flap actually opens to reveal foil inside!
  const wallT = 0.06;
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), matFront);
  frontWall.position.set(0, h / 2, d / 2 - wallT / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), matFront);
  backWall.position.set(0, h / 2, -d / 2 + wallT / 2);
  backWall.castShadow = true;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), matSide);
  leftWall.position.set(-w / 2 + wallT / 2, h / 2, 0);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), matSide);
  rightWall.position.set(w / 2 - wallT / 2, h / 2, 0);
  rightWall.castShadow = true;
  const floorWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, d), matPlain);
  floorWall.position.set(0, wallT / 2, 0);

  group.add(frontWall, backWall, leftWall, rightWall, floorWall);

  // Hinged top lid
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, h, -d / 2);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, d), matTop);
  lid.position.set(0, wallT / 2, d / 2);
  lid.castShadow = true;
  flapPivot.add(lid);
  group.add(flapPivot);

  // Inner metallic foil pouch (splits into left & right halves when ripped)
  const foilTex = makeFoilTexture(series.boxColors.foil);
  const foilMat = new THREE.MeshStandardMaterial({
    map: foilTex,
    roughness: 0.28,
    metalness: 0.78,
  });
  const foilGroup = new THREE.Group();
  foilGroup.position.set(0, 0.96, 0);

  const foilLeft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.62), foilMat);
  foilLeft.position.set(-0.31, 0, 0);
  foilLeft.castShadow = true;
  const foilRight = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.62), foilMat);
  foilRight.position.set(0.31, 0, 0);
  foilRight.castShadow = true;
  // Crimped top edge
  const crimpMat = new THREE.MeshStandardMaterial({
    color: series.boxColors.accent,
    roughness: 0.3,
    metalness: 0.85,
  });
  const crimpL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.12), crimpMat);
  crimpL.position.set(-0.31, 0.82, 0);
  const crimpR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.12), crimpMat);
  crimpR.position.set(0.31, 0.82, 0);
  foilGroup.add(foilLeft, foilRight, crimpL, crimpR);

  group.add(foilGroup);
  return { group, flapPivot, foilGroup, foilLeft, foilRight };
}

function buildHironoFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: fig.palette.primary, roughness: 0.76, metalness: 0.04 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.88 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: 0.3,
    metalness: 0.45,
    emissive: fig.id === 'departure_lantern' || fig.id === 'drifting_cloud_secret' ? fig.palette.accent : '#000000',
    emissiveIntensity: fig.id === 'departure_lantern' ? 0.55 : fig.id === 'drifting_cloud_secret' ? 0.38 : 0,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: fig.palette.hair ?? '#3A2B24', roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#332924', roughness: 0.72 });

  // Cloud plinth for Secret edition
  let baseY = 0;
  if (fig.id === 'drifting_cloud_secret') {
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#F2EFEA', roughness: 0.85 });
    const puffs = [
      [0, 0.14, 0, 0.56],
      [-0.36, 0.12, 0.12, 0.36],
      [0.36, 0.11, -0.08, 0.34],
      [-0.18, 0.1, -0.26, 0.3],
      [0.24, 0.1, 0.24, 0.3],
    ];
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), cloudMat);
      m.position.set(x, y, z);
      m.scale.set(1, 0.58, 1);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
    }
    baseY = 0.28;
  }

  const body = new THREE.Group();
  body.position.y = baseY;
  root.add(body);

  // Chunky cute boots & legs
  const legGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.38, 14);
  const legL = new THREE.Mesh(legGeo, bootMat);
  legL.position.set(-0.17, 0.22, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, bootMat);
  legR.position.set(0.17, 0.22, 0);
  legR.castShadow = true;
  body.add(legL, legR);

  const footGeo = new THREE.SphereGeometry(0.14, 14, 12);
  const footL = new THREE.Mesh(footGeo, bootMat);
  footL.scale.set(1, 0.65, 1.35);
  footL.position.set(-0.17, 0.08, 0.06);
  const footR = new THREE.Mesh(footGeo, bootMat);
  footR.scale.set(1, 0.65, 1.35);
  footR.position.set(0.17, 0.08, 0.06);
  body.add(footL, footR);

  // Oversized flared winter coat / torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.82, 22), coatMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  body.add(torso);

  // Arms
  const armGeo = new THREE.CylinderGeometry(0.1, 0.11, 0.52, 12);
  const armL = new THREE.Mesh(armGeo, coatMat);
  armL.position.set(-0.42, 0.76, 0.06);
  armL.rotation.z = 0.35;
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, coatMat);
  armR.position.set(0.42, 0.76, 0.12);
  armR.rotation.z = -0.35;
  armR.rotation.x = -0.45;
  armR.castShadow = true;
  body.add(armL, armR);

  const skinMat = new THREE.MeshStandardMaterial({ color: fig.palette.skin, roughness: 0.68 });
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinMat);
  handL.position.set(-0.5, 0.52, 0.08);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skinMat);
  handR.position.set(0.48, 0.62, 0.34);
  body.add(handL, handR);

  // Cozy knit scarf wrap + trailing tail
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.11, 14, 24), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.y = 1.1;
  scarfCollar.castShadow = true;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.08), scarfMat);
  scarfTail.position.set(-0.18, 0.88, 0.36);
  scarfTail.rotation.z = 0.14;
  scarfTail.rotation.x = -0.15;
  body.add(scarfCollar, scarfTail);

  // Oversized vinyl head with painted eyes
  const faceTex = makeHironoFaceTexture(fig.palette.skin, fig.palette.eye ?? '#2B221E');
  const headMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62, metalness: 0.02 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), headMat);
  head.position.y = 1.56;
  head.rotation.y = -Math.PI / 2; // center canvas UV face straight toward +Z camera
  head.scale.set(1.02, 0.96, 1.0);
  head.castShadow = true;
  body.add(head);

  // Sculpted tousled hair cap & tufts
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.525, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 1.6, -0.04);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  body.add(hairCap);

  // Cute messy hair locks framing forehead
  const lockPositions: Array<[number, number, number, number, number]> = [
    [-0.24, 1.88, 0.36, 0.25, 0.18],
    [-0.04, 1.92, 0.41, 0.38, -0.05],
    [0.18, 1.88, 0.38, 0.3, -0.22],
    [-0.45, 1.64, 0.12, 0.1, 0.55],
    [0.45, 1.64, 0.12, 0.1, -0.55],
  ];
  for (const [lx, ly, lz, rx, rz] of lockPositions) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), hairMat);
    lock.position.set(lx, ly, lz);
    lock.rotation.set(rx + Math.PI, 0, rz);
    body.add(lock);
  }

  // Variant props
  if (fig.id === 'departure_lantern') {
    // Glowing lantern in right hand
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.24, 8), accentMat);
    lantern.position.set(0.5, 0.44, 0.38);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), bootMat);
    lanternCap.position.set(0.5, 0.59, 0.38);
    const lanternLight = new THREE.PointLight('#FFD384', 1.6, 4);
    lanternLight.position.set(0.5, 0.44, 0.38);
    // Tiny vintage suitcase beside left boot
    const caseMat = new THREE.MeshStandardMaterial({ color: '#7D4D32', roughness: 0.72 });
    const suitcase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.16), caseMat);
    suitcase.position.set(-0.62, 0.16, 0.04);
    suitcase.rotation.y = 0.28;
    suitcase.castShadow = true;
    body.add(lantern, lanternCap, lanternLight, suitcase);
  } else if (fig.id === 'cloud_postman') {
    // Cream knit beanie
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.46),
      scarfMat,
    );
    beanie.position.set(0, 1.68, -0.02);
    beanie.rotation.x = -0.2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), scarfMat);
    pom.position.set(0, 2.22, -0.14);
    // Folded paper plane in right hand
    const planeMat = new THREE.MeshStandardMaterial({ color: '#F6F2E9', roughness: 0.8 });
    const plane = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 3), planeMat);
    plane.position.set(0.56, 0.72, 0.42);
    plane.rotation.set(Math.PI / 2 - 0.2, 0.15, -0.35);
    body.add(beanie, pom, plane);
  } else if (fig.id === 'midnight_window') {
    // Starlight mason jar
    const jarMat = new THREE.MeshStandardMaterial({
      color: '#DCEEFF',
      roughness: 0.15,
      transparent: true,
      opacity: 0.55,
    });
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 14), jarMat);
    jar.position.set(0.5, 0.5, 0.36);
    const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), accentMat);
    starCore.position.set(0.5, 0.5, 0.36);
    const jarGlow = new THREE.PointLight('#FFE39B', 1.4, 3.5);
    jarGlow.position.set(0.5, 0.5, 0.36);
    body.add(jar, starCore, jarGlow);
  } else if (fig.id === 'drifting_cloud_secret') {
    // Floating golden star halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 12, 32), accentMat);
    halo.position.set(0, 2.26, -0.02);
    halo.rotation.x = Math.PI / 2 - 0.15;
    const starTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
    starTop.position.set(0.36, 2.26, 0.08);
    body.add(halo, starTop);
  }

  return root;
}

function buildFugglerFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const isCat = fig.styleVariant === 'fuggler_cat';
  const furTex = makePlushTexture(
    fig.palette.primary,
    fig.id === 'calico_bandit' ? fig.palette.secondary : undefined,
  );
  const furMat = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.96, metalness: 0.02 });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.9 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: fig.id.includes('secret') ? 0.22 : 0.72,
    metalness: fig.id.includes('secret') ? 0.8 : 0.08,
  });
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#8F3C46', roughness: 0.86 });
  const toothMat = new THREE.MeshStandardMaterial({ color: '#F2ECDD', roughness: 0.48 });
  const goldToothMat = new THREE.MeshStandardMaterial({ color: '#E8BE54', roughness: 0.18, metalness: 0.92 });

  // Stubby plush feet
  const footGeo = new THREE.SphereGeometry(0.19, 14, 12);
  const footL = new THREE.Mesh(footGeo, furMat);
  footL.scale.set(1, 0.65, 1.35);
  footL.position.set(-0.28, 0.12, 0.12);
  footL.castShadow = true;
  const footR = new THREE.Mesh(footGeo, furMat);
  footR.scale.set(1, 0.65, 1.35);
  footR.position.set(0.28, 0.12, 0.12);
  footR.castShadow = true;
  root.add(footL, footR);

  // Chubby fuzzy bean body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 24), furMat);
  torso.position.y = 0.88;
  torso.scale.set(1.06, 1.15, 0.88);
  torso.castShadow = true;
  root.add(torso);

  // Belly patch on ginger/lime
  if (fig.id === 'ginger_gremlin' || fig.id === 'lime_grinner') {
    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 20, 16),
      fig.id === 'ginger_gremlin' ? secondaryMat : accentMat,
    );
    belly.position.set(0, 0.66, 0.42);
    belly.scale.set(0.95, 0.85, 0.45);
    root.add(belly);
  }

  // Stubby plush arms
  const armGeo = new THREE.CapsuleGeometry(0.14, 0.34, 8, 12);
  const armL = new THREE.Mesh(armGeo, furMat);
  armL.position.set(-0.78, 0.78, 0.08);
  armL.rotation.z = 0.62;
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, furMat);
  armR.position.set(0.78, 0.78, 0.08);
  armR.rotation.z = -0.62;
  armR.castShadow = true;
  root.add(armL, armR);

  // Ears / Horns
  if (isCat) {
    const earGeo = new THREE.ConeGeometry(0.22, 0.46, 4);
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.46, 1.66, 0.04);
    earL.rotation.set(0.08, 0.3, 0.38);
    earL.castShadow = true;
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.46, 1.68, 0.04);
    earR.rotation.set(0.08, -0.3, -0.38);
    earR.castShadow = true;
    // Inner ears
    const innerGeo = new THREE.ConeGeometry(0.12, 0.28, 4);
    const innerL = new THREE.Mesh(innerGeo, mouthMat);
    innerL.position.set(-0.45, 1.62, 0.14);
    innerL.rotation.set(0.08, 0.3, 0.38);
    const innerR = new THREE.Mesh(innerGeo, mouthMat);
    innerR.position.set(0.45, 1.64, 0.14);
    innerR.rotation.set(0.08, -0.3, -0.38);
    // Curved alley cat tail
    const tail = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.09, 10, 20, Math.PI * 1.15),
      fig.id === 'calico_bandit' ? secondaryMat : furMat,
    );
    tail.position.set(0.45, 0.62, -0.58);
    tail.rotation.y = Math.PI / 2 - 0.35;
    tail.castShadow = true;
    root.add(earL, earR, innerL, innerR, tail);
  } else if (fig.id === 'berry_snaggle') {
    const hornGeo = new THREE.ConeGeometry(0.12, 0.34, 10);
    const hL = new THREE.Mesh(hornGeo, secondaryMat);
    hL.position.set(-0.34, 1.68, 0.04);
    hL.rotation.z = 0.28;
    const hR = new THREE.Mesh(hornGeo, secondaryMat);
    hR.position.set(0.34, 1.68, 0.04);
    hR.rotation.z = -0.28;
    root.add(hL, hR);
  } else {
    // Tall floppy Fuggler ears
    const flopGeo = new THREE.CapsuleGeometry(0.13, 0.56, 8, 12);
    const eL = new THREE.Mesh(flopGeo, furMat);
    eL.position.set(-0.5, 1.72, -0.02);
    eL.rotation.z = 0.48;
    eL.castShadow = true;
    const eR = new THREE.Mesh(flopGeo, furMat);
    eR.position.set(0.5, 1.72, -0.02);
    eR.rotation.z = -0.48;
    eR.castShadow = true;
    root.add(eL, eR);
  }

  // Mismatched signature Fuggler eyes (left wide round eye + right stitched button eye)
  const scleraMat = new THREE.MeshStandardMaterial({ color: fig.palette.eye ?? '#ECE7DC', roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#141312', roughness: 0.2 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 16), scleraMat);
  eyeL.position.set(-0.26, 1.24, 0.54);
  const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), pupilMat);
  pupilL.position.set(-0.24, 1.25, 0.68);
  // Half-lidded grumpy brow over left eye
  const lidL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.16), furMat);
  lidL.position.set(-0.26, 1.36, 0.58);
  lidL.rotation.z = -0.14;

  // Stitched X-button right eye
  const btnRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.07, 18),
    fig.id.includes('secret') ? goldToothMat : accentMat,
  );
  btnRim.rotation.x = Math.PI / 2;
  btnRim.position.set(0.27, 1.22, 0.56);
  const stitchMat = new THREE.MeshStandardMaterial({ color: '#241B18', roughness: 0.8 });
  const stitch1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), stitchMat);
  stitch1.position.set(0.27, 1.22, 0.6);
  stitch1.rotation.z = Math.PI / 4;
  const stitch2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), stitchMat);
  stitch2.position.set(0.27, 1.22, 0.6);
  stitch2.rotation.z = -Math.PI / 4;
  root.add(eyeL, pupilL, lidL, btnRim, stitch1, stitch2);

  // Wide goofy open grin with individual crooked blocky teeth!
  const mouthBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.2), mouthMat);
  mouthBox.position.set(0, 0.88, 0.56);
  mouthBox.rotation.z = -0.04;
  root.add(mouthBox);

  const teethCount = 6;
  for (let i = 0; i < teethCount; i++) {
    const isGold = fig.id.includes('secret') && i === 4;
    const w = 0.095 + (i % 2) * 0.018;
    const h = 0.11 + ((i * 3) % 3) * 0.025;
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.09),
      isGold ? goldToothMat : toothMat,
    );
    tooth.position.set(-0.31 + i * 0.124, 0.96 - (i % 2) * 0.018, 0.64);
    tooth.rotation.z = ((i % 2 === 0 ? 1 : -1) * 0.08);
    root.add(tooth);
  }
  // Bottom rogue teeth
  for (let i = 0; i < 4; i++) {
    const bTooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.09), toothMat);
    bTooth.position.set(-0.22 + i * 0.145, 0.78, 0.64);
    bTooth.rotation.z = i % 2 === 0 ? -0.07 : 0.09;
    root.add(bTooth);
  }

  // Variant signature props
  if (fig.id === 'calico_bandit') {
    // Little tin-can crown
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.24, 12, 1, true), accentMat);
    crown.position.set(0.08, 1.72, 0.04);
    crown.rotation.z = -0.16;
    root.add(crown);
  } else if (fig.id === 'gold_tooth_secret') {
    // Velvet bowtie
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 6), secondaryMat);
    bowL.position.set(-0.14, 0.56, 0.62);
    bowL.rotation.z = -Math.PI / 2;
    const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 6), secondaryMat);
    bowR.position.set(0.14, 0.56, 0.62);
    bowR.rotation.z = Math.PI / 2;
    root.add(bowL, bowR);
  } else if (fig.id === 'pajama_secret') {
    // Tilted sleeping nightcap with glowing pom-pom
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.74, 16), secondaryMat);
    cap.position.set(0.12, 1.88, -0.04);
    cap.rotation.z = -0.35;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), accentMat);
    pom.position.set(0.34, 2.22, -0.04);
    root.add(cap, pom);
  } else if (fig.id === 'sleepy_munch') {
    // Tiny mini gamepad pillow
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.22, 0.14),
      new THREE.MeshStandardMaterial({ color: '#D98C55', roughness: 0.7 }),
    );
    pad.position.set(-0.56, 0.54, 0.42);
    pad.rotation.y = 0.35;
    root.add(pad);
  }

  return root;
}

export default function BlindBox3DStage({
  seriesId,
  fixedFigureId,
  persistedFigureId,
  reducedMotion = false,
  onShakeSound,
  onOpenBoxSound,
  onRevealSound,
  onFigureUnboxed,
}: BlindBox3DStageProps) {
  const series = getBlindBoxSeries(seriesId);
  const hostRef = useRef<HTMLDivElement>(null);

  const resolvedInitialFig =
    getBlindBoxFigure(series.id, persistedFigureId) ??
    getBlindBoxFigure(series.id, fixedFigureId);

  const [stage, setStage] = useState<UnboxStage>(persistedFigureId && resolvedInitialFig ? 'revealed' : 'sealed');
  const [pulledFigure] = useState<BlindBoxFigureDef>(
    () => resolvedInitialFig ?? rollBlindBoxFigure(series.id),
  );
  const [hintText, setHintText] = useState<string>(
    'Drag to spin the 3D blind box. Shake it first, or tear it open!',
  );
  const [autoSpin, setAutoSpin] = useState(true);
  const [busy, setBusy] = useState(false);

  const stageRef = useRef<UnboxStage>(stage);
  const autoSpinRef = useRef(autoSpin);
  const targetRotRef = useRef({ x: 0.14, y: -0.35 });
  const zoomRef = useRef(5.1);
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });
  const sceneHandlesRef = useRef<{
    boxGroup: THREE.Group;
    flapPivot: THREE.Group;
    foilGroup: THREE.Group;
    foilLeft: THREE.Mesh;
    foilRight: THREE.Mesh;
    figureGroup: THREE.Group;
    turntable: THREE.Group;
    particles: THREE.Points;
    camera: THREE.PerspectiveCamera;
    triggerBurst: () => void;
  } | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = Math.max(260, host.clientWidth || 520);
    const height = Math.max(280, host.clientHeight || 360);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 1.55, zoomRef.current);
    camera.lookAt(0, 0.95, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Three-point cozy hearth lighting
    const hemi = new THREE.HemisphereLight('#DCE8F7', '#4A3122', 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFE4B8', 2.0);
    key.position.set(3.5, 5.2, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 4;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#7FA9E0', 0.95);
    rim.position.set(-4, 2.8, -3.5);
    scene.add(rim);

    // Wooden collector turntable pedestal
    const turntable = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: '#5A3B2A', roughness: 0.72, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D9A86C', roughness: 0.32, metalness: 0.78 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.48, 0.18, 40), woodMat);
    plinth.position.y = -0.09;
    plinth.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.39, 0.028, 12, 48), brassMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0;
    turntable.add(plinth, trim);
    scene.add(turntable);

    // Build blind box & figure (dispatches all 9 collectible series)
    const box = buildBlindBoxAssembly(series);
    let figureGroup: THREE.Group;
    switch (pulledFigure.styleVariant) {
      case 'hirono':
        figureGroup = buildHironoFigure(pulledFigure);
        break;
      case 'fuggler_cat':
      case 'fuggler_classic':
        figureGroup = buildFugglerFigure(pulledFigure);
        break;
      case 'mini_car':
        figureGroup = buildMiniCarFigure(pulledFigure);
        break;
      case 'car_key':
        figureGroup = buildCarKeyFigure(pulledFigure);
        break;
      case 'labubu':
        figureGroup = buildLabubuFigure(pulledFigure);
        break;
      case 'popmart':
        figureGroup = buildPopmartFigure(pulledFigure);
        break;
      case 'actual_car':
        figureGroup = buildActualCarFigure(pulledFigure);
        break;
      case 'anime':
        figureGroup = buildAnimeFigure(pulledFigure);
        break;
      case 'nyota':
        figureGroup = buildNyotaFigure(pulledFigure);
        break;
    }

    turntable.add(box.group);
    turntable.add(figureGroup);

    // Apply initial visibility matching current stage
    if (stageRef.current === 'sealed') {
      box.group.visible = true;
      box.foilGroup.visible = true;
      figureGroup.visible = false;
    } else if (stageRef.current === 'foil') {
      box.group.visible = true;
      box.flapPivot.rotation.x = -Math.PI * 0.78;
      box.foilGroup.position.y = 1.9;
      figureGroup.visible = false;
    } else {
      box.group.visible = false;
      figureGroup.visible = true;
      figureGroup.position.y = 0;
    }

    // Floating sparkle particles
    const pCount = 85;
    const positions = new Float32Array(pCount * 3);
    const velocities: Array<{ vx: number; vy: number; vz: number }> = [];
    for (let i = 0; i < pCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 4.5;
      positions[i * 3 + 1] = Math.random() * 2.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
      velocities.push({
        vx: (Math.random() - 0.5) * 0.004,
        vy: 0.003 + Math.random() * 0.006,
        vz: (Math.random() - 0.5) * 0.004,
      });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#FFE6A8',
      size: 0.065,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const triggerBurst = () => {
      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        attr.setXYZ(i, (Math.random() - 0.5) * 0.4, 1.0 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4);
        velocities[i] = {
          vx: (Math.random() - 0.5) * 0.09,
          vy: 0.025 + Math.random() * 0.08,
          vz: (Math.random() - 0.5) * 0.09,
        };
      }
      attr.needsUpdate = true;
      pMat.opacity = 1;
    };

    sceneHandlesRef.current = {
      boxGroup: box.group,
      flapPivot: box.flapPivot,
      foilGroup: box.foilGroup,
      foilLeft: box.foilLeft,
      foilRight: box.foilRight,
      figureGroup,
      turntable,
      particles,
      camera,
      triggerBurst,
    };

    // Resize observer
    const ro = new ResizeObserver(() => {
      const w = Math.max(260, host.clientWidth || 520);
      const h = Math.max(280, host.clientHeight || 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    // Animation loop
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!draggingRef.current && autoSpinRef.current && !reducedMotion) {
        targetRotRef.current.y += stageRef.current === 'revealed' ? 0.0085 : 0.0045;
      }
      turntable.rotation.y += (targetRotRef.current.y - turntable.rotation.y) * 0.1;
      turntable.rotation.x += (targetRotRef.current.x - turntable.rotation.x) * 0.08;
      camera.position.z += (zoomRef.current - camera.position.z) * 0.1;

      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let px = attr.getX(i) + velocities[i].vx;
        let py = attr.getY(i) + velocities[i].vy;
        let pz = attr.getZ(i) + velocities[i].vz;
        velocities[i].vx *= 0.985;
        velocities[i].vz *= 0.985;
        if (velocities[i].vy > 0.008) velocities[i].vy *= 0.96;
        if (py > 3.1) {
          py = 0.05;
          px = (Math.random() - 0.5) * 4.2;
          pz = (Math.random() - 0.5) * 4.2;
        }
        attr.setXYZ(i, px, py, pz);
      }
      attr.needsUpdate = true;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      sceneHandlesRef.current = null;
    };
  }, [series, pulledFigure, reducedMotion]);

  const handleShake = () => {
    const h = sceneHandlesRef.current;
    if (!h || busy || stage !== 'sealed') return;
    setBusy(true);
    onShakeSound?.();
    setHintText(series.shakeHints[Math.floor(Math.random() * series.shakeHints.length)]);
    if (reducedMotion) {
      setBusy(false);
      return;
    }
    gsap.timeline({ onComplete: () => setBusy(false) })
      .to(h.boxGroup.rotation, { z: 0.14, x: 0.08, duration: 0.07 })
      .to(h.boxGroup.rotation, { z: -0.15, x: -0.07, duration: 0.08 })
      .to(h.boxGroup.rotation, { z: 0.12, x: 0.06, duration: 0.07 })
      .to(h.boxGroup.rotation, { z: -0.1, x: -0.04, duration: 0.08 })
      .to(h.boxGroup.rotation, { z: 0, x: 0, duration: 0.16, ease: 'elastic.out(1, 0.5)' });
  };

  const handleOpenBox = () => {
    const h = sceneHandlesRef.current;
    if (!h || busy || stage !== 'sealed') return;
    setBusy(true);
    onOpenBoxSound?.();
    setHintText('A sealed metallic foil pouch is inside — rip it open!');
    if (reducedMotion) {
      h.flapPivot.rotation.x = -Math.PI * 0.78;
      h.foilGroup.position.y = 1.68;
      setStage('foil');
      setBusy(false);
      return;
    }
    gsap.timeline({
      onComplete: () => {
        setStage('foil');
        setBusy(false);
      },
    })
      .to(h.flapPivot.rotation, { x: -Math.PI * 0.82, duration: 0.6, ease: 'back.out(1.4)' })
      .to(h.foilGroup.position, { y: 1.65, duration: 0.55, ease: 'power3.out' }, 0.25)
      .to(h.foilGroup.rotation, { y: Math.PI * 0.12, duration: 0.45, ease: 'power2.out' }, 0.3);
  };

  const handleRipFoil = () => {
    const h = sceneHandlesRef.current;
    if (!h || busy || stage !== 'foil') return;
    setBusy(true);
    onRevealSound?.();
    h.triggerBurst();
    targetRotRef.current = { x: 0.08, y: 0 };
    setHintText(`You pulled ${pulledFigure.name}! Drag to inspect in 360°.`);

    const finishReveal = () => {
      h.boxGroup.visible = false;
      h.figureGroup.visible = true;
      h.figureGroup.scale.set(1, 1, 1);
      h.figureGroup.position.y = 0;
      setStage('revealed');
      setBusy(false);
      onFigureUnboxed?.(pulledFigure.id);
    };

    if (reducedMotion) {
      finishReveal();
      return;
    }

    h.figureGroup.visible = true;
    h.figureGroup.scale.set(0.15, 0.15, 0.15);
    h.figureGroup.position.y = 0.6;

    gsap.timeline({ onComplete: finishReveal })
      .to(h.foilLeft.position, { x: -1.6, y: 0.5, duration: 0.52, ease: 'power3.out' })
      .to(h.foilRight.position, { x: 1.6, y: 0.5, duration: 0.52, ease: 'power3.out' }, 0)
      .to(h.foilLeft.rotation, { z: 0.9, duration: 0.52 }, 0)
      .to(h.foilRight.rotation, { z: -0.9, duration: 0.52 }, 0)
      .to(h.boxGroup.position, { y: -2.2, duration: 0.55, ease: 'power2.in' }, 0.15)
      .to(h.figureGroup.scale, { x: 1, y: 1, z: 1, duration: 0.72, ease: 'back.out(1.6)' }, 0.25)
      .to(h.figureGroup.position, { y: 0, duration: 0.72, ease: 'power3.out' }, 0.25);
  };

  const handleReplay = () => {
    const h = sceneHandlesRef.current;
    if (!h) return;
    h.boxGroup.visible = true;
    h.boxGroup.position.set(0, 0, 0);
    h.boxGroup.rotation.set(0, 0, 0);
    h.flapPivot.rotation.set(0, 0, 0);
    h.foilGroup.position.set(0, 0.96, 0);
    h.foilGroup.rotation.set(0, 0, 0);
    h.foilLeft.position.set(-0.31, 0, 0);
    h.foilLeft.rotation.set(0, 0, 0);
    h.foilRight.position.set(0.31, 0, 0);
    h.foilRight.rotation.set(0, 0, 0);
    h.figureGroup.visible = false;
    targetRotRef.current = { x: 0.14, y: -0.35 };
    setHintText('Drag to spin the 3D blind box. Shake it first, or tear it open!');
    setStage('sealed');
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPtrRef.current.x;
    const dy = e.clientY - lastPtrRef.current.y;
    lastPtrRef.current = { x: e.clientX, y: e.clientY };
    targetRotRef.current.y += dx * 0.012;
    targetRotRef.current.x = Math.max(-0.22, Math.min(0.45, targetRotRef.current.x + dy * 0.006));
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="blindbox-stage-wrap">
      <div className="blindbox-series-banner">
        <strong>{series.brand}</strong> · {series.seriesName}
      </div>

      <div
        ref={hostRef}
        className="blindbox-canvas-host"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label={`Interactive 3D ${series.displayTitle} blind box`}
      />

      <p className="blindbox-hint">{hintText}</p>

      <div className="blindbox-controls">
        {stage === 'sealed' && (
          <>
            <button type="button" className="ink-action-btn" onClick={handleShake} disabled={busy}>
              Shake Box
            </button>
            <button type="button" className="ink-action-btn primary" onClick={handleOpenBox} disabled={busy}>
              Tear Open Box ✦
            </button>
          </>
        )}
        {stage === 'foil' && (
          <button type="button" className="ink-action-btn primary" onClick={handleRipFoil} disabled={busy}>
            Rip Open Foil ✦
          </button>
        )}
        {stage === 'revealed' && (
          <>
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => {
                zoomRef.current = Math.max(3.6, zoomRef.current - 0.5);
              }}
            >
              Zoom +
            </button>
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => {
                zoomRef.current = Math.min(6.6, zoomRef.current + 0.5);
              }}
            >
              Zoom −
            </button>
            <button
              type="button"
              className="ink-action-btn"
              onClick={() => setAutoSpin((s) => !s)}
            >
              {autoSpin ? 'Pause Spin' : 'Auto Spin'}
            </button>
            <button type="button" className="ink-action-btn" onClick={handleReplay}>
              Replay 3D Unboxing
            </button>
          </>
        )}
      </div>

      {stage === 'revealed' && (
        <div className="blindbox-collector-card">
          <div className="blindbox-card-head">
            <div>
              <span className="blindbox-card-series">{series.displayTitle}</span>
              <h3 className="blindbox-card-name">{pulledFigure.name}</h3>
            </div>
            <span className={`rarity-pill ${pulledFigure.rarity.toLowerCase()}`}>
              {pulledFigure.rarity === 'Secret' ? 'SECRET ✦' : pulledFigure.rarity.toUpperCase()}
            </span>
          </div>
          <p className="blindbox-card-blurb">{pulledFigure.blurb}</p>

          <div className="blindbox-checklist">
            {series.figures.map((fig) => (
              <div
                key={fig.id}
                className={`blindbox-check-item ${fig.id === pulledFigure.id ? 'pulled' : ''}`}
              >
                <span
                  className="blindbox-swatch"
                  style={{ background: fig.palette.primary }}
                  aria-hidden="true"
                />
                <span>{fig.id === pulledFigure.id ? `${fig.name} ✓` : fig.rarity === 'Secret' ? 'Secret ???' : fig.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
