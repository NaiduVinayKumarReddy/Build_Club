"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import type { HeroPointerRef } from "./HeroMediaCanvas";

interface HeroOverlayCanvasProps {
  active: boolean;
  dprMax: number;
  allowPostprocessing: boolean;
  allowChromaticAberration: boolean;
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
  burstSignal: number;
  onSparkBurst?: () => void;
}

/**
 * Generates a soft round radial-gradient glow sprite texture for sparks & DoF dust motes.
 */
function createRadialSpriteTexture(softness = 1.0): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    if (softness > 1.2) {
      // Soft DoF bokeh dust mote
      grad.addColorStop(0, "rgba(255, 244, 228, 0.7)");
      grad.addColorStop(0.45, "rgba(255, 196, 150, 0.32)");
      grad.addColorStop(0.85, "rgba(232, 103, 42, 0.08)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      // Hot spark core with soft additive falloff
      grad.addColorStop(0, "rgba(255, 255, 255, 1)");
      grad.addColorStop(0.28, "rgba(255, 215, 170, 0.92)");
      grad.addColorStop(0.62, "rgba(255, 120, 42, 0.45)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface SparkState {
  active: boolean;
  age: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  flickerPhase: number;
}

function OverlayEffects({
  particleScale,
  pointerRef,
  allowPostprocessing,
  allowChromaticAberration,
  burstSignal,
  onSparkBurst,
}: {
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
  allowPostprocessing: boolean;
  allowChromaticAberration: boolean;
  burstSignal: number;
  onSparkBurst?: () => void;
}) {
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.InstancedMesh>(null);
  const hazeRef = useRef<THREE.Mesh>(null);
  const hazeMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const bloomIntensityRef = useRef<number>(0.6);
  const onSparkBurstRef = useRef(onSparkBurst);
  useEffect(() => {
    onSparkBurstRef.current = onSparkBurst;
  }, [onSparkBurst]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const colHotWhite = useMemo(() => new THREE.Color("#FFF6E5"), []);
  const colForge = useMemo(() => new THREE.Color("#FF7A28"), []);
  const colDeepRed = useMemo(() => new THREE.Color("#7A1606"), []);
  const caOffset = useMemo(() => new THREE.Vector2(0.00045, 0.00025), []);

  const sparkCount = Math.max(18, Math.round(68 * particleScale));
  const dustCount = Math.max(10, Math.round(28 * particleScale));

  const textures = useMemo(() => {
    return {
      sparkTex: createRadialSpriteTexture(1.0),
      dustTex: createRadialSpriteTexture(1.6),
    };
  }, []);

  const materials = useMemo(() => {
    const sparkMat = new THREE.MeshBasicMaterial({
      map: textures.sparkTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const dustMat = new THREE.MeshBasicMaterial({
      map: textures.dustTex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { sparkMat, dustMat };
  }, [textures]);

  useEffect(() => {
    const hazeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uFlash: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uFlash;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 p = vUv * vec2(2.8, 1.8) + vec2(uTime * 0.035, -uTime * 0.02);
          float n = fbm(p);
          float mask = smoothstep(0.18, 0.88, vUv.x) * smoothstep(0.05, 0.72, 1.0 - abs(vUv.y - 0.52));
          vec3 col = mix(vec3(0.08, 0.16, 0.18), vec3(0.92, 0.41, 0.16), n * 0.65 + uFlash * 0.35);
          float alpha = n * mask * (0.095 + uFlash * 0.14);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    hazeMatRef.current = hazeMat;
    if (hazeRef.current) {
      hazeRef.current.material = hazeMat;
    }

    return () => {
      hazeMatRef.current = null;
      hazeMat.dispose();
      textures.sparkTex.dispose();
      textures.dustTex.dispose();
      materials.sparkMat.dispose();
      materials.dustMat.dispose();
    };
  }, [textures, materials]);

  // Burst physics state — spawned strictly from gripper/PCB contact point (x ~ 0.92, y ~ -0.62)
  const sparkPoolRef = useRef<SparkState[]>(
    Array.from({ length: 68 }, (_, i) => ({
      active: false,
      age: 0,
      life: 0.7 + (i % 5) * 0.18,
      x: 0.92,
      y: -0.62,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0.04 + (i % 4) * 0.015,
      flickerPhase: i * 1.7,
    }))
  );

  const nextBurstAtRef = useRef<number>(0.9);
  const lastSignalRef = useRef<number>(burstSignal);

  const spawnBurst = (countToSpawn: number) => {
    const pool = sparkPoolRef.current;
    let spawned = 0;
    for (let i = 0; i < sparkCount && spawned < countToSpawn; i++) {
      const s = pool[i];
      if (s.active && s.age < s.life * 0.7) continue;
      const angle = (Math.random() * 1.45 - 0.15) * Math.PI; // upward & outward cone
      const speed = 1.4 + Math.random() * 2.9;
      s.active = true;
      s.age = 0;
      s.life = 0.55 + Math.random() * 0.75;
      // Contact point aligned to gripper/PCB in right-center third
      s.x = 0.88 + (Math.random() - 0.5) * 0.18;
      s.y = -0.64 + (Math.random() - 0.5) * 0.08;
      s.z = (Math.random() - 0.5) * 0.35;
      s.vx = Math.cos(angle) * speed * 0.85;
      s.vy = Math.abs(Math.sin(angle)) * speed * 1.05 + 0.35;
      s.vz = (Math.random() - 0.5) * 0.9;
      s.size = 0.032 + Math.random() * 0.034;
      spawned += 1;
    }
    if (spawned > 0) {
      bloomIntensityRef.current = 1.05;
      if (hazeMatRef.current) {
        hazeMatRef.current.uniforms.uFlash.value = 1.0;
      }
      onSparkBurstRef.current?.();
    }
  };

  const dustSeeds = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: ((i * 29) % 100) / 100 * 7.2 - 3.6,
        y: ((i * 41) % 100) / 100 * 4.2 - 2.1,
        z: ((i * 19) % 100) / 100 * 2.8 - 1.4,
        speed: 0.1 + (i % 5) * 0.03,
        phase: i * 0.93,
        scale: 0.075 + (i % 4) * 0.045, // larger soft bokeh dust motes
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);

    // Trigger burst when external intro signal increments or periodic timer fires
    if (burstSignal !== lastSignalRef.current) {
      lastSignalRef.current = burstSignal;
      spawnBurst(Math.min(sparkCount, 30));
      nextBurstAtRef.current = t + 2.4 + Math.random() * 1.4;
    } else if (t >= nextBurstAtRef.current) {
      spawnBurst(Math.min(sparkCount, 22));
      nextBurstAtRef.current = t + 2.5 + Math.random() * 1.7;
    }

    // Mouse-parallax drift <= 2 deg
    const mx = THREE.MathUtils.clamp(pointerRef.current?.x ?? 0, -1, 1);
    const my = THREE.MathUtils.clamp(pointerRef.current?.y ?? 0, -1, 1);
    state.camera.rotation.y = THREE.MathUtils.lerp(
      state.camera.rotation.y,
      -mx * 0.032,
      1 - Math.exp(-4 * dt)
    );
    state.camera.rotation.x = THREE.MathUtils.lerp(
      state.camera.rotation.x,
      my * 0.026,
      1 - Math.exp(-4 * dt)
    );

    // Update volumetric haze uniforms
    if (hazeMatRef.current) {
      hazeMatRef.current.uniforms.uTime.value = t;
      hazeMatRef.current.uniforms.uFlash.value *= Math.exp(-4.8 * dt);
    }
    bloomIntensityRef.current = THREE.MathUtils.lerp(
      bloomIntensityRef.current,
      0.6,
      1 - Math.exp(-6 * dt)
    );

    // Update spark bursts with gravity, air drag, velocity stretch, flicker & color curve
    if (sparksRef.current) {
      const pool = sparkPoolRef.current;
      for (let i = 0; i < sparkCount; i++) {
        const s = pool[i];
        if (!s.active) {
          dummy.position.set(99, 99, -10);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          sparksRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        s.age += dt;
        const lifeNorm = s.age / s.life;
        if (lifeNorm >= 1) {
          s.active = false;
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          sparksRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        // Air drag + gravity
        const drag = Math.exp(-1.9 * dt);
        s.vx *= drag;
        s.vy = s.vy * drag - 3.6 * dt;
        s.vz *= drag;

        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;

        // Motion stretch along velocity vector
        const speed = Math.hypot(s.vx, s.vy);
        const angle = Math.atan2(s.vy, s.vx) - Math.PI / 2;
        const flicker = 0.72 + 0.28 * Math.sin(t * 42 + s.flickerPhase);
        const fade = Math.pow(1 - lifeNorm, 0.75) * flicker;
        const stretch = Math.min(3.4, 1.0 + speed * 0.85);

        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0, angle);
        dummy.scale.set(s.size * fade, s.size * fade * stretch, 1);
        dummy.updateMatrix();
        sparksRef.current.setMatrixAt(i, dummy.matrix);

        // Hot-white -> Forge Orange -> Deep Red color-over-life curve
        if (lifeNorm < 0.22) {
          tempColor.lerpColors(colHotWhite, colForge, lifeNorm / 0.22);
        } else {
          tempColor.lerpColors(colForge, colDeepRed, (lifeNorm - 0.22) / 0.78);
        }
        tempColor.multiplyScalar(1.35 * fade);
        sparksRef.current.setColorAt(i, tempColor);
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
      if (sparksRef.current.instanceColor) {
        sparksRef.current.instanceColor.needsUpdate = true;
      }
    }

    // Soft DoF-blurred dust motes
    if (dustRef.current) {
      for (let i = 0; i < dustCount; i++) {
        const d = dustSeeds[i];
        const x = d.x + Math.sin(t * d.speed + d.phase) * 0.38;
        const y = d.y + Math.cos(t * d.speed * 0.75 + d.phase) * 0.28;
        dummy.position.set(x, y, d.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        dustRef.current.setMatrixAt(i, dummy.matrix);
      }
      dustRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      {/* Drifting Volumetric FBM Haze Layer */}
      <mesh ref={hazeRef} position={[0, 0, -1.2]}>
        <planeGeometry args={[12, 7]} />
      </mesh>

      {/* Instanced Soft Additive Sparks */}
      <instancedMesh ref={sparksRef} args={[undefined, undefined, sparkCount]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.sparkMat} attach="material" />
      </instancedMesh>

      {/* Depth-Blurred Dust Motes */}
      <instancedMesh ref={dustRef} args={[undefined, undefined, dustCount]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.dustMat} attach="material" />
      </instancedMesh>

      {allowPostprocessing && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.85}
            luminanceSmoothing={0.22}
            intensity={0.62}
          />
          {allowChromaticAberration ? (
            <ChromaticAberration
              blendFunction={BlendFunction.NORMAL}
              offset={caOffset}
              radialModulation
              modulationOffset={0.35}
            />
          ) : (
            <></>
          )}
          <Noise opacity={0.018} blendFunction={BlendFunction.SOFT_LIGHT} />
          <Vignette eskil={false} offset={0.25} darkness={0.46} />
        </EffectComposer>
      )}
    </>
  );
}

export function HeroOverlayCanvas({
  active,
  dprMax,
  allowPostprocessing,
  allowChromaticAberration,
  particleScale,
  pointerRef,
  burstSignal,
  onSparkBurst,
}: HeroOverlayCanvasProps) {
  return (
    <Canvas
      dpr={[1, dprMax]}
      frameloop={active ? "always" : "demand"}
      camera={{ position: [0, 0, 5.5], fov: 42, near: 0.1, far: 30 }}
      gl={{
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
    >
      <Suspense fallback={null}>
        <OverlayEffects
          particleScale={particleScale}
          pointerRef={pointerRef}
          allowPostprocessing={allowPostprocessing}
          allowChromaticAberration={allowChromaticAberration}
          burstSignal={burstSignal}
          onSparkBurst={onSparkBurst}
        />
      </Suspense>
    </Canvas>
  );
}
