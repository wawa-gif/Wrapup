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
