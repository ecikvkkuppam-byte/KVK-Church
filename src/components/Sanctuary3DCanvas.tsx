import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createSanctuaryMaterials } from '../three/materials.ts';
import { SANCTUARY_RENDER_URL } from '../three/sanctuaryHotspots.ts';
import {
  buildSanctuaryModel,
  SANCTUARY_HOTSPOTS,
  SanctuaryHotspotId,
} from '../three/sanctuaryModel.ts';

export type LightingPreset = 'daylight' | 'vespers';

interface Sanctuary3DCanvasProps {
  activeHotspot: SanctuaryHotspotId;
  lightingPreset: LightingPreset;
  resetTrigger: number;
  onSelectHotspot: (id: SanctuaryHotspotId) => void;
}

const _camPosScratch = new THREE.Vector3();

export function Sanctuary3DCanvas({
  activeHotspot,
  lightingPreset,
  resetTrigger,
  onSelectHotspot,
}: Sanctuary3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectHotspot);
  onSelectRef.current = onSelectHotspot;
  const lightingPresetRef = useRef<LightingPreset>(lightingPreset);
  lightingPresetRef.current = lightingPreset;
  const [contextFailed, setContextFailed] = useState(false);

  const sceneApiRef = useRef<{
    focusHotspot: (id: SanctuaryHotspotId) => void;
    setLighting: (preset: LightingPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) {
      setContextFailed(true);
      return;
    }
    const probeDbg = probeGl.getExtension('WEBGL_debug_renderer_info');
    const probeGpu = probeDbg
      ? String(probeGl.getParameter(probeDbg.UNMASKED_RENDERER_WEBGL))
      : String(probeGl.getParameter(probeGl.RENDERER) || '');
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(probeGpu);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: isSoftwareGl,
      });
    } catch {
      setContextFailed(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setContextFailed(true);
    };
    const handleContextRestored = () => {
      setContextFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const dayWallBg = new THREE.Color(0xeef2f6);
    const vesperWallBg = new THREE.Color(0x1b2436);
    scene.background = dayWallBg.clone();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    // 22mm-equivalent architectural interior wide-angle camera
    const camera = new THREE.PerspectiveCamera(54, width / height, 0.1, 60);
    const initialPreset = SANCTUARY_HOTSPOTS[0];
    camera.position.set(...initialPreset.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.targetPos);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.5;
    controls.maxDistance = 13.0;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.minAzimuthAngle = -Math.PI * 0.42;
    controls.maxAzimuthAngle = Math.PI * 0.42;
    controls.update();

    // Interior Architectural Lighting Rig: Daylight from Left Window + Chandelier + Cross Glow
    const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xa8a29e, 1.05);
    scene.add(hemiLight);

    const windowSun = new THREE.DirectionalLight(0xfff9ef, 1.65);
    windowSun.position.set(-8.5, 5.2, -1.2);
    windowSun.target.position.set(0.5, 1.0, -3.5);
    scene.add(windowSun.target);
    if (!isSoftwareGl) {
      windowSun.castShadow = true;
      windowSun.shadow.mapSize.set(1024, 1024);
      windowSun.shadow.camera.near = 1;
      windowSun.shadow.camera.far = 26;
      windowSun.shadow.camera.left = -8;
      windowSun.shadow.camera.right = 8;
      windowSun.shadow.camera.top = 7;
      windowSun.shadow.camera.bottom = -5;
      windowSun.shadow.bias = -0.0005;
      windowSun.shadow.normalBias = 0.02;
    }
    scene.add(windowSun);

    const materials = createSanctuaryMaterials(
      renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl
    );
    const sanctuary = buildSanctuaryModel(materials);
    scene.add(sanctuary.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let transitionActive = false;
    const goalCamPos = new THREE.Vector3(...initialPreset.cameraPos);
    const goalTargetPos = new THREE.Vector3(...initialPreset.targetPos);

    let rafId = 0;
    let timeoutId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const glCtx = renderer.getContext() as WebGL2RenderingContext;
      const sync = glCtx.fenceSync?.(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
      glCtx.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) return;
        polls++;
        const status = sync ? glCtx.getSyncParameter(sync, glCtx.SYNC_STATUS) : glCtx.SIGNALED;
        if (status === glCtx.UNSIGNALED && polls < 8) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) glCtx.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 40);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    let lastTime = performance.now();

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (transitionActive) {
          const alpha = 1 - Math.exp(-7 * dt);
          camera.position.lerp(goalCamPos, alpha);
          controls.target.lerp(goalTargetPos, alpha);
          if (
            camera.position.distanceTo(goalCamPos) < 0.03 &&
            controls.target.distanceTo(goalTargetPos) < 0.03
          ) {
            camera.position.copy(goalCamPos);
            controls.target.copy(goalTargetPos);
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const setLighting = (preset: LightingPreset) => {
      if (preset === 'vespers') {
        scene.background = vesperWallBg.clone();
        hemiLight.color.setHex(0x9fb8e8);
        hemiLight.groundColor.setHex(0x4a3b34);
        hemiLight.intensity = 0.52;
        windowSun.color.setHex(0x88a8e6);
        windowSun.intensity = 0.48;
        sanctuary.chandelierLight.intensity = 5.4;
        sanctuary.crossGlowLight.intensity = 5.6;
        materials.redLedCrossMat.emissiveIntensity = 1.65;
        materials.windowSkyMat.emissiveIntensity = 0.25;
        materials.crystalInnerGlowMat.emissiveIntensity = 2.4;
        materials.sconceGoldMat.emissiveIntensity = 1.8;
        renderer.toneMappingExposure = 1.14;
      } else {
        scene.background = dayWallBg.clone();
        hemiLight.color.setHex(0xf6f9ff);
        hemiLight.groundColor.setHex(0xa8a29e);
        hemiLight.intensity = 1.05;
        windowSun.color.setHex(0xfff9ef);
        windowSun.intensity = 1.65;
        sanctuary.chandelierLight.intensity = 3.0;
        sanctuary.crossGlowLight.intensity = 4.0;
        materials.redLedCrossMat.emissiveIntensity = 1.25;
        materials.windowSkyMat.emissiveIntensity = 1.15;
        materials.crystalInnerGlowMat.emissiveIntensity = 1.55;
        materials.sconceGoldMat.emissiveIntensity = 0.85;
        renderer.toneMappingExposure = 1.08;
      }
      requestRender();
    };

    const focusHotspot = (id: SanctuaryHotspotId) => {
      const preset = SANCTUARY_HOTSPOTS.find((h) => h.id === id) || SANCTUARY_HOTSPOTS[0];
      goalCamPos.set(...preset.cameraPos);
      goalTargetPos.set(...preset.targetPos);
      if (isSoftwareGl || prefersReducedMotion) {
        camera.position.copy(goalCamPos);
        controls.target.copy(goalTargetPos);
        controls.update();
        transitionActive = false;
        requestRender();
        return;
      }
      transitionActive = true;
      requestRender();
    };

    sceneApiRef.current = { focusHotspot, setLighting };

    // Raycasting for clicking 3D sanctuary architectural features
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      transitionActive = false;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(sanctuary.interactables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.hotspotId) {
          obj = obj.parent;
        }
        const hotspotId = obj?.userData?.hotspotId as SanctuaryHotspotId | undefined;
        if (hotspotId) {
          onSelectRef.current(hotspotId);
          focusHotspot(hotspotId);
        }
      }
    };

    const handleControlsChange = () => {
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    controls.addEventListener('change', handleControlsChange);

    let lastObservedW = width;
    let lastObservedH = height;
    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      if (w === lastObservedW && h === lastObservedH) return;
      lastObservedW = w;
      lastObservedH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isSoftwareGl) {
        controls.update();
        renderer.render(scene, camera);
      } else {
        requestRender();
      }
    });
    resizeObserver.observe(container);

    // Continuous smooth ambient loop only on hardware GPUs without reduced motion
    let hwLoopId = 0;
    const hwStart = performance.now();
    let hwLast = hwStart;
    const hwTick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - hwLast) / 1000, 0.05);
      hwLast = now;

      if (transitionActive) {
        const alpha = 1 - Math.exp(-7 * dt);
        camera.position.lerp(goalCamPos, alpha);
        controls.target.lerp(goalTargetPos, alpha);
        if (
          camera.position.distanceTo(goalCamPos) < 0.03 &&
          controls.target.distanceTo(goalTargetPos) < 0.03
        ) {
          camera.position.copy(goalCamPos);
          controls.target.copy(goalTargetPos);
          transitionActive = false;
        }
      }

      for (const rotor of sanctuary.fanRotors) {
        rotor.rotation.y += dt * 1.6;
      }

      const elapsed = (now - hwStart) / 1000;
      const baseGlow = lightingPresetRef.current === 'vespers' ? 6.2 : 4.2;
      _camPosScratch.copy(camera.position);
      sanctuary.crossGlowLight.intensity = baseGlow + Math.sin(elapsed * 2.2) * 0.16;

      controls.update();
      renderer.render(scene, camera);
      hwLoopId = requestAnimationFrame(hwTick);
    };

    // Initial render
    renderer.render(scene, camera);
    if (!isSoftwareGl && !prefersReducedMotion) {
      hwLoopId = requestAnimationFrame(hwTick);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (hwLoopId) cancelAnimationFrame(hwLoopId);
      if (timeoutId) clearTimeout(timeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', handleControlsChange);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      sanctuary.dispose();
      materials.dispose();
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.focusHotspot(activeHotspot);
  }, [activeHotspot, resetTrigger]);

  useEffect(() => {
    sceneApiRef.current?.setLighting(lightingPreset);
  }, [lightingPreset]);

  if (contextFailed) {
    return (
      <div className="relative w-full h-full bg-[#17365D]">
        <img
          src={SANCTUARY_RENDER_URL}
          alt="ECI St. Matthew's Church 3D Sanctuary Reconstruction"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="sanctuary-3d-canvas"
      className="w-full h-full touch-none select-none"
      aria-label="Interactive 3D Sanctuary Model of E.C.I St. Matthew's Church"
    />
  );
}
