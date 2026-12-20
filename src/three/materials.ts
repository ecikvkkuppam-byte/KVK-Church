import * as THREE from 'three';

export interface SanctuaryMaterialsBundle {
  whiteWallMat: THREE.MeshStandardMaterial;
  whiteCeilingMat: THREE.MeshStandardMaterial;
  marbleFloorMat: THREE.MeshPhysicalMaterial;
  runnerStripMat: THREE.MeshStandardMaterial;
  goldArchMat: THREE.MeshStandardMaterial;
  redPillarMat: THREE.MeshStandardMaterial;
  redLedCrossMat: THREE.MeshStandardMaterial;
  crossFrameMat: THREE.MeshStandardMaterial;
  pinkDraperyMat: THREE.MeshStandardMaterial;
  crimsonCrossClothMat: THREE.MeshStandardMaterial;
  carvedWoodMat: THREE.MeshStandardMaterial;
  maroonVelvetMat: THREE.MeshStandardMaterial;
  stainlessSteelMat: THREE.MeshStandardMaterial;
  glassPulpitMat: THREE.MeshPhysicalMaterial;
  pulpitDecalMat: THREE.MeshStandardMaterial;
  tamilArchTextMat: THREE.MeshStandardMaterial;
  crystalTierMat: THREE.MeshPhysicalMaterial;
  crystalInnerGlowMat: THREE.MeshStandardMaterial;
  matteBlackMat: THREE.MeshStandardMaterial;
  darkPlasticChairMat: THREE.MeshStandardMaterial;
  creamPlasticChairMat: THREE.MeshStandardMaterial;
  windowSkyMat: THREE.MeshStandardMaterial;
  tubeLightMat: THREE.MeshStandardMaterial;
  sconceGoldMat: THREE.MeshStandardMaterial;
  posterMat: THREE.MeshStandardMaterial;
  calendarMat: THREE.MeshStandardMaterial;
  vaseMat: THREE.MeshStandardMaterial;
  flowerPinkMat: THREE.MeshStandardMaterial;
  flowerBlueMat: THREE.MeshStandardMaterial;
  flowerLeafMat: THREE.MeshStandardMaterial;
  keyWhiteMat: THREE.MeshStandardMaterial;
  redAccentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createCanvas(
  width = 512,
  height = 512
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return { canvas, ctx };
}

function makeVeinedMarbleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#c8cfd8';
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal layered grey-and-white natural granite/marble veins
  for (let i = 0; i < 64; i++) {
    const startY = (i * 19) % 560 - 40;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255, 255, 255, 0.68)'
        : i % 2 === 0
          ? 'rgba(92, 100, 114, 0.45)'
          : 'rgba(54, 60, 72, 0.32)';
    ctx.lineWidth = 2 + (i % 5);
    ctx.beginPath();
    ctx.moveTo(0, startY);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.02 + i * 0.65) * 14 + Math.cos(x * 0.05 - i) * 6;
      ctx.lineTo(x, startY + x * 0.14 + wave);
    }
    ctx.stroke();
  }

  // Subtle tile grout lines matching church marble tiles
  ctx.strokeStyle = 'rgba(148, 155, 165, 0.48)';
  ctx.lineWidth = 2;
  const tile = 128;
  for (let p = 0; p <= 512; p += tile) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function makeRunnerTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256, 512);
  ctx.fillStyle = '#c5c9d0';
  ctx.fillRect(0, 0, 256, 512);

  // Dark borders matching inlaid marble runner strips
  ctx.fillStyle = '#3c424b';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(234, 0, 22, 512);

  ctx.strokeStyle = '#5f6773';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 64) {
    ctx.strokeRect(32, y + 6, 192, 52);
    ctx.beginPath();
    ctx.moveTo(128, y + 12);
    ctx.lineTo(208, y + 32);
    ctx.lineTo(128, y + 52);
    ctx.lineTo(48, y + 32);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function makeTeakWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.fillStyle = '#4e2715';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const shade = Math.sin(y * 0.09) * 10 + Math.cos(y * 0.27) * 5;
    const r = Math.max(30, Math.min(130, 78 + shade));
    const g = Math.max(15, Math.min(80, 39 + shade * 0.6));
    const b = Math.max(8, Math.min(50, 21 + shade * 0.35));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, y, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function makePinkDraperyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#f5d9e0');
  baseGrad.addColorStop(0.5, '#ecc0cb');
  baseGrad.addColorStop(1, '#dfa4b3');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Vertical fabric pleat folds
  for (let x = 0; x < 512; x += 2) {
    const pleat = Math.sin((x / 512) * Math.PI * 18);
    ctx.fillStyle =
      pleat > 0
        ? `rgba(255, 255, 255, ${(pleat * 0.38).toFixed(3)})`
        : `rgba(128, 68, 84, ${(-pleat * 0.28).toFixed(3)})`;
    ctx.fillRect(x, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function makeTamilArchBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(1024, 512);
  ctx.clearRect(0, 0, 1024, 512);

  // Draw golden cream pointed arch band following exact proportions
  const cx = 512;
  const baseY = 472;
  const rx = 385;
  const ry = 370;

  // Gold outer border + warm ivory inner arc band
  ctx.strokeStyle = '#c49824';
  ctx.lineWidth = 84;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI * 1.03, Math.PI * 1.97);
  ctx.stroke();

  ctx.strokeStyle = '#faf0d4';
  ctx.lineWidth = 62;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI * 1.03, Math.PI * 1.97);
  ctx.stroke();

  // Render exact Tamil arch wording curved smoothly along the arch using Tamil grapheme clusters
  const text = 'சேனைகளின் கர்த்தர் பரிசுத்தர் பரிசுத்தர் பரிசுத்தர்';
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: 'grapheme' }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }
  ).Segmenter;
  const graphemes = SegmenterCtor
    ? Array.from(new SegmenterCtor('ta', { granularity: 'grapheme' }).segment(text), (s) => s.segment)
    : Array.from(text);
  ctx.save();
  ctx.fillStyle = '#8b0f18';
  ctx.font = 'bold 31px "Noto Sans Tamil", "Latha", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startAngle = Math.PI * 1.07;
  const endAngle = Math.PI * 1.93;
  const total = graphemes.length - 1 || 1;
  for (let i = 0; i < graphemes.length; i++) {
    const t = i / total;
    const angle = startAngle + (endAngle - startAngle) * t;
    const px = cx + Math.cos(angle) * rx;
    const py = baseY + Math.sin(angle) * ry;
    const rot = angle + Math.PI / 2;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillText(graphemes[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function makePulpitEmblemTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Circular translucent crest etched on glass/acrylic pulpit
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 200, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 200, 95, 0, Math.PI * 2);
  ctx.stroke();

  // Shield & cross motif inside emblem
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(247, 132, 18, 128);
  ctx.fillRect(208, 170, 96, 18);

  ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EVANGELICAL CHURCH OF INDIA', 256, 360);

  // Black & silver K V K KUPPAM nameplate bar below crest
  ctx.fillStyle = '#181c22';
  ctx.fillRect(108, 392, 296, 46);
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 392, 296, 46);

  ctx.fillStyle = '#f9fafb';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('K V K KUPPAM', 256, 424);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function makePosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(256, 160);
  ctx.fillStyle = '#fdf8ef';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 148);
  ctx.fillStyle = '#f3d1b0';
  ctx.fillRect(16, 18, 56, 124);
  ctx.fillStyle = '#17365d';
  ctx.font = 'bold 16px "Noto Sans Tamil", sans-serif';
  ctx.fillText('வேத வசனம்', 86, 56);
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(86, 76, 138, 6);
  ctx.fillRect(86, 94, 124, 6);
  ctx.fillRect(86, 112, 108, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function makeCalendarTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(192, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 192, 256);
  ctx.fillStyle = '#17365d';
  ctx.fillRect(0, 0, 192, 54);
  ctx.fillStyle = '#c8a45d';
  ctx.fillRect(12, 14, 168, 26);

  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      ctx.strokeRect(12 + col * 24, 72 + row * 32, 22, 28);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function makeCrystalBeadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const { canvas, ctx } = createCanvas(512, 128);
  ctx.fillStyle = '#bfe3ec';
  ctx.fillRect(0, 0, 512, 128);

  // Faceted crystal strands & deep sapphire decorative accents matching the real chandelier
  for (let x = 8; x < 512; x += 24) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();

    ctx.fillStyle = '#2d4785';
    ctx.beginPath();
    ctx.arc(x + 12, 46, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5da4bc';
    ctx.beginPath();
    ctx.arc(x + 12, 88, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

export function createSanctuaryMaterials(
  maxAnisotropy: number,
  isSoftwareGl = false
): SanctuaryMaterialsBundle {
  const marbleTex = makeVeinedMarbleTexture(maxAnisotropy);
  const runnerTex = makeRunnerTileTexture(maxAnisotropy);
  const woodTex = makeTeakWoodTexture(maxAnisotropy);
  const draperyTex = makePinkDraperyTexture(maxAnisotropy);
  const tamilArchTex = makeTamilArchBannerTexture(maxAnisotropy);
  const pulpitEmblemTex = makePulpitEmblemTexture(maxAnisotropy);
  const posterTex = makePosterTexture(maxAnisotropy);
  const calendarTex = makeCalendarTexture(maxAnisotropy);
  const crystalBeadTex = makeCrystalBeadTexture(maxAnisotropy);

  const whiteWallMat = new THREE.MeshStandardMaterial({
    color: 0xf1f3f6,
    roughness: 0.88,
    metalness: 0.02,
  });

  const whiteCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xfbfcfd,
    roughness: 0.9,
    metalness: 0.0,
  });

  const marbleFloorMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: marbleTex,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  });

  const runnerStripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: runnerTex,
    roughness: 0.34,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const goldArchMat = new THREE.MeshStandardMaterial({
    color: 0xd4af4a,
    roughness: 0.24,
    metalness: 0.88,
  });

  const redPillarMat = new THREE.MeshStandardMaterial({
    color: 0x9b1c22,
    roughness: 0.42,
    metalness: 0.08,
  });

  const redLedCrossMat = new THREE.MeshStandardMaterial({
    color: 0xcc141b,
    emissive: new THREE.Color(0xd91616),
    emissiveIntensity: 1.25,
    roughness: 0.28,
    metalness: 0.04,
  });

  const crossFrameMat = new THREE.MeshStandardMaterial({
    color: 0x4b1214,
    roughness: 0.5,
    metalness: 0.25,
  });

  const pinkDraperyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: draperyTex,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const crimsonCrossClothMat = new THREE.MeshStandardMaterial({
    color: 0x9e1b22,
    roughness: 0.82,
    metalness: 0.0,
  });

  const carvedWoodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex,
    roughness: 0.38,
    metalness: 0.06,
  });

  const maroonVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x52121b,
    roughness: 0.88,
    metalness: 0.02,
  });

  const stainlessSteelMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.14,
    metalness: 0.92,
  });

  const glassPulpitMat = new THREE.MeshPhysicalMaterial({
    color: 0xeff7ff,
    roughness: 0.07,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.94,
    ior: 1.52,
    thickness: 0.14,
    clearcoat: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const pulpitDecalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pulpitEmblemTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const tamilArchTextMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tamilArchTex,
    transparent: true,
    alphaTest: 0.06,
    roughness: 0.35,
    metalness: 0.15,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const crystalTierMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: crystalBeadTex,
    emissive: new THREE.Color(0x286780),
    emissiveIntensity: 0.38,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.92,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  const crystalInnerGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    emissive: new THREE.Color(0xffdfa3),
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    roughness: 0.36,
    metalness: 0.28,
  });

  const darkPlasticChairMat = new THREE.MeshStandardMaterial({
    color: 0x2c343d,
    roughness: 0.56,
    metalness: 0.04,
  });

  const creamPlasticChairMat = new THREE.MeshStandardMaterial({
    color: 0xdfd3b8,
    roughness: 0.52,
    metalness: 0.04,
  });

  const windowSkyMat = new THREE.MeshStandardMaterial({
    color: 0xf3f9ff,
    emissive: new THREE.Color(0xe6f2ff),
    emissiveIntensity: 1.15,
    roughness: 0.1,
  });

  const tubeLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xf8fbff),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const sconceGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b24c,
    emissive: new THREE.Color(0xf3c65f),
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.65,
  });

  const posterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: posterTex,
    roughness: 0.65,
  });

  const calendarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: calendarTex,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });

  const vaseMat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 0.25,
    metalness: 0.15,
  });

  const flowerPinkMat = new THREE.MeshStandardMaterial({
    color: 0xe879a8,
    roughness: 0.72,
  });

  const flowerBlueMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.72,
  });

  const flowerLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a4c,
    roughness: 0.78,
  });

  const keyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfafafa,
    roughness: 0.35,
  });

  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
  });

  const allTextures = [
    marbleTex,
    runnerTex,
    woodTex,
    draperyTex,
    tamilArchTex,
    pulpitEmblemTex,
    posterTex,
    calendarTex,
    crystalBeadTex,
  ];

  const allMaterials = [
    whiteWallMat,
    whiteCeilingMat,
    marbleFloorMat,
    runnerStripMat,
    goldArchMat,
    redPillarMat,
    redLedCrossMat,
    crossFrameMat,
    pinkDraperyMat,
    crimsonCrossClothMat,
    carvedWoodMat,
    maroonVelvetMat,
    stainlessSteelMat,
    glassPulpitMat,
    pulpitDecalMat,
    tamilArchTextMat,
    crystalTierMat,
    crystalInnerGlowMat,
    matteBlackMat,
    darkPlasticChairMat,
    creamPlasticChairMat,
    windowSkyMat,
    tubeLightMat,
    sconceGoldMat,
    posterMat,
    calendarMat,
    vaseMat,
    flowerPinkMat,
    flowerBlueMat,
    flowerLeafMat,
    keyWhiteMat,
    redAccentMat,
  ];

  return {
    whiteWallMat,
    whiteCeilingMat,
    marbleFloorMat,
    runnerStripMat,
    goldArchMat,
    redPillarMat,
    redLedCrossMat,
    crossFrameMat,
    pinkDraperyMat,
    crimsonCrossClothMat,
    carvedWoodMat,
    maroonVelvetMat,
    stainlessSteelMat,
    glassPulpitMat,
    pulpitDecalMat,
    tamilArchTextMat,
    crystalTierMat,
    crystalInnerGlowMat,
    matteBlackMat,
    darkPlasticChairMat,
    creamPlasticChairMat,
    windowSkyMat,
    tubeLightMat,
    sconceGoldMat,
    posterMat,
    calendarMat,
    vaseMat,
    flowerPinkMat,
    flowerBlueMat,
    flowerLeafMat,
    keyWhiteMat,
    redAccentMat,
    dispose: () => {
      for (const tex of allTextures) tex.dispose();
      for (const mat of allMaterials) mat.dispose();
    },
  };
}
