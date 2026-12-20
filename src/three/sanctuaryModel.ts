import * as THREE from 'three';
import { SanctuaryMaterialsBundle } from './materials.ts';
import { SANCTUARY_HOTSPOTS, SanctuaryHotspotId } from './sanctuaryHotspots.ts';

export { SANCTUARY_HOTSPOTS };
export type { SanctuaryHotspotId };

export interface BuiltSanctuaryScene {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  crossGlowLight: THREE.PointLight;
  chandelierLight: THREE.PointLight;
  fanRotors: THREE.Group[];
  dispose: () => void;
}

function tagHotspot(obj: THREE.Object3D, hotspotId: SanctuaryHotspotId) {
  obj.userData.hotspotId = hotspotId;
  obj.traverse((child) => {
    child.userData.hotspotId = hotspotId;
  });
}

export function buildSanctuaryModel(mats: SanctuaryMaterialsBundle): BuiltSanctuaryScene {
  const root = new THREE.Group();
  root.name = 'kvk_kuppam_sanctuary_root';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const interactables: THREE.Object3D[] = [];
  const fanRotors: THREE.Group[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometriesToDispose.push(geo);
    return geo;
  };

  // ============================================================================
  // 1. ARCHITECTURAL ROOM ENVELOPE, MARBLE FLOORING & RAISED PLATFORM
  // ============================================================================
  const floorGeo = trackGeo(new THREE.PlaneGeometry(11.0, 14.8));
  const floor = new THREE.Mesh(floorGeo, mats.marbleFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.75);
  floor.receiveShadow = true;
  root.add(floor);

  // Two symmetric inlaid patterned runner strips on the nave marble floor
  const runnerGeo = trackGeo(new THREE.PlaneGeometry(0.42, 8.2));
  for (const rx of [-1.42, 1.42]) {
    const runner = new THREE.Mesh(runnerGeo, mats.runnerStripMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(rx, 0.008, 1.9);
    runner.receiveShadow = true;
    root.add(runner);
  }

  // Raised sanctuary marble chancel platform & step
  const daisGeo = trackGeo(new THREE.BoxGeometry(7.0, 0.38, 3.1));
  const dais = new THREE.Mesh(daisGeo, mats.marbleFloorMat);
  dais.position.set(0, 0.19, -4.08);
  dais.castShadow = true;
  dais.receiveShadow = true;
  root.add(dais);

  const stepGeo = trackGeo(new THREE.BoxGeometry(7.0, 0.19, 0.36));
  const step = new THREE.Mesh(stepGeo, mats.marbleFloorMat);
  step.position.set(0, 0.095, -2.35);
  step.castShadow = true;
  step.receiveShadow = true;
  root.add(step);

  // Clean pure white walls & flat white ceiling
  const frontWallGeo = trackGeo(new THREE.BoxGeometry(11.0, 4.7, 0.2));
  const frontWall = new THREE.Mesh(frontWallGeo, mats.whiteWallMat);
  frontWall.position.set(0, 2.35, -5.7);
  frontWall.receiveShadow = true;
  root.add(frontWall);

  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.2, 4.7, 14.8));
  const leftWall = new THREE.Mesh(sideWallGeo, mats.whiteWallMat);
  leftWall.position.set(-5.5, 2.35, 1.75);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, mats.whiteWallMat);
  rightWall.position.set(5.5, 2.35, 1.75);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  const ceilingGeo = trackGeo(new THREE.PlaneGeometry(11.0, 14.8));
  const ceiling = new THREE.Mesh(ceilingGeo, mats.whiteCeilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.65, 1.75);
  root.add(ceiling);

  // Subtle floor baseboard trim along visible walls
  const baseboardFrontGeo = trackGeo(new THREE.BoxGeometry(10.8, 0.09, 0.04));
  const baseboardFront = new THREE.Mesh(baseboardFrontGeo, mats.whiteWallMat);
  baseboardFront.position.set(0, 0.045, -5.58);
  root.add(baseboardFront);

  const baseboardSideGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.09, 14.6));
  for (const sx of [-5.38, 5.38]) {
    const bb = new THREE.Mesh(baseboardSideGeo, mats.whiteWallMat);
    bb.position.set(sx, 0.045, 1.7);
    root.add(bb);
  }

  // Left-side grilled daylight window
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-5.39, 2.95, -2.35);

  const winFrameGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.95, 2.5));
  const winFrame = new THREE.Mesh(winFrameGeo, mats.whiteWallMat);
  windowGroup.add(winFrame);

  const winPaneGeo = trackGeo(new THREE.PlaneGeometry(2.34, 1.8));
  const winPane = new THREE.Mesh(winPaneGeo, mats.windowSkyMat);
  winPane.rotation.y = Math.PI / 2;
  winPane.position.x = 0.035;
  windowGroup.add(winPane);

  // Metal security safety grills
  const hGrillGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 2.34, 8));
  for (let row = -3; row <= 3; row++) {
    const bar = new THREE.Mesh(hGrillGeo, mats.stainlessSteelMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0.048, row * 0.24, 0);
    windowGroup.add(bar);
  }
  const vGrillGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.8, 8));
  for (let col = -2; col <= 2; col++) {
    const bar = new THREE.Mesh(vGrillGeo, mats.matteBlackMat);
    bar.position.set(0.052, 0, col * 0.56);
    windowGroup.add(bar);
  }
  root.add(windowGroup);

  // Front wall gold circular decorative sconce lights (left & right)
  const sconceGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24));
  for (const sx of [-3.65, 3.48]) {
    const sconce = new THREE.Mesh(sconceGeo, mats.sconceGoldMat);
    sconce.rotation.x = Math.PI / 2;
    sconce.position.set(sx, 3.58, -5.58);
    root.add(sconce);
  }

  // Right front-wall mounted black flat-screen TV + switch conduit
  const tvGroup = new THREE.Group();
  tvGroup.position.set(3.22, 2.42, -5.55);
  const tvBezel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.82, 0.06)),
    mats.matteBlackMat
  );
  tvBezel.castShadow = true;
  tvGroup.add(tvBezel);
  const conduit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.025, 0.72, 0.02)),
    mats.whiteWallMat
  );
  conduit.position.set(0.26, 0.76, -0.02);
  tvGroup.add(conduit);
  root.add(tvGroup);

  // Far-right side wall fluorescent tube, Scripture poster, and hanging calendars
  const rightInstallGroup = new THREE.Group();
  rightInstallGroup.position.set(5.38, 0, -2.95);

  const tubeFixture = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.25, 12)),
    mats.tubeLightMat
  );
  tubeFixture.rotation.x = Math.PI / 2;
  tubeFixture.position.set(-0.02, 3.45, 0);
  rightInstallGroup.add(tubeFixture);

  const poster = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.82, 0.5)),
    mats.posterMat
  );
  poster.rotation.y = -Math.PI / 2;
  poster.position.set(-0.005, 2.98, 0);
  rightInstallGroup.add(poster);

  const calGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.62));
  const calBack = new THREE.Mesh(calGeo, mats.calendarMat);
  calBack.rotation.y = -Math.PI / 2;
  calBack.position.set(-0.005, 2.08, 0.05);
  rightInstallGroup.add(calBack);

  const calLift = new THREE.Mesh(calGeo, mats.calendarMat);
  calLift.rotation.y = -Math.PI / 2;
  calLift.rotation.z = 0.24;
  calLift.position.set(-0.09, 2.1, -0.22);
  rightInstallGroup.add(calLift);
  root.add(rightInstallGroup);

  // ============================================================================
  // 2. CENTRAL ILLUMINATED RED CROSS & POINTED GOLDEN-RED ARCH (Hotspot: crossArch)
  // ============================================================================
  const crossArchGroup = new THREE.Group();
  crossArchGroup.name = 'cross_and_golden_arch';

  // Glowing Red LED Cross
  const vFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 1.88, 0.05)),
    mats.crossFrameMat
  );
  vFrame.position.set(0, 2.38, -5.56);
  crossArchGroup.add(vFrame);

  const hFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.16, 0.18, 0.05)),
    mats.crossFrameMat
  );
  hFrame.position.set(0, 2.74, -5.56);
  crossArchGroup.add(hFrame);

  const vLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 1.8, 0.04)),
    mats.redLedCrossMat
  );
  vLed.position.set(0, 2.38, -5.525);
  crossArchGroup.add(vLed);

  const hLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.08, 0.12, 0.04)),
    mats.redLedCrossMat
  );
  hLed.position.set(0, 2.74, -5.525);
  crossArchGroup.add(hLed);

  // Soft red halo point light radiating on white altar wall
  const crossGlowLight = new THREE.PointLight(0xff2626, 4.2, 6.8, 1.5);
  crossGlowLight.position.set(0, 2.55, -5.05);
  crossArchGroup.add(crossGlowLight);

  // Decorative Golden & Red Arch Pillars (left & right at x = +/- 1.66)
  const plinthGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.16, 0.32));
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.16, 1.68, 20));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.175, 0.032, 10, 24));
  const capLowerGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.16, 0.22, 16));
  const capUpperGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.16, 0.34));

  for (const sideX of [-1.66, 1.66]) {
    const colGroup = new THREE.Group();
    colGroup.position.set(sideX, 0.38, -5.42);

    const plinth = new THREE.Mesh(plinthGeo, mats.goldArchMat);
    plinth.position.y = 0.08;
    plinth.castShadow = true;
    colGroup.add(plinth);

    const shaft = new THREE.Mesh(shaftGeo, mats.redPillarMat);
    shaft.position.y = 1.0;
    shaft.castShadow = true;
    colGroup.add(shaft);

    for (const ry of [0.22, 1.05, 1.78]) {
      const ring = new THREE.Mesh(ringGeo, mats.goldArchMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      colGroup.add(ring);
    }

    const capLower = new THREE.Mesh(capLowerGeo, mats.goldArchMat);
    capLower.position.y = 1.96;
    capLower.castShadow = true;
    colGroup.add(capLower);

    const capUpper = new THREE.Mesh(capUpperGeo, mats.goldArchMat);
    capUpper.position.y = 2.14;
    capUpper.castShadow = true;
    colGroup.add(capUpper);

    crossArchGroup.add(colGroup);
  }

  // Pointed Arch Curve + Gold Trim Mouldings + Curved Tamil Inscription Plane
  const archLeftCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-1.66, 2.52, -5.42),
    new THREE.Vector3(-1.55, 3.65, -5.42),
    new THREE.Vector3(0, 4.24, -5.42)
  );
  const archRightCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 4.24, -5.42),
    new THREE.Vector3(1.55, 3.65, -5.42),
    new THREE.Vector3(1.66, 2.52, -5.42)
  );
  const archTrimGeoL = trackGeo(new THREE.TubeGeometry(archLeftCurve, 28, 0.075, 12, false));
  const archTrimGeoR = trackGeo(new THREE.TubeGeometry(archRightCurve, 28, 0.075, 12, false));
  const archTrimL = new THREE.Mesh(archTrimGeoL, mats.goldArchMat);
  const archTrimR = new THREE.Mesh(archTrimGeoR, mats.goldArchMat);
  archTrimL.castShadow = true;
  archTrimR.castShadow = true;
  crossArchGroup.add(archTrimL, archTrimR);

  // Curved Tamil arch script ("சேனைகளின் கர்த்தர் பரிசுத்தர் பரிசுத்தர் பரிசுத்தர்")
  const tamilBannerGeo = trackGeo(new THREE.PlaneGeometry(4.15, 2.08));
  const tamilBanner = new THREE.Mesh(tamilBannerGeo, mats.tamilArchTextMat);
  tamilBanner.position.set(0, 3.24, -5.35);
  crossArchGroup.add(tamilBanner);

  tagHotspot(crossArchGroup, 'crossArch');
  root.add(crossArchGroup);
  interactables.push(crossArchGroup);

  // ============================================================================
  // 3. DRAPED ALTAR TABLE & SYMMETRICAL CARVED PASTOR CHAIRS (Hotspot: altarChairs)
  // ============================================================================
  const altarChairsGroup = new THREE.Group();
  altarChairsGroup.name = 'altar_and_pastor_chairs';

  // Central Altar Table (draped in pleated pale-pink & white cloth)
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0.38, -4.68);

  const tableBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.58, 0.94, 0.78)),
    mats.pinkDraperyMat
  );
  tableBody.position.y = 0.47;
  tableBody.castShadow = true;
  tableBody.receiveShadow = true;
  altarGroup.add(tableBody);

  // Subtle folded cloth top skirt
  const tableOverhang = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.64, 0.14, 0.84)),
    mats.pinkDraperyMat
  );
  tableOverhang.position.y = 0.91;
  altarGroup.add(tableOverhang);

  // Centered Red Cross emblem on the front altar cloth
  const frontCrossV = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.065, 0.28, 0.015)),
    mats.crimsonCrossClothMat
  );
  frontCrossV.position.set(0, 0.44, 0.398);
  altarGroup.add(frontCrossV);

  const frontCrossH = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.065, 0.015)),
    mats.crimsonCrossClothMat
  );
  frontCrossH.position.set(0, 0.48, 0.398);
  altarGroup.add(frontCrossH);

  // Brass Communion plate, open scripture stand & two floral vases on altar table
  const brassTray = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.13, 0.04, 20)),
    mats.goldArchMat
  );
  brassTray.position.set(-0.26, 0.99, 0.1);
  altarGroup.add(brassTray);

  const altarBible = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.05, 0.24)),
    mats.matteBlackMat
  );
  altarBible.position.set(0.06, 0.99, 0.06);
  altarGroup.add(altarBible);

  const vaseGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.18, 14));
  const stemGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.16, 8));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(0.045, 8, 8));
  for (const vx of [-0.58, 0.58]) {
    const vase = new THREE.Mesh(vaseGeo, mats.vaseMat);
    vase.position.set(vx, 1.06, -0.14);
    altarGroup.add(vase);

    const leaves = new THREE.Mesh(stemGeo, mats.flowerLeafMat);
    leaves.position.set(vx, 1.2, -0.14);
    altarGroup.add(leaves);

    const bloom1 = new THREE.Mesh(bloomGeo, vx < 0 ? mats.flowerPinkMat : mats.flowerBlueMat);
    bloom1.position.set(vx - 0.04, 1.26, -0.11);
    const bloom2 = new THREE.Mesh(bloomGeo, vx < 0 ? mats.flowerBlueMat : mats.flowerPinkMat);
    bloom2.position.set(vx + 0.04, 1.24, -0.16);
    altarGroup.add(bloom1, bloom2);
  }
  altarChairsGroup.add(altarGroup);

  // Two Symmetrical Carved Wooden Pastor Chairs with Dark Maroon Upholstery
  const legGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.44, 0.065));
  const seatWoodGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.08, 0.66));
  const seatCushionGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.09, 0.58));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.06, 0.62));
  const armPostGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.06));
  const backStileGeo = trackGeo(new THREE.BoxGeometry(0.07, 1.08, 0.07));
  const backCushionGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.78, 0.09));
  const backCrestGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.28, 0.24, 12));
  const finialGeo = trackGeo(new THREE.SphereGeometry(0.042, 10, 10));

  for (const cx of [-1.46, 1.46]) {
    const chair = new THREE.Group();
    chair.position.set(cx, 0.38, -4.62);

    for (const [lx, lz] of [
      [-0.32, -0.26],
      [0.32, -0.26],
      [-0.32, 0.26],
      [0.32, 0.26],
    ]) {
      const leg = new THREE.Mesh(legGeo, mats.carvedWoodMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      chair.add(leg);
    }

    const seatWood = new THREE.Mesh(seatWoodGeo, mats.carvedWoodMat);
    seatWood.position.set(0, 0.44, 0);
    seatWood.castShadow = true;
    chair.add(seatWood);

    const seatCushion = new THREE.Mesh(seatCushionGeo, mats.maroonVelvetMat);
    seatCushion.position.set(0, 0.51, 0.01);
    chair.add(seatCushion);

    for (const ax of [-0.34, 0.34]) {
      const armPost = new THREE.Mesh(armPostGeo, mats.carvedWoodMat);
      armPost.position.set(ax, 0.61, 0.24);
      chair.add(armPost);

      const arm = new THREE.Mesh(armGeo, mats.carvedWoodMat);
      arm.position.set(ax, 0.75, -0.02);
      arm.castShadow = true;
      chair.add(arm);

      const stile = new THREE.Mesh(backStileGeo, mats.carvedWoodMat);
      stile.position.set(ax, 0.98, -0.28);
      stile.castShadow = true;
      chair.add(stile);

      const finial = new THREE.Mesh(finialGeo, mats.carvedWoodMat);
      finial.position.set(ax, 1.56, -0.28);
      chair.add(finial);
    }

    const backCushion = new THREE.Mesh(backCushionGeo, mats.maroonVelvetMat);
    backCushion.position.set(0, 1.0, -0.26);
    chair.add(backCushion);

    const crest = new THREE.Mesh(backCrestGeo, mats.carvedWoodMat);
    crest.scale.set(1.2, 1, 0.25);
    crest.position.set(0, 1.52, -0.28);
    chair.add(crest);

    altarChairsGroup.add(chair);
  }

  tagHotspot(altarChairsGroup, 'altarChairs');
  root.add(altarChairsGroup);
  interactables.push(altarChairsGroup);

  // ============================================================================
  // 4. TRANSPARENT GLASS PULPITS & STAINLESS-STEEL COMMUNION RAIL (Hotspot: pulpitRailing)
  // ============================================================================
  const pulpitRailGroup = new THREE.Group();
  pulpitRailGroup.name = 'glass_pulpits_and_communion_rail';

  // Chancel Transparent Glass Pulpit (right-center of raised dais)
  const chancelPulpit = new THREE.Group();
  chancelPulpit.position.set(0.98, 0.38, -3.42);

  const cpBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.52)),
    mats.glassPulpitMat
  );
  cpBase.position.y = 0.02;
  chancelPulpit.add(cpBase);

  const cpFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 1.04, 0.03)),
    mats.glassPulpitMat
  );
  cpFront.position.set(0, 0.54, 0.22);
  chancelPulpit.add(cpFront);

  const cpDecal = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.46, 0.46)),
    mats.pulpitDecalMat
  );
  cpDecal.position.set(0, 0.64, 0.242);
  chancelPulpit.add(cpDecal);

  for (const sx of [-0.31, 0.31]) {
    const sideGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.025, 1.04, 0.42)),
      mats.glassPulpitMat
    );
    sideGlass.position.set(sx, 0.54, 0.02);
    chancelPulpit.add(sideGlass);
  }

  const cpTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.03, 0.56)),
    mats.glassPulpitMat
  );
  cpTop.position.set(0, 1.08, 0.06);
  cpTop.rotation.x = 0.14;
  chancelPulpit.add(cpTop);

  const micStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8)),
    mats.matteBlackMat
  );
  micStem.position.set(0, 1.18, 0.16);
  micStem.rotation.x = -0.35;
  chancelPulpit.add(micStem);
  pulpitRailGroup.add(chancelPulpit);

  // Foreground Clear Acrylic Pulpit on the right marble floor (matching reference photo foreground)
  const fgPulpit = new THREE.Group();
  fgPulpit.position.set(2.42, 0.0, -1.72);

  const fgFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 1.18, 0.025)),
    mats.glassPulpitMat
  );
  fgFront.position.set(0, 0.59, 0.22);
  fgPulpit.add(fgFront);

  const fgDecal = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.56, 0.56)),
    mats.pulpitDecalMat
  );
  fgDecal.position.set(0, 0.64, 0.238);
  fgPulpit.add(fgDecal);

  for (const sx of [-0.32, 0.32]) {
    const fgSide = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.025, 1.18, 0.42)),
      mats.glassPulpitMat
    );
    fgSide.position.set(sx, 0.59, 0.02);
    fgPulpit.add(fgSide);
  }

  const fgShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.025, 0.38)),
    mats.glassPulpitMat
  );
  fgShelf.position.set(0, 0.48, 0.02);
  fgPulpit.add(fgShelf);

  const fgBible = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.26)),
    mats.matteBlackMat
  );
  fgBible.position.set(0, 0.52, 0.04);
  fgPulpit.add(fgBible);

  const fgTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.03, 0.52)),
    mats.glassPulpitMat
  );
  fgTop.position.set(0, 1.19, 0.04);
  fgTop.rotation.x = 0.12;
  fgPulpit.add(fgTop);
  pulpitRailGroup.add(fgPulpit);

  // Stainless-Steel Communion Railing with cross motifs & pale-pink draped curtain
  const railZ = -2.6;
  const railStartX = -3.28;
  const railEndX = 2.98;
  const railLen = railEndX - railStartX;
  const railMidX = (railStartX + railEndX) / 2;

  const topBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.028, railLen, 16)),
    mats.stainlessSteelMat
  );
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(railMidX, 1.05, railZ);
  topBar.castShadow = true;
  pulpitRailGroup.add(topBar);

  const midBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.016, railLen, 12)),
    mats.stainlessSteelMat
  );
  midBar.rotation.z = Math.PI / 2;
  midBar.position.set(railMidX, 0.82, railZ);
  pulpitRailGroup.add(midBar);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.69, 12));
  const finialSteelGeo = trackGeo(new THREE.SphereGeometry(0.045, 14, 14));
  const postXs = [-3.28, -2.02, -0.76, 0.5, 1.76, 2.98];
  postXs.forEach((px, idx) => {
    const post = new THREE.Mesh(postGeo, mats.stainlessSteelMat);
    post.position.set(px, 0.725, railZ);
    post.castShadow = true;
    pulpitRailGroup.add(post);

    if (idx === 0 || idx === postXs.length - 1) {
      const ball = new THREE.Mesh(finialSteelGeo, mats.stainlessSteelMat);
      ball.position.set(px, 1.09, railZ);
      pulpitRailGroup.add(ball);
    }
  });

  // Small decorative stainless-steel cross emblems centered between posts
  const sCrossVGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.22, 0.018));
  const sCrossHGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.018, 0.018));
  for (let i = 0; i < postXs.length - 1; i++) {
    const cx = (postXs[i] + postXs[i + 1]) / 2;
    const cv = new THREE.Mesh(sCrossVGeo, mats.stainlessSteelMat);
    cv.position.set(cx, 0.82, railZ + 0.02);
    const ch = new THREE.Mesh(sCrossHGeo, mats.stainlessSteelMat);
    ch.position.set(cx, 0.86, railZ + 0.02);
    pulpitRailGroup.add(cv, ch);
  }

  // Pleated pale-pink communion curtain along the railing
  const curtain = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(railLen - 0.06, 0.62)),
    mats.pinkDraperyMat
  );
  curtain.position.set(railMidX, 0.69, railZ - 0.03);
  pulpitRailGroup.add(curtain);

  tagHotspot(pulpitRailGroup, 'pulpitRailing');
  root.add(pulpitRailGroup);
  interactables.push(pulpitRailGroup);

  // ============================================================================
  // 5. CRYSTAL CHANDELIER, CEILING FANS & MUSIC/AV CORNERS (Hotspot: ceilingMusic)
  // ============================================================================
  const ceilingMusicGroup = new THREE.Group();
  ceilingMusicGroup.name = 'chandelier_fans_and_music';

  // Multi-Tiered Turquoise Crystal Chandelier
  const chandGroup = new THREE.Group();
  chandGroup.position.set(-0.28, 4.64, -1.25);

  const canopy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.54, 0.56, 0.08, 28)),
    mats.stainlessSteelMat
  );
  canopy.position.y = -0.04;
  chandGroup.add(canopy);

  const tiers: Array<[number, number, number]> = [
    [0.52, -0.18, 0.22],
    [0.42, -0.38, 0.2],
    [0.31, -0.56, 0.18],
    [0.19, -0.73, 0.16],
  ];
  for (const [r, ty, h] of tiers) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r * 0.88, h, 24, 1, true)),
      mats.crystalTierMat
    );
    ring.position.y = ty;
    chandGroup.add(ring);
  }

  const crystalCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.06, 0.55, 16)),
    mats.crystalInnerGlowMat
  );
  crystalCore.position.y = -0.45;
  chandGroup.add(crystalCore);

  const chandDrop = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.08, 0.22, 12)),
    mats.crystalTierMat
  );
  chandDrop.rotation.x = Math.PI;
  chandDrop.position.y = -0.9;
  chandGroup.add(chandDrop);

  const chandelierLight = new THREE.PointLight(0xffe8c2, 3.0, 14, 1.35);
  chandelierLight.position.set(0, -0.75, 0);
  chandGroup.add(chandelierLight);
  ceilingMusicGroup.add(chandGroup);

  // Four Black/Dark Ceiling Fans matching photo positions
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10));
  const motorGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 18));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.012, 0.13));

  const fanCoords: Array<[number, number, number]> = [
    [-2.55, 4.64, -2.75],
    [2.35, 4.64, -2.75],
    [-2.75, 4.64, 1.65],
    [2.55, 4.64, 1.65],
  ];
  fanCoords.forEach(([fx, fy, fz], idx) => {
    const fanMount = new THREE.Group();
    fanMount.position.set(fx, fy, fz);

    const rod = new THREE.Mesh(rodGeo, mats.matteBlackMat);
    rod.position.y = -0.36;
    fanMount.add(rod);

    const rotor = new THREE.Group();
    rotor.position.y = -0.72;
    rotor.rotation.y = idx * 0.65;

    const motor = new THREE.Mesh(motorGeo, mats.matteBlackMat);
    rotor.add(motor);

    for (let b = 0; b < 3; b++) {
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(bladeGeo, mats.matteBlackMat);
      blade.position.x = 0.38;
      blade.rotation.x = 0.12;
      bladePivot.add(blade);
      rotor.add(bladePivot);
    }
    fanMount.add(rotor);
    fanRotors.push(rotor);
    ceilingMusicGroup.add(fanMount);
  });

  // Left-side Electronic Keyboard on Black X-Stand + Dark Plastic Chair
  const kbdGroup = new THREE.Group();
  kbdGroup.position.set(-3.45, 0, -3.35);
  kbdGroup.rotation.y = 0.25;

  const legXGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.96, 0.04));
  for (const lz of [-0.26, 0.26]) {
    const legA = new THREE.Mesh(legXGeo, mats.matteBlackMat);
    legA.position.set(0, 0.42, lz);
    legA.rotation.z = 0.56;
    legA.castShadow = true;
    const legB = new THREE.Mesh(legXGeo, mats.matteBlackMat);
    legB.position.set(0, 0.42, lz);
    legB.rotation.z = -0.56;
    legB.castShadow = true;
    kbdGroup.add(legA, legB);
  }

  const kbdBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 0.12, 0.38)),
    mats.matteBlackMat
  );
  kbdBody.position.y = 0.88;
  kbdBody.castShadow = true;
  kbdGroup.add(kbdBody);

  const keybed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.96, 0.025, 0.14)),
    mats.keyWhiteMat
  );
  keybed.position.set(0, 0.945, 0.09);
  kbdGroup.add(keybed);
  ceilingMusicGroup.add(kbdGroup);

  // Dark Charcoal Molded Chair (far left)
  const buildPlasticChair = (mat: THREE.MeshStandardMaterial, x: number, z: number, rotY: number) => {
    const pChair = new THREE.Group();
    pChair.position.set(x, 0, z);
    pChair.rotation.y = rotY;
    const cLegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.016, 0.42, 8));
    for (const [lx, lz] of [
      [-0.2, -0.18],
      [0.2, -0.18],
      [-0.2, 0.18],
      [0.2, 0.18],
    ]) {
      const leg = new THREE.Mesh(cLegGeo, mat);
      leg.position.set(lx, 0.21, lz);
      leg.castShadow = true;
      pChair.add(leg);
    }
    const cSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.44)), mat);
    cSeat.position.y = 0.43;
    pChair.add(cSeat);

    const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.42, 0.04)), mat);
    cBack.position.set(0, 0.64, -0.2);
    cBack.rotation.x = -0.12;
    pChair.add(cBack);
    return pChair;
  };
  ceilingMusicGroup.add(buildPlasticChair(mats.darkPlasticChairMat, -4.45, -2.55, 0.55));
  ceilingMusicGroup.add(buildPlasticChair(mats.creamPlasticChairMat, 4.55, -2.45, -0.58));

  // Right-side Dark Mahogany AV/Mixer Desk + Laptop + Red Bottle
  const avDesk = new THREE.Group();
  avDesk.position.set(3.55, 0, -3.15);

  const deskTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.05, 0.72)),
    mats.carvedWoodMat
  );
  deskTop.position.y = 0.74;
  deskTop.castShadow = true;
  avDesk.add(deskTop);

  const deskPanelGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.66));
  for (const dx of [-0.64, 0.64]) {
    const sidePanel = new THREE.Mesh(deskPanelGeo, mats.carvedWoodMat);
    sidePanel.position.set(dx, 0.36, 0);
    sidePanel.castShadow = true;
    avDesk.add(sidePanel);
  }

  const laptopBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.02, 0.25)),
    mats.matteBlackMat
  );
  laptopBase.position.set(0.18, 0.775, 0);
  avDesk.add(laptopBase);

  const laptopScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.018)),
    mats.matteBlackMat
  );
  laptopScreen.position.set(0.18, 0.89, -0.12);
  laptopScreen.rotation.x = -0.22;
  avDesk.add(laptopScreen);

  const bottle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.19, 10)),
    mats.redAccentMat
  );
  bottle.position.set(-0.22, 0.86, 0.06);
  avDesk.add(bottle);

  ceilingMusicGroup.add(avDesk);

  tagHotspot(ceilingMusicGroup, 'ceilingMusic');
  root.add(ceilingMusicGroup);
  interactables.push(ceilingMusicGroup);

  return {
    root,
    interactables,
    crossGlowLight,
    chandelierLight,
    fanRotors,
    dispose: () => {
      for (const geo of geometriesToDispose) {
        geo.dispose();
      }
    },
  };
}
