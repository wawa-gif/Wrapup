import * as THREE from 'three';
import type { BlindBoxFigureDef } from './blindBoxCatalog';

function makeFuzzyTexture(baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 3 + Math.random() * 5;
    const a = Math.random() * Math.PI * 2;
    ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabubuFaceTexture(skinHex: string, eyeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);

  // Rosy cheeks
  for (const cx of [190, 322]) {
    const g = ctx.createRadialGradient(cx, 146, 4, cx, 146, 30);
    g.addColorStop(0, 'rgba(232,126,126,0.48)');
    g.addColorStop(1, 'rgba(232,126,126,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, 146, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy oval eyes looking slightly cheeky
  for (const cx of [214, 298]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, 114, 21, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeHex;
    ctx.beginPath();
    ctx.ellipse(cx, 116, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 5, 108, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 5, 122, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Little triangle nose
  ctx.fillStyle = '#B87272';
  ctx.beginPath();
  ctx.arc(256, 138, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Signature wide mischievous 9-tooth zig-zag grin
  ctx.strokeStyle = '#2B1F1B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 122, 66, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();
  ctx.fillStyle = '#FFFDF7';
  const teeth = 9;
  for (let i = 0; i < teeth; i++) {
    const t = i / (teeth - 1);
    const ang = Math.PI * (0.2 + t * 0.6);
    const tx = 256 + Math.cos(ang) * 66;
    const ty = 122 + Math.sin(ang) * 66;
    ctx.beginPath();
    ctx.moveTo(tx - 6, ty - 2);
    ctx.lineTo(tx + 6, ty - 2);
    ctx.lineTo(tx, ty + 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2B1F1B';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAnimeFaceTexture(skinHex: string, eyeHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);

  // Soft anime blush
  for (const cx of [198, 314]) {
    const g = ctx.createRadialGradient(cx, 154, 4, cx, 154, 28);
    g.addColorStop(0, 'rgba(240,128,128,0.42)');
    g.addColorStop(1, 'rgba(240,128,128,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, 154, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big crisp anime eyes with gradient iris + bright specular highlight
  for (const cx of [216, 296]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, 130, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(cx, 110, cx, 152);
    grad.addColorStop(0, '#181422');
    grad.addColorStop(0.55, eyeHex);
    grad.addColorStop(1, '#FFF3D1');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, 132, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14111B';
    ctx.beginPath();
    ctx.ellipse(cx, 131, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - 5, 122, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 6, 139, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Thick upper lash arc
    ctx.strokeStyle = '#1D1824';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, 132, 21, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // Determined brows & tiny smile
  ctx.strokeStyle = '#2A2230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(198, 102);
  ctx.lineTo(234, 106);
  ctx.moveTo(314, 102);
  ctx.lineTo(278, 106);
  ctx.stroke();

  ctx.strokeStyle = '#A86258';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(256, 168, 12, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addWheels(
  root: THREE.Group,
  positions: Array<[number, number, number]>,
  radius: number,
  width: number,
  rimHex: string,
) {
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1A1D24', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.25, metalness: 0.86 });
  for (const [x, y, z] of positions) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    tire.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 16),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, y, z);
    root.add(tire, rim);
  }
}

// ── 1. MINI CARS (Chunky Chibi Pocket Cruisers) ─────────────────────────────
export function buildMiniCarFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const isVan = fig.id === 'mint_keivan';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: fig.palette.primary,
    roughness: 0.24,
    metalness: 0.35,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: fig.palette.secondary,
    roughness: 0.32,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#203247',
    roughness: 0.12,
    metalness: 0.65,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#FFF6CF',
    emissive: '#FFE299',
    emissiveIntensity: 0.75,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#E63B3B',
    emissive: '#FF3B3B',
    emissiveIntensity: 0.55,
  });

  // Lower chunky chassis
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.5, isVan ? 1.62 : 1.72),
    bodyMat,
  );
  lower.position.y = 0.52;
  lower.castShadow = true;
  root.add(lower);

  // Cute rounded cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, isVan ? 0.62 : 0.48, isVan ? 1.46 : 1.02),
    isVan ? stripeMat : bodyMat,
  );
  cabin.position.set(0, isVan ? 1.06 : 0.98, isVan ? -0.02 : -0.14);
  cabin.castShadow = true;
  root.add(cabin);

  // Center racing stripe for GT
  if (fig.id === 'pocket_gt' || fig.id === 'sunburst_rally') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 1.74), stripeMat);
    stripe.position.set(0, 0.78, 0);
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 1.04), stripeMat);
    roofStripe.position.set(0, 1.23, -0.14);
    root.add(stripe, roofStripe);
  }

  // Windshield & rear glass
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, isVan ? 0.34 : 0.3, isVan ? 1.18 : 0.88),
    glassMat,
  );
  glass.position.set(0, isVan ? 1.06 : 0.98, isVan ? 0.02 : -0.14);
  root.add(glass);

  // Headlamps & tail lamps
  for (const sx of [-0.36, 0.36]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.56, isVan ? 0.81 : 0.86);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), tailMat);
    tl.position.set(sx, 0.58, isVan ? -0.82 : -0.87);
    root.add(hl, tl);
  }

  // Oversized chibi wheels
  addWheels(
    root,
    [
      [-0.6, 0.28, 0.5],
      [0.6, 0.28, 0.5],
      [-0.6, 0.28, -0.5],
      [0.6, 0.28, -0.5],
    ],
    0.28,
    0.22,
    fig.palette.accent,
  );

  // Variant props
  if (fig.id === 'pocket_gt') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 0.26), stripeMat);
    wing.position.set(0, 1.02, -0.82);
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.08), bodyMat);
    postL.position.set(-0.34, 0.88, -0.82);
    const postR = postL.clone();
    postR.position.x = 0.34;
    root.add(wing, postL, postR);
  } else if (fig.id === 'sunburst_rally') {
    for (const fx of [-0.18, 0.18]) {
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 14), headMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(fx, 0.58, 0.89);
      root.add(fog);
    }
  } else if (fig.id === 'holiday_mini_secret') {
    // Tiny Christmas pine tree strapped onto roof!
    const treeMat = new THREE.MeshStandardMaterial({ color: '#2E6A46', roughness: 0.78 });
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: '#6E472C' }),
    );
    trunk.position.set(0, 1.28, -0.1);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 8), treeMat);
    c1.position.set(0, 1.48, -0.1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 8), treeMat);
    c2.position.set(0, 1.72, -0.1);
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshStandardMaterial({ color: '#FFE584', emissive: '#FFCC44', emissiveIntensity: 0.8 }),
    );
    star.position.set(0, 1.94, -0.1);
    root.add(trunk, c1, c2, star);
  }

  return root;
}

// ── 2. CAR KEYS (Sculpted Collector Key Fobs on Display Stand) ──────────────
export function buildCarKeyFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const isGold = fig.id === 'gold_hyper_secret';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: fig.palette.primary,
    roughness: isGold ? 0.18 : 0.34,
    metalness: isGold ? 0.92 : 0.42,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: fig.palette.secondary,
    roughness: 0.2,
    metalness: 0.92,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: 0.22,
    metalness: 0.65,
    emissive: isGold ? '#75E8FF' : fig.palette.accent,
    emissiveIntensity: isGold ? 0.65 : 0.18,
  });
  const strapMat = new THREE.MeshStandardMaterial({ color: fig.palette.skin, roughness: 0.8 });

  // Brass display cradle stand
  const standMat = new THREE.MeshStandardMaterial({ color: '#C89B5E', roughness: 0.28, metalness: 0.84 });
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 32), standMat);
  standBase.position.y = 0.06;
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.12), standMat);
  cradle.position.set(0, 0.28, -0.22);
  cradle.rotation.x = -0.3;
  root.add(standBase, cradle);

  // Angled sculpted key fob assembly
  const fob = new THREE.Group();
  fob.position.set(0, 1.02, 0.04);
  fob.rotation.x = -0.22;
  root.add(fob);

  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.24, 0.26), bodyMat);
  shell.castShadow = true;
  fob.add(shell);

  // Brushed metallic side rails
  for (const sx of [-0.4, 0.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.22), metalMat);
    rail.position.set(sx, 0, 0);
    fob.add(rail);
  }

  // Embossed key crest badge + 3 buttons
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20), accentMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0, 0.34, 0.14);
  fob.add(badge);

  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.13, 0.06),
      i === 2 && isGold ? accentMat : metalMat,
    );
    btn.position.set(0, 0.0 - i * 0.2, 0.135);
    fob.add(btn);
  }

  // Chrome keyring & carabiner loop at top
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 14, 32), metalMat);
  ring.position.set(0, 0.84, 0);
  fob.add(ring);

  // Leather lanyard tag
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.06), strapMat);
  tag.position.set(0.36, 0.62, 0.02);
  tag.rotation.z = -0.35;
  tag.castShadow = true;
  fob.add(tag);

  // Fold-out steel key blade on Bayside edition
  if (fig.id === 'skyline_blue_key') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.06), metalMat);
    blade.position.set(0.56, -0.36, 0);
    blade.rotation.z = 0.65;
    fob.add(blade);
  }

  return root;
}

// ── 3. LABUBU (Pointy-Eared Plush Forest Monster with Vinyl Face) ───────────
export function buildLabubuFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    map: makeFuzzyTexture(fig.palette.primary),
    roughness: 0.94,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.75 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: fig.id === 'golden_king_secret' ? 0.2 : 0.7,
    metalness: fig.id === 'golden_king_secret' ? 0.88 : 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: fig.palette.skin, roughness: 0.55 });

  // Stubby plush feet
  for (const sx of [-0.2, 0.2]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
    foot.scale.set(1, 0.65, 1.3);
    foot.position.set(sx, 0.1, 0.08);
    foot.castShadow = true;
    root.add(foot);
  }

  // Chubby fuzzy onesie torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 20), furMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  root.add(torso);

  // Stubby arms + vinyl hands
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 10), furMat);
    arm.position.set(sx * 0.44, 0.66, 0.08);
    arm.rotation.z = sx * 0.55;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), skinMat);
    paw.position.set(sx * 0.54, 0.49, 0.12);
    root.add(arm, paw);
  }

  // Big plush hood head
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.56, 26, 20), furMat);
  hood.scale.set(1.06, 0.96, 0.94);
  hood.position.set(0, 1.28, -0.02);
  hood.castShadow = true;
  root.add(hood);

  // Smooth vinyl face plate inset on front of hood
  const faceTex = makeLabubuFaceTexture(fig.palette.skin, fig.palette.eye ?? '#2C221D');
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 28, 20),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.46 }),
  );
  face.scale.set(1.06, 0.88, 0.68);
  face.position.set(0, 1.25, 0.22);
  face.rotation.y = -Math.PI / 2;
  root.add(face);

  // Tall upright pointed bunny-monster ears!
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.78, 14), furMat);
    ear.position.set(sx * 0.26, 2.02, -0.02);
    ear.rotation.z = sx * -0.16;
    ear.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 12), innerEarMat);
    inner.position.set(sx * 0.26, 1.98, 0.08);
    inner.rotation.z = sx * -0.16;
    root.add(ear, inner);
  }

  // Variant accessories
  if (fig.id === 'berry_lychee') {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), accentMat);
    bell.position.set(0, 0.84, 0.34);
    root.add(bell);
  } else if (fig.id === 'sea_salt_winter') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 12, 22), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.88;
    root.add(scarf);
  } else if (fig.id === 'golden_king_secret') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.22, 6, 1, true), accentMat);
    crown.position.set(0, 1.84, 0.06);
    crown.rotation.z = 0.1;
    root.add(crown);
  }

  return root;
}

// ── 4. POP MART (Glossy Designer Vinyl Art Toys) ────────────────────────────
export function buildPopmartFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: fig.palette.primary,
    roughness: 0.28,
    metalness: fig.id === 'crystal_prince_secret' ? 0.35 : 0.08,
  });
  const secMat = new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.36 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: 0.22,
    metalness: 0.72,
    emissive: fig.id === 'retro_bot' || fig.id === 'crystal_prince_secret' ? fig.palette.accent : '#000000',
    emissiveIntensity: 0.36,
  });

  if (fig.id === 'retro_bot') {
    // Boxy glossy mint retro-robot
    const legGeo = new THREE.BoxGeometry(0.22, 0.36, 0.28);
    for (const sx of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(legGeo, secMat);
      leg.position.set(sx, 0.18, 0);
      leg.castShadow = true;
      root.add(leg);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.56), mainMat);
    body.position.y = 0.72;
    body.castShadow = true;
    root.add(body);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.06), accentMat);
    screen.position.set(0, 0.74, 0.29);
    root.add(screen);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.76, 0.72), mainMat);
    head.position.y = 1.48;
    head.castShadow = true;
    root.add(head);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.42, 0.06),
      new THREE.MeshStandardMaterial({ color: fig.palette.skin, roughness: 0.12 }),
    );
    visor.position.set(0, 1.48, 0.36);
    root.add(visor);
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16), accentMat);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(ex, 1.48, 0.39);
      root.add(eye);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 10), secMat);
    stem.position.y = 2.04;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), accentMat);
    tip.position.y = 2.26;
    root.add(stem, tip);
    return root;
  }

  // Stylized rounded designer vinyl figure (Astro-Bunny / Cloud Bear / Prism Starlight)
  for (const sx of [-0.17, 0.17]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.24, 6, 12), mainMat);
    leg.position.set(sx, 0.24, 0);
    leg.castShadow = true;
    root.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), mainMat);
  torso.scale.set(1, 1.12, 0.88);
  torso.position.y = 0.72;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 28, 22),
    new THREE.MeshStandardMaterial({
      map: makeAnimeFaceTexture(fig.palette.skin, fig.palette.eye ?? '#2D2538'),
      roughness: 0.3,
    }),
  );
  head.position.y = 1.48;
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  root.add(head);

  if (fig.id === 'astro_bunny') {
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 26, 20),
      new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.08, transparent: true, opacity: 0.28 }),
    );
    bubble.position.y = 1.48;
    root.add(bubble);
    for (const sx of [-0.22, 0.22]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.44, 8, 12), accentMat);
      ear.position.set(sx, 2.1, -0.05);
      ear.rotation.z = sx * -0.25;
      root.add(ear);
    }
  } else if (fig.id === 'cloud_bear') {
    for (const sx of [-0.36, 0.36]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mainMat);
      ear.position.set(sx, 1.9, 0);
      root.add(ear);
    }
    const cloudBelt = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 12, 24), secMat);
    cloudBelt.rotation.x = Math.PI / 2;
    cloudBelt.position.y = 0.72;
    root.add(cloudBelt);
  } else {
    // Prism Starlight orbiting rings + crystal prism
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.03, 12, 48), accentMat);
    ring1.position.y = 1.15;
    ring1.rotation.set(1.15, 0.35, 0);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 12, 48), secMat);
    ring2.position.y = 1.15;
    ring2.rotation.set(1.45, -0.55, 0.2);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
    star.position.set(0, 2.24, 0);
    root.add(ring1, ring2, star);
  }

  return root;
}

// ── 5. ACTUAL CARS (Sleek 1:64 Scale Garage Silhouettes) ────────────────────
export function buildActualCarFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const isSuv = fig.id === 'alpine_suv';
  const isGold = fig.id === 'chrome_hyper_secret';
  const paintMat = new THREE.MeshStandardMaterial({
    color: fig.palette.primary,
    roughness: isSuv ? 0.56 : 0.18,
    metalness: isGold ? 0.94 : 0.62,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: fig.palette.skin,
    roughness: 0.1,
    metalness: 0.85,
  });
  const lightBarMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: fig.palette.accent,
    emissiveIntensity: 0.9,
  });
  const tailBarMat = new THREE.MeshStandardMaterial({
    color: '#FF3B3B',
    emissive: '#FF2A2A',
    emissiveIntensity: 0.85,
  });

  // Low sleek chassis (or tall boxy SUV)
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, isSuv ? 0.46 : 0.28, isSuv ? 1.88 : 2.18),
    paintMat,
  );
  lower.position.y = isSuv ? 0.48 : 0.34;
  lower.castShadow = true;
  root.add(lower);

  // Raked cabin / greenhouse
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, isSuv ? 0.48 : 0.26, isSuv ? 1.44 : 1.02),
    glassMat,
  );
  cabin.position.set(0, isSuv ? 0.94 : 0.58, isSuv ? -0.14 : -0.1);
  cabin.castShadow = true;
  root.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.06, isSuv ? 1.42 : 0.84),
    isGold ? new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.2, metalness: 0.8 }) : paintMat,
  );
  roof.position.set(0, isSuv ? 1.18 : 0.72, isSuv ? -0.14 : -0.14);
  root.add(roof);

  // Sleek LED headlights & full-width rear light bar
  const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.04), lightBarMat);
  frontBar.position.set(0, isSuv ? 0.54 : 0.38, isSuv ? 0.95 : 1.1);
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.04), tailBarMat);
  rearBar.position.set(0, isSuv ? 0.56 : 0.4, isSuv ? -0.95 : -1.1);
  root.add(frontBar, rearBar);

  // Wheels tucked cleanly inside arches
  addWheels(
    root,
    [
      [-0.5, isSuv ? 0.24 : 0.21, isSuv ? 0.58 : 0.68],
      [0.5, isSuv ? 0.24 : 0.21, isSuv ? 0.58 : 0.68],
      [-0.5, isSuv ? 0.24 : 0.21, isSuv ? -0.58 : -0.68],
      [0.5, isSuv ? 0.24 : 0.21, isSuv ? -0.58 : -0.68],
    ],
    isSuv ? 0.24 : 0.21,
    0.16,
    fig.palette.secondary,
  );

  // Signature silhouette details
  if (fig.id === 'jdm_coupe' || fig.id === 'chrome_hyper_secret') {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.05, 0.22),
      isGold ? new THREE.MeshStandardMaterial({ color: fig.palette.secondary, metalness: 0.85, roughness: 0.2 }) : paintMat,
    );
    wing.position.set(0, 0.66, -1.0);
    for (const sx of [-0.32, 0.32]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.08), glassMat);
      p.position.set(sx, 0.55, -0.98);
      root.add(p);
    }
    root.add(wing);
  }
  if (isSuv) {
    const spare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.14, 18),
      new THREE.MeshStandardMaterial({ color: '#181B20', roughness: 0.85 }),
    );
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.64, -1.01);
    root.add(spare);
  }
  if (isGold) {
    for (const sx of [-0.49, 0.49]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 1.48), lightBarMat);
      strip.position.set(sx, 0.24, 0);
      root.add(strip);
    }
  }

  return root;
}

// ── 6. ANIME (Chibi Legends Collectible Figurines) ──────────────────────────
export function buildAnimeFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: fig.palette.primary, roughness: 0.6 });
  const secMat = new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: fig.palette.hair ?? '#232028', roughness: 0.58 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: fig.palette.accent,
    roughness: 0.22,
    metalness: 0.72,
    emissive: fig.id === 'shonen_brawler' || fig.id === 'celestial_hero_secret' ? fig.palette.accent : '#000000',
    emissiveIntensity: 0.55,
  });

  // Collector base disc
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 0.07, 32),
    new THREE.MeshStandardMaterial({ color: fig.palette.accent, roughness: 0.3, transparent: true, opacity: 0.4 }),
  );
  disc.position.y = 0.035;
  root.add(disc);

  // Chibi boots & legs
  for (const sx of [-0.15, 0.15]) {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 12), secMat);
    boot.position.set(sx, 0.22, 0);
    boot.castShadow = true;
    root.add(boot);
  }

  // Outfit torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 0.72, 18), mainMat);
  torso.position.y = 0.66;
  torso.castShadow = true;
  root.add(torso);

  // Head with crisp painted anime face texture
  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 30, 22),
    new THREE.MeshStandardMaterial({
      map: makeAnimeFaceTexture(fig.palette.skin, fig.palette.eye ?? '#3B82D6'),
      roughness: 0.46,
    }),
  );
  face.position.y = 1.44;
  face.rotation.y = -Math.PI / 2;
  face.castShadow = true;
  root.add(face);

  // Hair cap + dramatic spiky anime locks
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.51, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 1.48, -0.05);
  hairCap.rotation.x = -0.18;
  root.add(hairCap);

  const spikes: Array<[number, number, number, number, number]> = [
    [-0.36, 1.72, 0.24, 0.2, 0.65],
    [-0.14, 1.9, 0.22, 0.25, 0.2],
    [0.14, 1.92, 0.22, 0.25, -0.2],
    [0.36, 1.72, 0.24, 0.2, -0.65],
    [0, 1.78, -0.34, -0.7, 0],
  ];
  for (const [x, y, z, rx, rz] of spikes) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 8), hairMat);
    sp.position.set(x, y, z);
    sp.rotation.set(rx + Math.PI, 0, rz);
    root.add(sp);
  }

  // Variant anime props & silhouettes
  if (fig.id === 'midnight_swordsman') {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.09, 12, 22), secMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.98;
    const capeTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.06), secMat);
    capeTail.position.set(-0.28, 0.62, -0.34);
    capeTail.rotation.x = 0.32;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.38, 0.09), accentMat);
    blade.position.set(0.54, 0.96, 0.22);
    blade.rotation.z = -0.38;
    root.add(scarf, capeTail, blade);
  } else if (fig.id === 'starlight_mage') {
    // Flowing twin-tails + witch hat + crescent staff
    for (const sx of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.96, 12), hairMat);
      tail.position.set(sx * 0.56, 1.06, -0.18);
      tail.rotation.z = sx * 0.24;
      root.add(tail);
    }
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.05, 28), mainMat);
    brim.position.set(0, 1.88, -0.02);
    brim.rotation.z = -0.1;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 18), mainMat);
    hat.position.set(0.06, 2.22, -0.04);
    hat.rotation.z = -0.18;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.56, 10), secMat);
    staff.position.set(0.54, 0.86, 0.26);
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 20, Math.PI * 1.45), accentMat);
    moon.position.set(0.54, 1.72, 0.26);
    root.add(brim, hat, staff, moon);
  } else if (fig.id === 'shonen_brawler') {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16), accentMat);
    orb.position.set(0.54, 0.86, 0.34);
    const glow = new THREE.PointLight('#FFCC55', 1.5, 3.6);
    glow.position.copy(orb.position);
    root.add(orb, glow);
  } else if (fig.id === 'celestial_hero_secret') {
    // Fanned golden energy wings + radiant blade + halo
    for (const sx of [-1, 1]) {
      for (let w = 0; w < 3; w++) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.78 - w * 0.14, 0.12, 0.05), accentMat);
        wing.position.set(sx * (0.64 - w * 0.08), 1.02 + w * 0.18, -0.34);
        wing.rotation.z = sx * (0.35 + w * 0.22);
        root.add(wing);
      }
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 12, 32), secMat);
    halo.position.set(0, 2.12, -0.05);
    halo.rotation.x = Math.PI / 2 - 0.2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.46, 0.14), accentMat);
    blade.position.set(0.58, 1.02, 0.28);
    blade.rotation.z = -0.35;
    root.add(halo, blade);
  }

  return root;
}

// ── 7. NYOTA: Where Moments Meet (Vinyl-Plush Dolls & Lumi) ────────────────
function makeNyotaFaceTexture(skinHex: string, eyeHex: string, sleepy = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);

  // Soft pastel rosy blush gradients
  for (const cx of [186, 326]) {
    const g = ctx.createRadialGradient(cx, 152, 4, cx, 152, 34);
    g.addColorStop(0, 'rgba(235,142,142,0.46)');
    g.addColorStop(1, 'rgba(235,142,142,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, 152, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft arched eyebrows
  ctx.strokeStyle = 'rgba(92,68,56,0.68)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [cx, dir] of [[212, -1], [300, 1]] as Array<[number, number]>) {
    ctx.beginPath();
    ctx.arc(cx, 92, 20, Math.PI * 1.18 + dir * 0.04, Math.PI * 1.82 + dir * 0.04);
    ctx.stroke();
  }

  if (sleepy) {
    // Serene sleepy closed arcs
    ctx.strokeStyle = eyeHex;
    ctx.lineWidth = 7;
    for (const cx of [214, 298]) {
      ctx.beginPath();
      ctx.arc(cx, 118, 18, Math.PI * 0.14, Math.PI * 0.86);
      ctx.stroke();
    }
  } else {
    // Big dreamy reflective POP MART eyes with starlight catchlights
    for (const cx of [212, 300]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(cx, 124, 24, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      const ig = ctx.createLinearGradient(cx, 102, cx, 148);
      ig.addColorStop(0, eyeHex);
      ig.addColorStop(1, '#6C544B');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.ellipse(cx, 126, 17, 21, 0, 0, Math.PI * 2);
      ctx.fill();

      // Primary specular starlight & lower warm bounce
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 6, 116, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,244,205,0.92)';
      ctx.beginPath();
      ctx.arc(cx + 6, 136, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Delicate upper lash curve
      ctx.strokeStyle = '#382721';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, 125, 24, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
  }

  // Tiny button nose dot & serene gentle smile
  ctx.fillStyle = 'rgba(210,145,126,0.45)';
  ctx.beginPath();
  ctx.arc(256, 148, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9D6257';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 160, 12, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMiniCatLumi(coatHex = '#FBF7F0', earInnerHex = '#EBA9AE'): THREE.Group {
  const cat = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ map: makeFuzzyTexture(coatHex), roughness: 0.92 });
  const inner = new THREE.MeshStandardMaterial({ color: earInnerHex, roughness: 0.72 });
  const nose = new THREE.MeshStandardMaterial({ color: '#E89CA4', roughness: 0.5 });
  const eye = new THREE.MeshStandardMaterial({ color: '#2F2420', roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), fur);
  body.scale.set(1, 0.95, 1.15);
  body.position.y = 0.16;
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), fur);
  head.position.set(0, 0.35, 0.08);
  head.castShadow = true;
  cat.add(body, head);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 8), fur);
    ear.position.set(sx * 0.1, 0.48, 0.08);
    ear.rotation.z = -sx * 0.25;
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 6), inner);
    earIn.position.set(sx * 0.1, 0.47, 0.11);
    earIn.rotation.z = -sx * 0.25;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eye);
    e.position.set(sx * 0.055, 0.36, 0.22);
    cat.add(ear, earIn, e);
  }
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), nose);
  n.position.set(0, 0.33, 0.235);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 14, Math.PI * 1.25), fur);
  tail.position.set(0.08, 0.18, -0.14);
  tail.rotation.y = Math.PI / 2;
  cat.add(n, tail);
  return cat;
}

export function buildNyotaFigure(fig: BlindBoxFigureDef): THREE.Group {
  const root = new THREE.Group();
  const isDragonSecret = fig.id === 'spring_outing_secret';
  const isSleepy = fig.id === 'sunny_nap';

  const primaryPlush = new THREE.MeshStandardMaterial({
    map: makeFuzzyTexture(fig.palette.primary),
    roughness: 0.9,
  });
  const secPlush = new THREE.MeshStandardMaterial({
    map: makeFuzzyTexture(fig.palette.secondary),
    roughness: 0.88,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: fig.palette.accent, roughness: 0.45, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: fig.palette.skin, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: fig.palette.hair ?? '#5B4438', roughness: 0.72 });

  // Soft pastel matte pedestal disc with champagne-gold trim
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.78, 0.075, 36),
    new THREE.MeshStandardMaterial({ color: fig.palette.secondary, roughness: 0.65 }),
  );
  ped.position.y = 0.0375;
  ped.receiveShadow = true;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.024, 10, 42),
    accentMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.068;
  root.add(ped, rim);

  // Cozy vinyl-plush slippers & legs
  for (const sx of [-0.17, 0.17]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.115, 0.3, 14),
      fig.id === 'hi_lumi' ? secPlush : primaryPlush,
    );
    leg.position.set(sx, 0.22, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), secPlush);
    shoe.scale.set(0.95, 0.6, 1.32);
    shoe.position.set(sx, 0.11, 0.05);
    shoe.castShadow = true;
    root.add(leg, shoe);
  }

  // Chubby plush doll torso
  const torso = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 20),
    primaryPlush,
  );
  torso.scale.set(0.96, 1.08, 0.88);
  torso.position.y = 0.68;
  torso.castShadow = true;
  root.add(torso);

  // Tiny plush sleeves & matte vinyl hands
  for (const sx of [-1, 1]) {
    const sleeveMat = fig.id === 'hopscotch' && sx === 1 ? accentMat : fig.id === 'hopscotch' ? secPlush : primaryPlush;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.42, 12), sleeveMat);
    arm.position.set(sx * 0.42, 0.72, 0.05);
    arm.rotation.z = sx * 0.38;
    arm.rotation.x = -0.2;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skinMat);
    hand.position.set(sx * 0.5, 0.54, 0.12);
    root.add(arm, hand);
  }

  // Matte vinyl round head with painted Nyota face
  const faceMat = new THREE.MeshStandardMaterial({
    map: makeNyotaFaceTexture(fig.palette.skin, fig.palette.eye ?? '#3A2A24', isSleepy),
    roughness: 0.48,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), faceMat);
  head.scale.set(1.04, 0.96, 0.98);
  head.position.y = 1.44;
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  root.add(head);

  // Soft rounded bob hair & framing side bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.535, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.set(0, 1.47, -0.05);
  hairCap.rotation.x = -0.22;
  root.add(hairCap);
  for (const sx of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), hairMat);
    bang.scale.set(0.66, 1.28, 0.78);
    bang.position.set(sx * 0.44, 1.38, 0.12);
    bang.rotation.z = sx * 0.12;
    root.add(bang);
  }

  // Plush vinyl hood ring for hooded editions
  if (isDragonSecret || fig.id === 'goodnight_kitty' || fig.id === 'sunny_nap') {
    const hoodMat = isDragonSecret ? primaryPlush : fig.id === 'goodnight_kitty' ? primaryPlush : accentMat;
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(0.49, 0.145, 16, 30),
      hoodMat,
    );
    hood.position.set(0, 1.44, 0.08);
    hood.castShadow = true;
    const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.58, 22, 18), hoodMat);
    hoodBack.scale.set(1.02, 1, 0.85);
    hoodBack.position.set(0, 1.46, -0.14);
    root.add(hood, hoodBack);
  }

  // Per-figure signature outfits & accessories
  if (fig.id === 'hopscotch') {
    for (const by of [0.8, 0.62]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), accentMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, 0.36);
      root.add(btn);
    }
    // Cute chalk-square hopscotch tile accents on base
    for (let i = 0; i < 3; i++) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.02, 0.22),
        new THREE.MeshStandardMaterial({ color: i === 1 ? '#F0C65B' : '#D45B54', roughness: 0.7 }),
      );
      tile.position.set((i - 1) * 0.25, 0.08, 0.44);
      root.add(tile);
    }
  } else if (fig.id === 'hi_lumi') {
    // White cat-face crossbody bag & strap
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.026, 8, 26), accentMat);
    strap.position.set(0, 0.72, 0);
    strap.rotation.y = Math.PI / 4;
    strap.rotation.x = 0.68;
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), accentMat);
    bag.scale.set(1.15, 0.9, 0.55);
    bag.position.set(0.28, 0.56, 0.3);
    const lumi = buildMiniCatLumi('#FBF7F0', '#EBA9AE');
    lumi.position.set(-0.46, 0.075, 0.26);
    lumi.rotation.y = 0.45;
    root.add(strap, bag, lumi);
  } else if (fig.id === 'happy_harvest') {
    // Warm cream cardigan collar & woven apple basket
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 22), secPlush);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.98, 0.04);
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.14, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: '#B4834F', roughness: 0.85 }),
    );
    basket.position.set(0.42, 0.18, 0.32);
    const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), accentMat);
    apple1.position.set(0.37, 0.31, 0.3);
    const apple2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#C85645', roughness: 0.42 }),
    );
    apple2.position.set(0.47, 0.3, 0.35);
    root.add(collar, basket, apple1, apple2);
  } else if (fig.id === 'star_catcher') {
    // Red & yellow party cone hat with golden pom-pom + glowing star wand
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 18), secPlush);
    hat.position.set(0.08, 2.08, 0);
    hat.rotation.z = -0.16;
    const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 24), accentMat);
    hatTrim.position.set(0.03, 1.82, 0);
    hatTrim.rotation.x = Math.PI / 2;
    hatTrim.rotation.y = 0.16;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), accentMat);
    pom.position.set(0.13, 2.38, 0);
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.88, 8), secPlush);
    wand.position.set(0.56, 0.88, 0.24);
    wand.rotation.z = -0.22;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({ color: '#FFE58C', emissive: '#E6B242', emissiveIntensity: 0.75, roughness: 0.2 }),
    );
    star.position.set(0.65, 1.32, 0.24);
    const starLight = new THREE.PointLight('#FFE28A', 1.4, 3.2);
    starLight.position.copy(star.position);
    root.add(hat, hatTrim, pom, wand, star, starLight);
  } else if (fig.id === 'goodnight_kitty') {
    // Plush cat ears on pajama hood, golden collar bell, polka dots, sleeping kitty
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 10), primaryPlush);
      ear.position.set(sx * 0.34, 1.92, -0.02);
      ear.rotation.z = -sx * 0.28;
      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 8), secPlush);
      earIn.position.set(sx * 0.34, 1.9, 0.04);
      earIn.rotation.z = -sx * 0.28;
      root.add(ear, earIn);
    }
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#F0C76B', metalness: 0.65, roughness: 0.28 }),
    );
    bell.position.set(0, 0.96, 0.34);
    for (const [dx, dy] of [[-0.18, 0.72], [0.16, 0.62], [-0.08, 0.48], [0.2, 0.8]]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), secPlush);
      dot.position.set(dx, dy, 0.34);
      root.add(dot);
    }
    const kitty = buildMiniCatLumi('#EFECE6', '#E4B4C2');
    kitty.position.set(-0.42, 0.075, 0.28);
    kitty.rotation.y = 0.6;
    kitty.scale.setScalar(0.86);
    root.add(bell, kitty);
  } else if (fig.id === 'three_pm') {
    // Cozy knit scarf & miniature afternoon teacup + saucer
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.095, 12, 24), secPlush);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.99, 0.03);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.03, 18), secPlush);
    saucer.position.set(0.36, 0.56, 0.38);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.12, 16), accentMat);
    cup.position.set(0.36, 0.63, 0.38);
    root.add(scarf, saucer, cup);
  } else if (fig.id === 'lets_draw') {
    // Tilted blue artist beret + miniature sketchpad & brush
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 14), secPlush);
    beret.scale.set(1.06, 0.38, 1.06);
    beret.position.set(-0.08, 1.88, -0.02);
    beret.rotation.z = 0.24;
    const beretTip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), secPlush);
    beretTip.position.set(-0.18, 2.02, -0.02);
    beretTip.rotation.z = 0.24;
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.4, 0.045),
      new THREE.MeshStandardMaterial({ color: '#FAF5EC', roughness: 0.8 }),
    );
    pad.position.set(-0.42, 0.6, 0.32);
    pad.rotation.y = 0.32;
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), accentMat);
    brush.position.set(0.46, 0.66, 0.32);
    brush.rotation.z = -0.35;
    root.add(beret, beretTip, pad, brush);
  } else if (fig.id === 'sunny_nap') {
    // Fluffy cream cloud pillow held softly in front
    for (const [pxOff, pyOff, pr] of [[-0.14, 0.62, 0.14], [0, 0.66, 0.17], [0.14, 0.62, 0.14]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 14, 12), secPlush);
      puff.position.set(pxOff, pyOff, 0.38);
      root.add(puff);
    }
  } else if (isDragonSecret) {
    // Secret Spring Outing — fuzzy gray dragon onesie, yellow horns, wings, belly & tail!
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), secPlush);
    belly.scale.set(0.95, 1.15, 0.45);
    belly.position.set(0, 0.64, 0.31);
    root.add(belly);
    // Curved yellow dragon horns
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 10), accentMat);
      horn.position.set(sx * 0.28, 2.02, 0.02);
      horn.rotation.z = -sx * 0.38;
      horn.rotation.x = -0.18;
      root.add(horn);
      // Tiny plush dragon wings
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.07), accentMat);
      wing.position.set(sx * 0.44, 0.78, -0.32);
      wing.rotation.z = sx * 0.35;
      wing.rotation.y = -sx * 0.45;
      root.add(wing);
    }
    // Dragon hood crest & spiked plush tail
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), accentMat);
      spike.position.set(0, 1.98 - i * 0.06, -0.18 - i * 0.18);
      spike.rotation.x = -0.45 - i * 0.2;
      root.add(spike);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 12), primaryPlush);
    tail.position.set(0, 0.36, -0.46);
    tail.rotation.x = -1.15;
    // Delicate spring sparkle halo
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 10, 32), accentMat);
    halo.position.set(0, 2.26, -0.02);
    halo.rotation.x = Math.PI / 2 - 0.18;
    root.add(tail, halo);
  }

  return root;
}
