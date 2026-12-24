/**
 * Zero-dependency original audio synthesizer for WrapUp.
 * Produces warm, gentle, loopable 16-bit PCM WAV files at 22050 Hz.
 * Run via: node scripts/generate-audio.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const SR = 22050;
const BASE = path.resolve(process.cwd(), 'public', 'assets', 'audio');

// Seeded PRNG for deterministic, warm audio files
let seed = 12252026;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
}

function writeWav(relPath, samples) {
  const full = path.join(BASE, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const len = samples.length;
  const buf = Buffer.alloc(44 + len * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + len * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(len * 2, 40);

  let peak = 0;
  for (let i = 0; i < len; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.92 ? 0.92 / peak : 1;
  for (let i = 0; i < len; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] * scale));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(full, buf);
  console.log(`  ✓ ${relPath} (${(len / SR).toFixed(2)}s, ${(buf.length / 1024).toFixed(0)} KB)`);
}

function midi(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

function applyLoopCrossfade(samples, fadeSeconds = 0.6) {
  const f = Math.min(Math.floor(fadeSeconds * SR), Math.floor(samples.length / 4));
  const out = new Float32Array(samples.length - f);
  for (let i = 0; i < out.length; i++) {
    out[i] = samples[i];
  }
  for (let i = 0; i < f; i++) {
    const t = i / f;
    out[i] = samples[i] * t + samples[samples.length - f + i] * (1 - t);
  }
  return out;
}

function addFeltPiano(buf, startSec, noteMidi, durSec, vel = 0.22) {
  const freq = midi(noteMidi);
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  const attack = Math.floor(0.014 * SR);
  for (let i = 0; i < count && start + i < buf.length; i++) {
    const t = i / SR;
    const env =
      (i < attack ? i / attack : 1) *
      Math.exp(-t * (1.25 + (noteMidi - 48) * 0.03)) *
      (1 - Math.max(0, (t - durSec + 0.12) / 0.12));
    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2.001 * t) * 0.2 * Math.exp(-t * 2.5) +
      Math.sin(2 * Math.PI * freq * 3.002 * t) * 0.06 * Math.exp(-t * 4.5);
    buf[start + i] += tone * env * vel;
  }
}

function addCelesta(buf, startSec, noteMidi, durSec, vel = 0.11) {
  const freq = midi(noteMidi);
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  const attack = Math.floor(0.008 * SR);
  for (let i = 0; i < count && start + i < buf.length; i++) {
    const t = i / SR;
    const env = (i < attack ? i / attack : 1) * Math.exp(-t * 2.8);
    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.78 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.14 * Math.exp(-t * 5) +
      Math.sin(2 * Math.PI * freq * 4.01 * t) * 0.05 * Math.exp(-t * 8);
    buf[start + i] += tone * env * vel;
  }
}

function addSoftPad(buf, startSec, noteMidis, durSec, vel = 0.04) {
  const start = Math.floor(startSec * SR);
  const count = Math.floor(durSec * SR);
  for (let i = 0; i < count && start + i < buf.length; i++) {
    const t = i / SR;
    const p = t / durSec;
    const env = Math.sin(Math.PI * Math.min(1, p));
    let sum = 0;
    for (let j = 0; j < noteMidis.length; j++) {
      const f = midi(noteMidis[j]);
      sum += Math.sin(2 * Math.PI * f * t + j * 0.6);
    }
    buf[start + i] += (sum / noteMidis.length) * env * vel;
  }
}

// Simple feedback delay reverb for warmth
function addReverb(buf, decay = 0.36) {
  const d1 = Math.floor(0.11 * SR);
  const d2 = Math.floor(0.19 * SR);
  const d3 = Math.floor(0.29 * SR);
  const out = new Float32Array(buf.length);
  for (let i = 0; i < buf.length; i++) {
    const wet =
      (i >= d1 ? out[i - d1] * decay : 0) +
      (i >= d2 ? out[i - d2] * decay * 0.72 : 0) +
      (i >= d3 ? out[i - d3] * decay * 0.48 : 0);
    out[i] = buf[i] * 0.78 + wet * 0.38;
  }
  return out;
}

// --- 1. Outdoor Piano Lullaby (seamless ~16s loop) ---
function genOutdoorPiano() {
  const total = 17.6;
  const buf = new Float32Array(Math.floor(total * SR));
  const chords = [
    { t: 0.0, bass: 53, mid: [60, 64, 67], mel: [[0.0, 72], [1.0, 71], [2.0, 67], [3.0, 69]] }, // Fmaj7
    { t: 4.0, bass: 50, mid: [57, 60, 64], mel: [[0.0, 67], [1.5, 64], [2.5, 67], [3.5, 69]] }, // Dm7
    { t: 8.0, bass: 55, mid: [62, 65, 69], mel: [[0.0, 74], [1.0, 72], [2.0, 69], [3.0, 67]] }, // G9sus
    { t: 12.0, bass: 48, mid: [55, 59, 64], mel: [[0.0, 72], [1.5, 76], [2.8, 72], [3.5, 67]] }, // Cmaj7
  ];
  for (const c of chords) {
    addSoftPad(buf, c.t, c.mid, 4.6, 0.032);
    addFeltPiano(buf, c.t, c.bass, 3.8, 0.22);
    c.mid.forEach((n, idx) => addFeltPiano(buf, c.t + 0.35 + idx * 0.28, n, 2.8, 0.1));
    c.mel.forEach(([dt, n]) => {
      addFeltPiano(buf, c.t + dt, n, 2.6, 0.17);
      if (dt === 0) addCelesta(buf, c.t + 0.05, n + 12, 2.2, 0.05);
    });
  }
  return applyLoopCrossfade(addReverb(buf, 0.36), 1.6);
}

// --- 2. Cabin Hearthside Christmas Music (seamless ~16s loop) ---
function genCabinMusic() {
  const total = 17.6;
  const buf = new Float32Array(Math.floor(total * SR));
  const bars = [
    { t: 0.0, chord: [55, 62, 67, 71], arp: [67, 71, 74, 79, 74, 71] }, // Gmaj7
    { t: 4.0, chord: [52, 59, 64, 67], arp: [64, 67, 71, 76, 71, 67] }, // Em7
    { t: 8.0, chord: [48, 55, 60, 64], arp: [60, 64, 67, 72, 74, 72] }, // Cmaj9
    { t: 12.0, chord: [50, 57, 62, 66], arp: [62, 66, 69, 74, 71, 69] }, // D6
  ];
  for (const b of bars) {
    addSoftPad(buf, b.t, b.chord.slice(1), 4.6, 0.036);
    addFeltPiano(buf, b.t, b.chord[0], 3.9, 0.2);
    b.arp.forEach((n, idx) => {
      const t = b.t + idx * 0.62;
      addFeltPiano(buf, t, n, 2.1, 0.12);
      if (idx % 2 === 0) addCelesta(buf, t + 0.04, n + 12, 1.9, 0.075);
    });
  }
  // Gentle music-box sparkle motif
  const sparkle = [[1.2, 83], [2.4, 81], [5.2, 79], [6.4, 76], [9.2, 79], [10.4, 83], [13.2, 81], [14.8, 78]];
  for (const [t, n] of sparkle) addCelesta(buf, t, n, 2.4, 0.07);
  return applyLoopCrossfade(addReverb(buf, 0.4), 1.6);
}

// --- 3. Winter Wind & Distant Bells ---
function genWinterWind() {
  const total = 10.8;
  const len = Math.floor(total * SR);
  const buf = new Float32Array(len);
  let lp1 = 0, lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const white = rand() * 2 - 1;
    const gust = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 5.4), 1.6);
    const cutoff = 0.015 + gust * 0.03;
    lp1 += cutoff * (white - lp1);
    lp2 += (cutoff * 0.7) * (lp1 - lp2);
    buf[i] = lp2 * (0.35 + gust * 0.55) * 0.52;
  }
  // Soft distant sleigh bells
  for (const bt of [2.1, 6.9]) {
    addCelesta(buf, bt, 88, 2.6, 0.025);
    addCelesta(buf, bt + 0.14, 91, 2.4, 0.02);
  }
  return applyLoopCrossfade(buf, 0.8);
}

// --- 4. Fireplace Crackle ---
function genFireplace() {
  const total = 8.6;
  const len = Math.floor(total * SR);
  const buf = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const white = rand() * 2 - 1;
    lp += 0.018 * (white - lp);
    buf[i] = lp * 0.32;
    // Random warm ember pops
    if (rand() < 0.00055) {
      const popLen = Math.floor((0.004 + rand() * 0.016) * SR);
      const amp = 0.12 + rand() * 0.24;
      for (let j = 0; j < popLen && i + j < len; j++) {
        const env = Math.exp(-j / (popLen * 0.22));
        buf[i + j] += (rand() * 2 - 1) * env * amp;
      }
    }
    // Gentle soft hiss bursts
    if (rand() < 0.00018) {
      const hLen = Math.floor((0.04 + rand() * 0.1) * SR);
      const amp = 0.03 + rand() * 0.04;
      for (let j = 0; j < hLen && i + j < len; j++) {
        buf[i + j] += (rand() * 2 - 1) * Math.sin((Math.PI * j) / hLen) * amp;
      }
    }
  }
  return applyLoopCrossfade(buf, 0.6);
}

// --- 5. Menu Hover & Select ---
function genMenuHover() {
  const buf = new Float32Array(Math.floor(0.32 * SR));
  addCelesta(buf, 0, 84, 0.3, 0.14);
  addCelesta(buf, 0.025, 91, 0.28, 0.07);
  return buf;
}

function genMenuSelect() {
  const buf = new Float32Array(Math.floor(0.95 * SR));
  addCelesta(buf, 0, 76, 0.85, 0.15);
  addCelesta(buf, 0.06, 83, 0.8, 0.12);
  addFeltPiano(buf, 0, 64, 0.9, 0.18);
  return addReverb(buf, 0.28);
}

// --- 6. Snow Footsteps ---
function genFootstep(pitchShift) {
  const dur = 0.26;
  const len = Math.floor(dur * SR);
  const buf = new Float32Array(len);
  let hpPrev = 0, lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / dur / SR;
    const white = rand() * 2 - 1;
    // Two-stage snow crunch: crisp press + soft settle
    const env =
      Math.exp(-Math.pow((t - 0.16) / 0.13, 2)) * 0.85 +
      Math.exp(-Math.pow((t - 0.48) / 0.24, 2)) * 0.55;
    lp += (0.14 * pitchShift) * (white - lp);
    const high = lp - hpPrev;
    hpPrev = lp * 0.62;
    const thump = Math.sin(2 * Math.PI * (78 * pitchShift) * (i / SR)) * Math.exp(-t * 10) * 0.22;
    buf[i] = (high * 0.72 + thump) * env;
  }
  return buf;
}

// --- 7. Wooden Door Knock ---
function genDoorKnock() {
  const buf = new Float32Array(Math.floor(1.15 * SR));
  const knocks = [0.04, 0.32, 0.62];
  for (const kt of knocks) {
    const start = Math.floor(kt * SR);
    const kLen = Math.floor(0.14 * SR);
    for (let i = 0; i < kLen && start + i < buf.length; i++) {
      const t = i / SR;
      const body =
        Math.sin(2 * Math.PI * 145 * t) * Math.exp(-t * 36) * 0.58 +
        Math.sin(2 * Math.PI * 290 * t) * Math.exp(-t * 52) * 0.28 +
        (rand() * 2 - 1) * Math.exp(-t * 95) * 0.22;
      buf[start + i] += body;
    }
  }
  return addReverb(buf, 0.22);
}

// --- 8. Wooden Door Open (latch + soft creak) ---
function genDoorOpen() {
  const len = Math.floor(1.35 * SR);
  const buf = new Float32Array(len);
  // Soft latch click
  for (let i = 0; i < Math.floor(0.05 * SR); i++) {
    const t = i / SR;
    buf[i] += Math.sin(2 * Math.PI * 420 * t) * Math.exp(-t * 80) * 0.28;
  }
  // Gentle wooden hinge creak
  let phase = 0;
  for (let i = Math.floor(0.18 * SR); i < Math.floor(1.18 * SR); i++) {
    const t = (i - 0.18 * SR) / SR;
    const p = t / 1.0;
    const freq = 165 + Math.sin(p * Math.PI * 1.4) * 52 + Math.sin(t * 28) * 6;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.sin(Math.PI * p) * (0.5 + 0.5 * Math.sin(t * 22));
    buf[i] += (Math.sin(phase) * 0.4 + Math.sin(phase * 2.02) * 0.2) * env * 0.18;
  }
  return buf;
}

// --- 9. Dialogue Blip ---
function genDialogueBlip() {
  const len = Math.floor(0.048 * SR);
  const buf = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.sin((Math.PI * i) / len) * Math.exp(-t * 38);
    buf[i] = (Math.sin(2 * Math.PI * 330 * t) * 0.65 + Math.sin(2 * Math.PI * 520 * t) * 0.25) * env * 0.14;
  }
  return buf;
}

// --- 10. Paper Rustle ---
function genPaperRustle() {
  const len = Math.floor(0.55 * SR);
  const buf = new Float32Array(len);
  let lp = 0, prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.sin(Math.PI * t) * (0.45 + 0.55 * Math.sin(t * Math.PI * 6) ** 2);
    const w = rand() * 2 - 1;
    lp += 0.28 * (w - lp);
    const bp = lp - prev;
    prev = lp * 0.55;
    buf[i] = bp * env * 0.52;
  }
  return buf;
}

// --- 11. Gift Unwrap ---
function genGiftUnwrap() {
  const len = Math.floor(1.4 * SR);
  const buf = new Float32Array(len);
  let lp = 0, prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env =
      Math.exp(-Math.pow((t - 0.25) / 0.16, 2)) * 0.75 +
      Math.exp(-Math.pow((t - 0.7) / 0.28, 2)) * 0.65;
    const w = rand() * 2 - 1;
    lp += 0.34 * (w - lp);
    const bp = lp - prev;
    prev = lp * 0.5;
    buf[i] = bp * env * 0.58;
  }
  addCelesta(buf, 0.52, 79, 0.85, 0.1);
  addCelesta(buf, 0.66, 86, 0.7, 0.1);
  return addReverb(buf, 0.32);
}

// --- 12. Magic Chime ---
function genMagicChime() {
  const buf = new Float32Array(Math.floor(2.6 * SR));
  const notes = [72, 76, 79, 83, 86, 91];
  notes.forEach((n, i) => {
    addCelesta(buf, i * 0.09, n, 2.0, 0.14 - i * 0.01);
  });
  addSoftPad(buf, 0.05, [60, 67, 71], 2.2, 0.045);
  return addReverb(buf, 0.42);
}

// --- 13. Subtle Wooden Floor Creak ---
function genFloorCreak() {
  const len = Math.floor(0.72 * SR);
  const buf = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const p = t / 0.72;
    const freq = 118 + Math.sin(p * Math.PI) * 32 + Math.sin(t * 34) * 5;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.sin(Math.PI * p) * Math.exp(-p * 1.4);
    buf[i] = (Math.sin(phase) * 0.5 + Math.sin(phase * 1.98) * 0.18) * env * 0.16;
  }
  return buf;
}

console.log('Generating original WrapUp audio assets...');
writeWav('music/outdoor_piano.wav', genOutdoorPiano());
writeWav('music/cabin_christmas.wav', genCabinMusic());
writeWav('ambience/winter_wind.wav', genWinterWind());
writeWav('ambience/fireplace_crackle.wav', genFireplace());
writeWav('effects/menu_hover.wav', genMenuHover());
writeWav('effects/menu_select.wav', genMenuSelect());
writeWav('effects/footstep_snow_1.wav', genFootstep(0.95));
writeWav('effects/footstep_snow_2.wav', genFootstep(1.06));
writeWav('effects/footstep_snow_3.wav', genFootstep(0.88));
writeWav('effects/door_knock.wav', genDoorKnock());
writeWav('effects/door_open.wav', genDoorOpen());
writeWav('effects/dialogue_blip.wav', genDialogueBlip());
writeWav('effects/paper_rustle.wav', genPaperRustle());
writeWav('effects/gift_unwrap.wav', genGiftUnwrap());
writeWav('effects/magic_chime.wav', genMagicChime());
writeWav('effects/floor_creak.wav', genFloorCreak());
console.log('Done.');
