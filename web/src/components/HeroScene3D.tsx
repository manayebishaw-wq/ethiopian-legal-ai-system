"use client";

import { useEffect, useRef, useState } from "react";
import type * as Three from "three";
import { LegalDocs3D } from "./LegalDocs3D";

/**
 * WebGL centrepiece for the home hero: a golden set of scales of justice
 * turning slowly in the dark, ringed by drifting law books, parchment leaves
 * and a swirl of gold dust, with light that breathes and a gentle parallax
 * that follows the pointer.
 *
 * three.js is loaded lazily so it never lands in the first-load bundle, and
 * every resource is disposed on unmount. If WebGL is unavailable (or the user
 * asks for reduced motion) the CSS parchment scene takes over instead.
 */

type Status = "loading" | "webgl" | "fallback";

const GOLD = 0xd8ad62;
const DEEP = 0x071410;

/* ── Procedural textures ─────────────────────────────────────────────────── */

function parchmentTexture(THREE: typeof Three): Three.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 420;
  const ctx = canvas.getContext("2d")!;

  const paper = ctx.createLinearGradient(0, 0, 320, 420);
  paper.addColorStop(0, "#fffdf6");
  paper.addColorStop(0.55, "#f5eddc");
  paper.addColorStop(1, "#e6dabf");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 320, 420);

  // header rule + title block
  ctx.fillStyle = "rgba(176,137,63,.85)";
  ctx.fillRect(38, 44, 74, 5);
  ctx.fillStyle = "rgba(20,40,29,.5)";
  ctx.fillRect(38, 62, 190, 9);
  ctx.fillStyle = "rgba(20,40,29,.22)";
  ctx.fillRect(38, 80, 130, 7);

  // body lines
  let y = 118;
  for (let line = 0; line < 14; line += 1) {
    const width = 240 - ((line * 37) % 90);
    ctx.fillStyle = "rgba(20,40,29,.16)";
    ctx.fillRect(38, y, width, 5);
    y += 18;
    if (line === 5 || line === 10) y += 14; // paragraph breaks
  }

  // crest
  ctx.strokeStyle = "rgba(176,137,63,.7)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(250, 350, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(176,137,63,.75)";
  ctx.fillRect(238, 344, 24, 3);
  ctx.fillRect(248, 334, 4, 24);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function glowTexture(THREE: typeof Three): Three.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,239,199,1)");
  gradient.addColorStop(0.25, "rgba(216,173,98,.55)");
  gradient.addColorStop(0.6, "rgba(176,137,63,.16)");
  gradient.addColorStop(1, "rgba(176,137,63,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function HeroScene3D({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // Diagnostic escape hatch: `?forcefallback` shows the no-WebGL scene, so the
    // fallback can be reviewed on hardware that always has WebGL.
    if (window.location.search.includes("forcefallback")) {
      setStatus("fallback");
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let frame = 0;
    let renderer: Three.WebGLRenderer | null = null;
    let cleanup: (() => void) | null = null;

    (async () => {
      let THREE: typeof Three;
      try {
        THREE = await import("three");
      } catch {
        if (!disposed) setStatus("fallback");
        return;
      }

      // The effect may already have been torn down while three.js was loading
      // (React 18 runs it twice in development); never attach a second canvas.
      if (disposed) return;

      /* Canvas + renderer ------------------------------------------------- */
      const canvas = document.createElement("canvas");
      canvas.className = "block h-full w-full";
      let context: WebGL2RenderingContext | WebGLRenderingContext | null = null;
      try {
        context =
          (canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "high-performance" }) as WebGL2RenderingContext | null)
          ?? (canvas.getContext("webgl", { antialias: true, alpha: true }) as WebGLRenderingContext | null);
      } catch {
        context = null;
      }
      if (!context) {
        if (!disposed) setStatus("fallback");
        return;
      }

      try {
        renderer = new THREE.WebGLRenderer({ canvas, context: context as WebGLRenderingContext, alpha: true, antialias: true });
      } catch {
        if (!disposed) setStatus("fallback");
        return;
      }
      if (!renderer) {
        setStatus("fallback");
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      renderer.setClearAlpha(0);
      if (disposed) {
        renderer.dispose();
        return;
      }
      host.appendChild(canvas);
      if (!disposed) setStatus("webgl");

      /* Scene ------------------------------------------------------------- */
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(DEEP, 0.038);

      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
      camera.position.set(0, 0.35, 9.4);

      // Metal needs an environment to reflect; RoomEnvironment is a cheap studio.
      const pmrem = new THREE.PMREMGenerator(renderer);
      let envTexture: Three.Texture | null = null;
      try {
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        // Keep the blur radius under the sampler limit so PMREM does not warn.
        envTexture = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
        scene.environment = envTexture;
      } catch {
        /* keep flat lighting if the helper is unavailable */
      }

      if (disposed) {
        envTexture?.dispose();
        pmrem.dispose();
        renderer.dispose();
        canvas.remove();
        return;
      }

      /* Lights ------------------------------------------------------------ */
      scene.add(new THREE.HemisphereLight(0xa9d4bd, 0x05100b, 0.7));

      const keyLight = new THREE.DirectionalLight(0xffe9c0, 3.6);
      keyLight.position.set(4.5, 6.5, 6);
      scene.add(keyLight);

      const rimKey = new THREE.DirectionalLight(0x9fd6b4, 1.4);
      rimKey.position.set(-6, 3.5, -5);
      scene.add(rimKey);

      const goldLight = new THREE.PointLight(0xd8ad62, 55, 26, 1.8);
      goldLight.position.set(-4.2, 2.2, 3.6);
      scene.add(goldLight);

      const rimLight = new THREE.PointLight(0x2f8f68, 40, 22, 1.9);
      rimLight.position.set(4.6, -1.6, -2.4);
      scene.add(rimLight);

      const magicLight = new THREE.PointLight(0xffd9a0, 20, 14, 2);
      magicLight.position.set(0, 3.4, 2.4);
      scene.add(magicLight);

      /* Shared materials -------------------------------------------------- */
      const goldMaterial = new THREE.MeshStandardMaterial({
        color: GOLD,
        metalness: 1,
        roughness: 0.24,
        envMapIntensity: 0.85,
      });
      const bronzeMaterial = new THREE.MeshStandardMaterial({
        color: 0xb08a45,
        metalness: 0.92,
        roughness: 0.42,
        envMapIntensity: 0.7,
      });
      const stoneMaterial = new THREE.MeshStandardMaterial({
        color: 0x18291f,
        metalness: 0.25,
        roughness: 0.7,
      });

      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(item: T): T => {
        disposables.push(item);
        return item;
      };

      /* The centrepiece floats in its own world group so the whole tableau can
         be nudged right on wide screens, clear of the hero copy. */
      const world = new THREE.Group();
      scene.add(world);

      /* Scales of justice -------------------------------------------------- */
      const scales = new THREE.Group();
      scales.position.set(0, -0.15, 0);
      world.add(scales);

      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(1.02, 1.22, 0.16, 56)), bronzeMaterial);
      base.position.y = -2.05;
      scales.add(base);

      const baseTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.82, 1.0, 0.14, 56)), goldMaterial);
      baseTop.position.y = -1.9;
      scales.add(baseTop);

      const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.1, 3.5, 32)), goldMaterial);
      stem.position.y = -0.25;
      scales.add(stem);

      const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.15, 0.045, 16, 40)), goldMaterial);
      collar.position.y = 1.45;
      collar.rotation.x = Math.PI / 2;
      scales.add(collar);

      const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 3.5, 20)), goldMaterial);
      beam.position.y = 1.55;
      beam.rotation.z = Math.PI / 2;
      scales.add(beam);

      // Beam caps
      [-1.75, 1.75].forEach((x) => {
        const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 24, 16)), goldMaterial);
        cap.position.set(x, 1.55, 0);
        scales.add(cap);
      });

      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 32, 24)), goldMaterial);
      finial.position.y = 1.78;
      scales.add(finial);

      const finialRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.02, 12, 48)), bronzeMaterial);
      finialRing.position.y = 1.86;
      finialRing.rotation.x = Math.PI / 2.4;
      scales.add(finialRing);

      // Two pans, each swaying on its own phase
      const pans: { group: Three.Group; phase: number }[] = [];
      [-1, 1].forEach((side, index) => {
        const pan = new THREE.Group();
        pan.position.set(side * 1.75, 1.5, 0);

        for (let link = 0; link < 2; link += 1) {
          const wire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8)), bronzeMaterial);
          wire.position.y = -0.26 - link * 0.5;
          pan.add(wire);
        }

        const dish = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.5, 0.29, 0.15, 40, 1, true)),
          goldMaterial,
        );
        dish.position.y = -1.08;
        pan.add(dish);

        const dishFloor = new THREE.Mesh(track(new THREE.CircleGeometry(0.29, 40)), bronzeMaterial);
        dishFloor.position.y = -1.15;
        dishFloor.rotation.x = -Math.PI / 2;
        pan.add(dishFloor);

        const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.5, 0.02, 12, 56)), goldMaterial);
        rim.position.y = -1.01;
        rim.rotation.x = Math.PI / 2;
        pan.add(rim);

        pan.userData.phase = index * Math.PI;
        pan.userData.side = side;
        scales.add(pan);
        pans.push({ group: pan, phase: index * Math.PI });
      });

      /* Stacked statute books beside the base -------------------------------- */
      const bookStack = new THREE.Group();
      const bookGeometries = [
        track(new THREE.BoxGeometry(0.94, 0.14, 0.66)),
        track(new THREE.BoxGeometry(0.84, 0.12, 0.58)),
        track(new THREE.BoxGeometry(0.88, 0.16, 0.62)),
      ];
      bookGeometries.forEach((geometry, index) => {
        const slab = new THREE.Mesh(geometry, bronzeMaterial);
        slab.position.y = -1.55 + index * 0.15;
        slab.rotation.y = (index - 1) * 0.16;
        bookStack.add(slab);

        const spine = new THREE.Mesh(track(new THREE.BoxGeometry(0.026, 0.1, 0.5)), goldMaterial);
        spine.position.set(-0.47, -1.55 + index * 0.15, 0);
        spine.rotation.y = (index - 1) * 0.16;
        bookStack.add(spine);
      });
      bookStack.position.set(0.75, 0, 2.05);
      bookStack.rotation.y = -0.35;
      world.add(bookStack);

      /* Parchment leaves --------------------------------------------------- */
      const pageTexture = track(parchmentTexture(THREE));
      const pageGeometry = track(new THREE.PlaneGeometry(1.15, 1.55, 1, 1));
      const pageMaterials = [
        new THREE.MeshStandardMaterial({
          map: pageTexture,
          color: 0xffdcae,
          roughness: 0.8,
          metalness: 0,
          emissive: 0xffb055,
          emissiveMap: pageTexture,
          emissiveIntensity: 1.6,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          map: pageTexture,
          color: 0xf7d6a6,
          roughness: 0.82,
          metalness: 0,
          emissive: 0xffa347,
          emissiveMap: pageTexture,
          emissiveIntensity: 1.2,
          side: THREE.DoubleSide,
        }),
      ];
      pageMaterials.forEach((material) => track(material));

      const PAGES: { x: number; y: number; z: number; tilt: number; yaw: number; roll: number }[] = [
        { x: 1.6, y: 3.1, z: -1.2, tilt: -0.16, yaw: 0.32, roll: 0.08 },
        { x: 3.4, y: 1.5, z: -0.7, tilt: -0.08, yaw: 0.52, roll: -0.12 },
        { x: -2.7, y: 3.3, z: -2.3, tilt: 0.18, yaw: 0.28, roll: -0.06 },
        { x: 0.5, y: 4.0, z: -2.9, tilt: 0.1, yaw: 0.4, roll: 0.14 },
        { x: 2.8, y: 3.6, z: -2.5, tilt: -0.12, yaw: 0.22, roll: 0.1 },
      ];
      const ORBIT_SPARKS = 44;
      const pages = PAGES.map((place, index) => {
        const sheet = new THREE.Mesh(pageGeometry, pageMaterials[index % 2]);
        sheet.scale.setScalar(0.74 + (index % 3) * 0.08);
        sheet.position.set(place.x, place.y, place.z);
        sheet.rotation.set(place.tilt, place.yaw, place.roll);
        sheet.userData.phase = index * 1.1;
        sheet.userData.baseY = place.y;
        world.add(sheet);
        return sheet;
      });

      /* Gavel --------------------------------------------------------------- */
      const gavel = new THREE.Group();
      const gavelHead = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.2, 0.52, 28)), bronzeMaterial);
      gavelHead.rotation.z = Math.PI / 2;
      gavel.add(gavelHead);
      const gavelHeadRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.016, 10, 32)), goldMaterial);
      gavelHeadRing.position.x = 0.26;
      gavelHeadRing.rotation.y = Math.PI / 2;
      gavel.add(gavelHeadRing);
      const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.05, 1.05, 16)), goldMaterial);
      handle.position.y = 0.6;
      gavel.add(handle);
      gavel.position.set(1.55, 0.55, 1.35);
      gavel.rotation.set(0.2, 0.55, -0.42);
      gavel.scale.setScalar(0.62);
      world.add(gavel);

      /* Light shaft falling on the scales ------------------------------------ */
      const shaftMaterial = track(
        new THREE.MeshBasicMaterial({
          color: 0xffe4b0,
          transparent: true,
          opacity: 0.085,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const shaft = new THREE.Mesh(track(new THREE.ConeGeometry(2.6, 7.5, 40, 1, true)), shaftMaterial);
      shaft.position.set(0, 3.4, -0.6);
      shaft.rotation.z = Math.PI;
      world.add(shaft);

      /* Glow sprites -------------------------------------------------------- */
      const glowMap = track(glowTexture(THREE));
      const halos: Three.Sprite[] = [];
      const haloSettings = [
        { scale: 6.2, opacity: 0.34, z: -2.6, y: 0.3 },
        { scale: 3.0, opacity: 0.42, z: -1.4, y: 1.9 },
        { scale: 9, opacity: 0.16, z: -5.5, y: -0.6 },
      ];
      haloSettings.forEach((halo, index) => {
        const material = new THREE.SpriteMaterial({
          map: glowMap,
          color: index === 1 ? 0xffe6b4 : GOLD,
          transparent: true,
          opacity: halo.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        track(material);
        const sprite = new THREE.Sprite(material);
        sprite.position.set(0, halo.y, halo.z);
        sprite.scale.setScalar(halo.scale);
        world.add(sprite);
        halos.push(sprite);
      });

      /* Orbiting sparks around the beam -------------------------------------- */
      const sparkGeometry = track(new THREE.BufferGeometry());
      const sparkPositions = new Float32Array(ORBIT_SPARKS * 3);
      for (let i = 0; i < ORBIT_SPARKS; i += 1) {
        const angle = (i / ORBIT_SPARKS) * Math.PI * 2;
        const radius = 2.35 + Math.sin(i * 2.3) * 0.18;
        sparkPositions[i * 3] = Math.cos(angle) * radius;
        sparkPositions[i * 3 + 1] = 1.45 + Math.sin(angle * 2) * 0.55;
        sparkPositions[i * 3 + 2] = Math.sin(angle) * radius * 0.42;
      }
      sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
      const sparkMaterial = track(
        new THREE.PointsMaterial({
          size: 0.14,
          map: glowMap,
          color: 0xffe3ad,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
        }),
      );
      const orbit = new THREE.Points(sparkGeometry, sparkMaterial);
      orbit.rotation.x = 0.18;
      world.add(orbit);

      /* Gold dust ----------------------------------------------------------- */
      const dustCount = 720;
      const dustGeometry = track(new THREE.BufferGeometry());
      const dustPositions = new Float32Array(dustCount * 3);
      const dustSeeds = new Float32Array(dustCount);
      for (let i = 0; i < dustCount; i += 1) {
        const radius = 2.4 + Math.random() * 6;
        const angle = Math.random() * Math.PI * 2;
        dustPositions[i * 3] = Math.cos(angle) * radius;
        dustPositions[i * 3 + 1] = -3.2 + Math.random() * 7.4;
        dustPositions[i * 3 + 2] = Math.sin(angle) * radius * 0.85 - 1;
        dustSeeds[i] = Math.random() * Math.PI * 2;
      }
      dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
      const dustMaterial = track(
        new THREE.PointsMaterial({
          size: 0.085,
          map: glowMap,
          color: 0xf0d9a4,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
        }),
      );
      const dust = new THREE.Points(dustGeometry, dustMaterial);
      scene.add(dust);

      /* Ground glow ---------------------------------------------------------- */
      const groundMaterial = track(
        new THREE.MeshBasicMaterial({
          map: glowMap,
          color: 0x9c7a3c,
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const ground = new THREE.Mesh(track(new THREE.CircleGeometry(6.5, 48)), groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -2.4;
      scene.add(ground);

      /* Interaction ---------------------------------------------------------- */
      const pointer = { x: 0, y: 0 };
      const smoothPointer = { x: 0, y: 0 };
      let scrollProgress = 0;

      const onPointerMove = (event: PointerEvent) => {
        pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
        pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
      };
      const onScroll = () => {
        const rect = host.getBoundingClientRect();
        scrollProgress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });        window.addEventListener("scroll", onScroll, { passive: true });

      /* Sizing ---------------------------------------------------------------
         Narrow (portrait) heroes pull the camera back so the full scales stay
         in frame; wide heroes slide the tableau to the right, clear of copy. */
      let baseDistance = 9.4;
      const resize = () => {
        const width = host.clientWidth || 1;
        const height = host.clientHeight || 1;
        renderer!.setSize(width, height, false);
        const aspect = width / height;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        const halfFov = Math.tan((camera.fov * Math.PI) / 360);
        const portrait = aspect < 1;
        // Portrait screens drop the scales into the lower third, clear of the
        // headline, and shed the small props that would clutter narrow frames.
        baseDistance = portrait
          ? Math.min(14, Math.max(11, 2.4 / (halfFov * Math.max(aspect, 0.2))))
          : Math.max(10, 3.2 / (halfFov * aspect));
        world.position.x = aspect > 1.5 ? 3.4 : aspect > 1.1 ? 1.7 : 0;
        world.position.y = portrait ? -1.7 : 0;
        pages.forEach((sheet) => { sheet.visible = !portrait; });
        gavel.visible = !portrait;
        bookStack.visible = !portrait;
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      /* Pause while hidden or off-screen ------------------------------------- */
      let visible = true;
      const onVisibility = () => {
        visible = !document.hidden;
      };
      document.addEventListener("visibilitychange", onVisibility);

      let inView = true;
      const viewObserver = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.05 },
      );
      viewObserver.observe(host);

      /* Animate -------------------------------------------------------------- */
      const clock = new THREE.Clock();
      let elapsed = 0;

      const render = () => {
        smoothPointer.x += (pointer.x - smoothPointer.x) * 0.045;
        smoothPointer.y += (pointer.y - smoothPointer.y) * 0.045;

        scales.rotation.y += 0.0032;
        scales.rotation.z = Math.sin(elapsed * 0.35) * 0.018;

        pans.forEach(({ group, phase }) => {
          group.rotation.z = Math.sin(elapsed * 0.9 + phase) * 0.06;
        });



        pages.forEach((sheet) => {
          sheet.position.y = sheet.userData.baseY + Math.sin(elapsed * 0.7 + sheet.userData.phase) * 0.22;
          sheet.rotation.z += Math.sin(elapsed * 0.5 + sheet.userData.phase) * 0.0008;
        });

        gavel.rotation.z = -0.5 + Math.sin(elapsed * 0.5) * 0.08;
        gavel.position.y = 0.55 + Math.sin(elapsed * 0.8) * 0.1;

        orbit.rotation.y = elapsed * 0.24;
        orbit.rotation.z = Math.sin(elapsed * 0.35) * 0.12;
        (sparkMaterial as Three.PointsMaterial).opacity = 0.75 + Math.sin(elapsed * 1.1) * 0.2;

        dust.rotation.y = elapsed * 0.018;
        dust.position.y = Math.sin(elapsed * 0.2) * 0.2;

        magicLight.position.x = Math.sin(elapsed * 0.6) * 1.6;
        magicLight.position.y = 2.6 + Math.cos(elapsed * 0.5) * 1.1;
        magicLight.intensity = 16 + Math.sin(elapsed * 1.4) * 6;

        halos.forEach((halo, index) => {
          const pulse = 1 + Math.sin(elapsed * (0.45 + index * 0.15) + index) * 0.06;
          halo.scale.setScalar(haloSettings[index].scale * pulse);
        });

        camera.position.x += (smoothPointer.x * 0.9 - camera.position.x) * 0.04;
        camera.position.y += (0.35 - smoothPointer.y * 0.6 - scrollProgress * 1.6 - camera.position.y) * 0.05;
        camera.position.z = baseDistance + scrollProgress * 1.6;
        camera.lookAt(0, 0.1 - scrollProgress * 0.6, 0);
      };

      const loop = () => {
        frame = requestAnimationFrame(loop);
        if (!visible || !inView) return;
        elapsed += Math.min(clock.getDelta(), 0.05);
        render();
        renderer!.render(scene, camera);
      };

      if (disposed) {
        renderer.dispose();
        canvas.remove();
        return;
      }

      if (reduced) {
        render();
        renderer.render(scene, camera);
      } else {
        render();
        renderer.render(scene, camera);
        loop();
      }

      /* Teardown -------------------------------------------------------------- */
      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", onVisibility);
        observer.disconnect();
        viewObserver.disconnect();
        scene.traverse((object) => {
          const mesh = object as Three.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
        });
        bookGeometries.forEach((geometry) => geometry.dispose());
        pageGeometry.dispose();
        pageMaterials.forEach((material) => material.dispose());
        [goldMaterial, bronzeMaterial, stoneMaterial, dustMaterial, groundMaterial, sparkMaterial].forEach((material) => material.dispose());
        sparkGeometry.dispose();
        halos.forEach((halo) => (halo.material as Three.Material).dispose());
        dustGeometry.dispose();
        pageTexture.dispose();
        glowMap.dispose();
        envTexture?.dispose();
        pmrem.dispose();
        renderer?.dispose();
        canvas.remove();
      };
    })().catch(() => {
      if (!disposed) setStatus("fallback");
    });

    return () => {
      disposed = true;
      cleanup?.();
      // Safety net for a teardown that ran before the scene finished building.
      if (!cleanup) {
        const stray = host.querySelector("canvas");
        stray?.remove();
      }
    };
  }, []);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {/* Deep cinematic ground the WebGL layer composites over */}
      <div className="hero-aurora absolute inset-0" />
      <div className="hero-grid absolute inset-0 opacity-[.55]" />
      <div
        ref={hostRef}
        data-webgl={status}
        className="absolute inset-0 transition-opacity duration-1000"
        style={{ opacity: status === "webgl" ? 1 : 0 }}
      />
      {/* Scrim keeps the copy readable over the scene */}
      <div className="hero-scrim absolute inset-0" />
      {status === "fallback" && (
        <div className="absolute inset-0 opacity-45">
          <LegalDocs3D variant="hero" />
        </div>
      )}
      <div className="hero-vignette absolute inset-0" />
    </div>
  );
}
