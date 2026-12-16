import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createFlowerGroup,
  createGiftBoxGroup,
  createHeartGeometry,
  createSoftGlowTexture,
} from '../three/proceduralModels';
import { KeepsakePage } from '../types/keepsake';

export type OpeningState = 'waiting_tap' | 'box_opening' | 'settled';

interface ThreeBackgroundProps {
  activePage: KeepsakePage;
  burstKey: number;
  openingState: OpeningState;
  onOpeningBoxTap: () => void;
  onInteractiveClick: () => void;
}

interface FloatingActor {
  object: THREE.Object3D;
  baseX: number;
  baseY: number;
  baseZ: number;
  speedY: number;
  bobAmp: number;
  bobFreq: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  phase: number;
  baseScale: number;
  hoverScale: number;
  kind: 'heart' | 'flower';
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

// Pre-allocated math helpers (zero GC in render loop)
const _pointer = new THREE.Vector2(0, 0);
const _raycaster = new THREE.Raycaster();
const _worldOrigin = new THREE.Vector3();

export function ThreeBackground({
  activePage,
  burstKey,
  openingState,
  onOpeningBoxTap,
  onInteractiveClick,
}: ThreeBackgroundProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const activePageRef = useRef<KeepsakePage>(activePage);
  const openingStateRef = useRef<OpeningState>(openingState);
  const onOpeningBoxTapRef = useRef(onOpeningBoxTap);
  const onInteractRef = useRef(onInteractiveClick);
  const spawnBurstRef = useRef<((origin?: THREE.Vector3, count?: number) => void) | null>(null);
  const openBoxLidRef = useRef<(() => void) | null>(null);
  const closeBoxLidRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activePageRef.current = activePage;
  }, [activePage]);

  useEffect(() => {
    const prev = openingStateRef.current;
    openingStateRef.current = openingState;
    if (openingState === 'waiting_tap') {
      closeBoxLidRef.current?.();
    } else if (openingState === 'box_opening' && prev !== 'box_opening') {
      openBoxLidRef.current?.();
    }
  }, [openingState]);

  useEffect(() => {
    onOpeningBoxTapRef.current = onOpeningBoxTap;
  }, [onOpeningBoxTap]);

  useEffect(() => {
    onInteractRef.current = onInteractiveClick;
  }, [onInteractiveClick]);

  useEffect(() => {
    if (burstKey > 0) {
      spawnBurstRef.current?.(undefined, 18);
    }
  }, [burstKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfceadd);
    scene.fog = new THREE.FogExp2(0xfceadd, 0.028);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.6, 11.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Warm Editorial Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfffaf3, 0xf8c6b0, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.0);
    keyLight.position.set(5, 8, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -8;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8484, 0.95);
    rimLight.position.set(-6, 3, -5);
    scene.add(rimLight);

    // 3D Hero Gift Box inspired by the reference image
    const giftBox = createGiftBoxGroup();
    giftBox.root.position.set(3.2, -1.75, -0.8);
    giftBox.root.rotation.y = -0.52;
    giftBox.root.scale.setScalar(0.92);
    scene.add(giftBox.root);

    // Soft radial contact shadow plane under the Gift Box
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0, 'rgba(180, 95, 70, 0.28)');
      grad.addColorStop(1, 'rgba(180, 95, 70, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.01;
    giftBox.root.add(contactShadow);

    // Floating 3D Hearts
    const heartGeo = createHeartGeometry(0.45);
    const heartColors = [0xfb5a68, 0xf43f5e, 0xff758f, 0xff8fa3, 0xe11d48];
    const heartMaterials = heartColors.map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness: 0.34,
          metalness: 0.05,
          clearcoat: 0.5,
          clearcoatRoughness: 0.25,
          sheen: 0.45,
          sheenColor: new THREE.Color(0xffe4e6),
        }),
    );

    const floatingActors: FloatingActor[] = [];
    const interactiveMeshes: THREE.Object3D[] = [giftBox.hitTarget];

    const heartCount = 18;
    for (let i = 0; i < heartCount; i++) {
      const mat = heartMaterials[i % heartMaterials.length];
      const mesh = new THREE.Mesh(heartGeo, mat);
      const baseX = ((i % 6) - 2.5) * 2.4 + Math.sin(i * 1.9) * 0.8;
      const baseY = -4.5 + (i / heartCount) * 9.5;
      const baseZ = -4.2 + (i % 5) * 1.15;
      const baseScale = 0.42 + (i % 4) * 0.22;

      mesh.position.set(baseX, baseY, baseZ);
      mesh.scale.setScalar(baseScale);
      mesh.castShadow = !isSoftwareGl;
      mesh.userData = { interactiveType: 'heart', actorIndex: floatingActors.length };
      scene.add(mesh);
      interactiveMeshes.push(mesh);

      floatingActors.push({
        object: mesh,
        baseX,
        baseY,
        baseZ,
        speedY: 0.24 + (i % 4) * 0.07,
        bobAmp: 0.22 + (i % 3) * 0.08,
        bobFreq: 0.8 + (i % 4) * 0.25,
        rotSpeedY: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.14),
        rotSpeedZ: Math.sin(i) * 0.18,
        phase: i * 0.85,
        baseScale,
        hoverScale: 1,
        kind: 'heart',
      });
    }

    // Floating 3D Flowers
    const flowerPalette = [0xfda4af, 0xfecdd3, 0xffedd5, 0xfdba74, 0xfb7185];
    const flowerCount = 10;
    for (let i = 0; i < flowerCount; i++) {
      const flower = createFlowerGroup(flowerPalette[i % flowerPalette.length]);
      const baseX = (i % 2 === 0 ? -1 : 1) * (2.6 + (i % 3) * 1.9);
      const baseY = -4.2 + (i / flowerCount) * 9.0;
      const baseZ = -3.8 + (i % 4) * 1.1;
      const baseScale = 0.55 + (i % 3) * 0.18;

      flower.position.set(baseX, baseY, baseZ);
      flower.scale.setScalar(baseScale);
      flower.rotation.x = 0.35;

      const proxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.userData = { interactiveType: 'flower', actorIndex: floatingActors.length };
      flower.add(proxy);
      interactiveMeshes.push(proxy);

      scene.add(flower);
      floatingActors.push({
        object: flower,
        baseX,
        baseY,
        baseZ,
        speedY: 0.16 + (i % 3) * 0.05,
        bobAmp: 0.28,
        bobFreq: 0.65 + (i % 3) * 0.2,
        rotSpeedY: (i % 2 === 0 ? 1 : -1) * 0.22,
        rotSpeedZ: 0.14,
        phase: i * 1.35,
        baseScale,
        hoverScale: 1,
        kind: 'flower',
      });
    }

    // Glowing Floating 3D Particles
    const particleCount = 150;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    const warmGold = new THREE.Color(0xf59e0b);
    const softRose = new THREE.Color(0xfb7185);
    const warmCream = new THREE.Color(0xfffbeb);

    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 18;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pPositions[i * 3 + 2] = -6 + Math.random() * 7;
      pSpeeds[i] = 0.15 + Math.random() * 0.35;

      const c = i % 3 === 0 ? warmGold : i % 3 === 1 ? softRose : warmCream;
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

    const glowTexture = createSoftGlowTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.22,
      map: glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // Burst Pool for Interactive Clicks & Gift Box Opening
    const burstGeo = createHeartGeometry(0.24);
    const burstParticles: BurstParticle[] = [];

    const spawnBurst = (origin?: THREE.Vector3, count = 16) => {
      const startPos = origin ?? _worldOrigin.set(giftBox.root.position.x, giftBox.root.position.y + 1.15, giftBox.root.position.z);
      for (let i = 0; i < count; i++) {
        if (burstParticles.length > 72) {
          const oldest = burstParticles.shift();
          if (oldest) scene.remove(oldest.mesh);
        }
        const mat = heartMaterials[i % heartMaterials.length];
        const mesh = new THREE.Mesh(burstGeo, mat);
        mesh.position.copy(startPos);
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const radialSpeed = 1.4 + Math.random() * 2.2;
        mesh.scale.setScalar(0.5 + Math.random() * 0.65);
        scene.add(mesh);

        burstParticles.push({
          mesh,
          vx: Math.cos(angle) * radialSpeed,
          vy: 2.2 + Math.random() * 2.6,
          vz: Math.sin(angle) * radialSpeed * 0.65,
          life: 0,
          maxLife: 1.8 + Math.random() * 0.8,
          rotSpeed: (Math.random() - 0.5) * 4.2,
        });
      }
    };
    spawnBurstRef.current = spawnBurst;

    // Cinematic Opening State (starts closed while waiting for her tap)
    let lidOpenAmount = openingStateRef.current === 'waiting_tap' ? 0 : 1;
    let boxPulse = 0;
    let isBoxHovered = false;

    openBoxLidRef.current = () => {
      lidOpenAmount = 1;
      boxPulse = 1.35;
      spawnBurst(
        _worldOrigin.set(giftBox.root.position.x, giftBox.root.position.y + 1.15, giftBox.root.position.z),
        28,
      );
    };

    closeBoxLidRef.current = () => {
      lidOpenAmount = 0;
      boxPulse = 0;
    };

    // Pointer Parallax & Raycasting
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let hoveredActorIndex: number | null = null;
    let lastHoverCheck = 0;
    let scrollYNorm = 0;

    const handlePointerMove = (event: PointerEvent) => {
      targetMouseX = (event.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(event.clientY / window.innerHeight) * 2 + 1;

      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      _pointer.set(targetMouseX, targetMouseY);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        isBoxHovered = hitObj.userData.interactiveType === 'giftbox';
        hoveredActorIndex =
          hitObj.userData.actorIndex !== undefined
            ? (hitObj.userData.actorIndex as number)
            : null;
        document.body.style.cursor = 'pointer';
      } else {
        isBoxHovered = false;
        hoveredActorIndex = null;
        document.body.style.cursor = '';
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, label, [role="dialog"], video')) {
        return;
      }
      _pointer.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
      );
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.object.userData.interactiveType === 'giftbox') {
          if (openingStateRef.current === 'waiting_tap') {
            onOpeningBoxTapRef.current();
            return;
          }
          boxPulse = 1.2;
          lidOpenAmount = lidOpenAmount > 0.5 ? 0.15 : 1.0;
          spawnBurst(undefined, 22);
        } else {
          spawnBurst(hit.point, 12);
        }
        onInteractRef.current();
      }
    };

    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollYNorm = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Smooth pointer parallax
      currentMouseX = THREE.MathUtils.damp(currentMouseX, targetMouseX, 4.5, delta);
      currentMouseY = THREE.MathUtils.damp(currentMouseY, targetMouseY, 4.5, delta);

      const isCover = activePageRef.current === 'cover';
      const isMobile = window.innerWidth < 640;
      const isNarrow = window.innerWidth < 1024;
      const targetCamX = currentMouseX * (isMobile ? 0.25 : 0.55);
      const targetCamY = 0.6 + currentMouseY * (isMobile ? 0.2 : 0.35) - (isCover ? 0 : scrollYNorm * 1.6);
      const targetCamZ = isCover ? (isMobile ? 13.4 : 11.5) : (isMobile ? 14.5 : 13.0);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 3.5, delta);
      camera.lookAt(0, isCover ? 0.15 : -scrollYNorm * 1.1, 0);

      // Gift box resting pose depends on openingState, activePage & screen width
      const isCenteredOpening = openingStateRef.current !== 'settled';
      const boxTargetX = isCenteredOpening
        ? 0
        : isCover
          ? isMobile
            ? 1.15
            : isNarrow
              ? 1.85
              : 3.45
          : isMobile
            ? 1.6
            : 4.5;
      const boxTargetY = isCenteredOpening
        ? isMobile
          ? -0.55
          : -0.85
        : isCover
          ? isMobile
            ? -2.95
            : isNarrow
              ? -2.75
              : -2.05
          : -3.2 - scrollYNorm * 1.2;
      const hoverBoost = isCenteredOpening && isBoxHovered ? 0.08 : 0;
      const boxTargetScale =
        (isCenteredOpening
          ? isMobile
            ? 0.98
            : 1.15
          : isCover
            ? isMobile
              ? 0.56
              : isNarrow
                ? 0.68
                : 0.9
            : isMobile
              ? 0.52
              : 0.68) + hoverBoost;

      giftBox.root.position.x = THREE.MathUtils.damp(giftBox.root.position.x, boxTargetX, 3.8, delta);
      giftBox.root.position.y = THREE.MathUtils.damp(
        giftBox.root.position.y,
        boxTargetY + Math.sin(elapsed * 1.6) * 0.09,
        3.8,
        delta,
      );
      const curScale = THREE.MathUtils.damp(giftBox.root.scale.x, boxTargetScale + boxPulse * 0.08, 6, delta);
      giftBox.root.scale.setScalar(curScale);
      boxPulse = THREE.MathUtils.damp(boxPulse, 0, 5, delta);

      giftBox.root.rotation.y = THREE.MathUtils.damp(
        giftBox.root.rotation.y,
        (isCenteredOpening ? -0.35 : -0.48) + currentMouseX * 0.25 + Math.sin(elapsed * 0.6) * 0.08,
        3.5,
        delta,
      );

      // Animate Lid Lift & Tilt
      const targetLidY = 1.32 + lidOpenAmount * 0.78 + Math.sin(elapsed * 1.9) * 0.03 * lidOpenAmount;
      const targetLidRotZ = -lidOpenAmount * 0.36;
      const targetLidRotX = lidOpenAmount * 0.18;
      giftBox.lidPivot.position.y = THREE.MathUtils.damp(giftBox.lidPivot.position.y, targetLidY, 4.5, delta);
      giftBox.lidPivot.rotation.z = THREE.MathUtils.damp(giftBox.lidPivot.rotation.z, targetLidRotZ, 4.5, delta);
      giftBox.lidPivot.rotation.x = THREE.MathUtils.damp(giftBox.lidPivot.rotation.x, targetLidRotX, 4.5, delta);
      giftBox.innerGlow.intensity = THREE.MathUtils.damp(
        giftBox.innerGlow.intensity,
        0.4 + lidOpenAmount * 2.0 + Math.sin(elapsed * 3) * 0.25,
        4,
        delta,
      );

      // Animate Floating 3D Hearts & Flowers
      for (let i = 0; i < floatingActors.length; i++) {
        const actor = floatingActors[i];
        actor.baseY += actor.speedY * delta;
        if (actor.baseY > 5.8) {
          actor.baseY = -5.6;
        }

        const hoverTarget = hoveredActorIndex === i ? 1.28 : 1.0;
        actor.hoverScale = THREE.MathUtils.damp(actor.hoverScale, hoverTarget, 8, delta);
        actor.object.scale.setScalar(actor.baseScale * actor.hoverScale);

        actor.object.position.x = actor.baseX + Math.sin(elapsed * actor.bobFreq + actor.phase) * actor.bobAmp;
        actor.object.position.y = actor.baseY + Math.cos(elapsed * 0.7 + actor.phase) * 0.12;
        actor.object.rotation.y += actor.rotSpeedY * delta;
        actor.object.rotation.z = Math.sin(elapsed * 0.9 + actor.phase) * 0.16;
      }

      // Animate Glow Particles
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) + pSpeeds[i] * delta;
        if (y > 6.2) y = -6.2;
        const x = posAttr.getX(i) + Math.sin(elapsed * 0.6 + i) * 0.004;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;

      // Animate Interactive Burst Hearts
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i];
        bp.life += delta;
        if (bp.life >= bp.maxLife) {
          scene.remove(bp.mesh);
          burstParticles.splice(i, 1);
          continue;
        }
        bp.vy -= 1.15 * delta;
        bp.vx *= 0.985;
        bp.vz *= 0.985;
        bp.mesh.position.x += bp.vx * delta;
        bp.mesh.position.y += bp.vy * delta;
        bp.mesh.position.z += bp.vz * delta;
        bp.mesh.rotation.y += bp.rotSpeed * delta;
        const fadeOut = 1 - Math.pow(bp.life / bp.maxLife, 2);
        bp.mesh.scale.setScalar(Math.max(0.01, fadeOut * 0.75));
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      document.body.style.cursor = '';

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      particleGeo.dispose();
      particleMat.dispose();
      glowTexture.dispose();
      shadowTex.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-[#FFF8F1] via-[#FCEAD9] to-[#F9D9C2]"
    >
      {!webglFailed && <div ref={mountRef} className="w-full h-full" />}
    </div>
  );
}
