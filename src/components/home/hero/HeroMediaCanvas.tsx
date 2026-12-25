"use client";

import React, { memo, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";

const HERO_TEXTURE_CACHE = new Map<string, THREE.Texture>();
const HERO_TEXTURE_PROMISES = new Map<string, Promise<THREE.Texture>>();

function loadCachedHeroTexture(url: string, isColor: boolean): Promise<THREE.Texture> {
  const cached = HERO_TEXTURE_CACHE.get(url);
  if (cached) return Promise.resolve(cached);

  const pending = HERO_TEXTURE_PROMISES.get(url);
  if (pending) return pending;

  const promise = new Promise<THREE.Texture>((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (tex) => {
        if (isColor) {
          tex.colorSpace = THREE.SRGBColorSpace;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        HERO_TEXTURE_CACHE.set(url, tex);
        HERO_TEXTURE_PROMISES.delete(url);
        resolve(tex);
      },
      undefined,
      (err) => {
        HERO_TEXTURE_PROMISES.delete(url);
        reject(err);
      }
    );
  });

  HERO_TEXTURE_PROMISES.set(url, promise);
  return promise;
}

function notifyHeroReadyOnce() {
  if (typeof window === "undefined") return;
  (window as unknown as { __bcHeroReady?: boolean }).__bcHeroReady = true;
  window.dispatchEvent(new CustomEvent("buildclub:hero-ready"));
}

export interface HeroPointerRef {
  x: number;
  y: number;
}

interface HeroMediaCanvasProps {
  mode: "depth" | "procedural";
  isLight?: boolean;
  keyframeSrc: string | null;
  depthSrc: string | null;
  active: boolean;
  dprMax: number;
  allowPostprocessing: boolean;
  allowDepthBlur: boolean;
  allowChromaticAberration: boolean;
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
  onPlacementBurst?: () => void;
}

/**
 * Motion Stack B + C:
 * Full-screen R3F depth-parallax + rack-focus + 3-layer articulated arm sway +
 * handheld micro-shake + slow 20s ping-pong dolly + highlight halation & teal/orange grade.
 */
function DepthRackFocusPlane({
  keyframeSrc,
  depthSrc,
  isLight,
  pointerRef,
  allowDepthBlur,
}: {
  keyframeSrc: string;
  depthSrc: string;
  isLight: boolean;
  pointerRef: React.RefObject<HeroPointerRef>;
  allowDepthBlur: boolean;
}) {
  const { viewport } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const loadStartRef = useRef<number | null>(null);
  const readySignaledRef = useRef(false);

  const allowBlurRef = useRef(allowDepthBlur);
  const isLightRef = useRef(isLight);

  useEffect(() => {
    allowBlurRef.current = allowDepthBlur;
  }, [allowDepthBlur]);

  useEffect(() => {
    isLightRef.current = isLight;
    if (materialRef.current) {
      materialRef.current.uniforms.uIsLight.value = isLight ? 1.0 : 0.0;
    }
  }, [isLight]);

  useEffect(() => {
    if (materialRef.current) return;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColorMap: { value: null },
        uDepthMap: { value: null },
        uOffset: { value: new THREE.Vector2(0, 0) },
        uScale: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uDolly: { value: 1.06 },
        uFocusDist: { value: 0.15 },
        uBlurAmount: { value: allowBlurRef.current ? 1.0 : 0.0 },
        uLoaded: { value: 0.0 },
        uIsLight: { value: isLightRef.current ? 1.0 : 0.0 },
        uResolution: { value: new THREE.Vector2(1440, 900) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uColorMap;
        uniform sampler2D uDepthMap;
        uniform vec2 uOffset;
        uniform vec2 uScale;
        uniform float uTime;
        uniform float uDolly;
        uniform float uFocusDist;
        uniform float uBlurAmount;
        uniform float uLoaded;
        uniform float uIsLight;
        uniform vec2 uResolution;
        varying vec2 vUv;

        vec2 rotateAround(vec2 p, vec2 pivot, float angle) {
          float s = sin(angle);
          float c = cos(angle);
          vec2 d = p - pivot;
          return pivot + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
        }

        vec3 gradeAndHalation(vec2 uv, float coc, float midMask) {
          vec3 base = texture2D(uColorMap, uv).rgb;
          if (uBlurAmount > 0.01 && coc > 0.0008) {
            vec2 px = coc / uResolution;
            vec3 acc = base;
            acc += texture2D(uColorMap, clamp(uv + vec2(px.x, 0.0), 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv - vec2(px.x, 0.0), 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv + vec2(0.0, px.y), 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv - vec2(0.0, px.y), 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv + px * 0.72, 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv - px * 0.72, 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv + vec2(px.x, -px.y) * 0.72, 0.002, 0.998)).rgb;
            acc += texture2D(uColorMap, clamp(uv + vec2(-px.x, px.y) * 0.72, 0.002, 0.998)).rgb;
            base = acc / 9.0;
          }

          // Highlight halation on hot sparks/servo rings
          float luma = dot(base, vec3(0.299, 0.587, 0.114));
          if (uIsLight > 0.5) {
            // Daylight studio grade: warm copper highlight shimmer shifting smoothly across arm plates + molten spark pop
            float chroma = max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b));
            if (luma > 0.72 && chroma > 0.11) {
              base += vec3(0.09, 0.04, 0.0);
            }
            float armHighlightBand = smoothstep(0.18, 0.75, midMask) * smoothstep(0.22, 0.85, luma);
            float sweepWave = 0.5 + 0.5 * sin(uTime * 0.85 + uv.x * 4.5 - uv.y * 2.5);
            base += armHighlightBand * sweepWave * vec3(0.048, 0.022, 0.004);
            base = mix(base, vec3(0.957, 0.945, 0.918), 0.02);
            return clamp(base, 0.0, 1.0);
          }

          if (luma > 0.68) {
            vec2 hStep = vec2(6.0) / uResolution;
            vec3 bleed = (
              texture2D(uColorMap, clamp(uv + hStep, 0.002, 0.998)).rgb +
              texture2D(uColorMap, clamp(uv - hStep, 0.002, 0.998)).rgb
            ) * 0.5;
            base += max(vec3(0.0), bleed - 0.58) * vec3(0.45, 0.22, 0.08);
          }

          // +9% readability lift, slight mid desaturation, teal shadows & orange highlights
          base *= 1.09;
          float gray = dot(base, vec3(0.299, 0.587, 0.114));
          base = mix(vec3(gray), base, 0.92);
          float shadowMask = 1.0 - smoothstep(0.05, 0.42, gray);
          float hiMask = smoothstep(0.45, 0.95, gray);
          base += shadowMask * vec3(-0.012, 0.015, 0.022);
          base += hiMask * vec3(0.04, 0.015, -0.012);
          // Crushed-but-not-clipped contrast curve
          base = smoothstep(-0.02, 1.02, base);
          return base;
        }

        void main() {
          vec2 frameUv = uIsLight > 0.5
            ? (vUv - vec2(0.5)) * uScale / max(uDolly, 1.09) + vec2(0.5)
            : (vUv - vec2(0.56, 0.48)) * uScale / uDolly + vec2(0.54, 0.48);

          // Handheld camera micro-shake (+/- 0.3px equivalent in UV)
          vec2 shake = uIsLight > 0.5
            ? vec2(
                sin(uTime * 1.9) * 0.00022 + cos(uTime * 3.1) * 0.00012,
                cos(uTime * 2.3) * 0.00022 + sin(uTime * 2.7) * 0.00012
              )
            : vec2(
                sin(uTime * 1.9) * 0.00025 + cos(uTime * 3.1) * 0.00014,
                cos(uTime * 2.3) * 0.00025 + sin(uTime * 2.7) * 0.00014
              );

          vec2 sampleUv = clamp(frameUv + shake, 0.002, 0.998);
          float depth = texture2D(uDepthMap, sampleUv).r;

          // Split into 3 depth bands (bg < 0.24, mid 0.24..0.72, fg > 0.72)
          float midMask = smoothstep(0.18, 0.3, depth) * (1.0 - smoothstep(0.68, 0.8, depth));
          float fgMask = smoothstep(0.68, 0.8, depth);
          float layerSpeed = uIsLight > 0.5 ? mix(0.22, 0.55, midMask) : mix(0.25, 0.65, midMask);
          layerSpeed = mix(layerSpeed, uIsLight > 0.5 ? 0.85 : 1.15, fgMask);

          // Slow robotic arm mid-layer rotational sway (max 0.6 deg = 0.0104 rad over 8s sine) + gripper plunge
          float armWave = sin(uTime * (6.2831853 / 8.0));
          float swayAngle = armWave * 0.0104 * midMask;
          vec2 swayedUv = rotateAround(sampleUv, vec2(0.76, 0.36), swayAngle);
          swayedUv.y += armWave * 0.0038 * midMask;

          vec2 parallaxUv = clamp(swayedUv - uOffset * (depth - 0.22) * layerSpeed, 0.002, 0.998);

          // Depth-based circle of confusion for rack focus pull
          float coc = abs(depth - uFocusDist) * 14.0 * uBlurAmount;
          vec3 finalCol = gradeAndHalation(parallaxUv, coc, midMask);
          gl_FragColor = vec4(finalCol, uLoaded);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    materialRef.current = mat;
    if (meshRef.current) {
      meshRef.current.material = mat;
    }

    return () => {
      materialRef.current = null;
      mat.dispose();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadCachedHeroTexture(keyframeSrc, true),
      loadCachedHeroTexture(depthSrc, false),
    ])
      .then(([colorTex, depthTex]) => {
        if (cancelled || !materialRef.current) return;
        materialRef.current.uniforms.uColorMap.value = colorTex;
        materialRef.current.uniforms.uDepthMap.value = depthTex;
        materialRef.current.uniforms.uLoaded.value = 1.0;
        if (!readySignaledRef.current) {
          readySignaledRef.current = true;
          requestAnimationFrame(() => notifyHeroReadyOnce());
        }
      })
      .catch(() => {
        if (!cancelled && !readySignaledRef.current) {
          readySignaledRef.current = true;
          notifyHeroReadyOnce();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [keyframeSrc, depthSrc]);

  useFrame((state, delta) => {
    const mat = materialRef.current;
    if (!mat) return;
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    if (loadStartRef.current === null) {
      loadStartRef.current = t;
    }
    const sinceLoad = Math.max(0, t - loadStartRef.current);

    // Rack focus pull from background (0.15) to gripper/PCB plane (0.78) over 1.6s expo.out, then breathe
    const rackP = Math.min(1, sinceLoad / 1.6);
    const rackEase = rackP === 1 ? 1 : 1 - Math.pow(2, -10 * rackP);
    const targetFocus = 0.15 + rackEase * 0.63 + Math.sin(t * 0.65) * 0.035;
    mat.uniforms.uFocusDist.value = targetFocus;

    // Keep Light theme razor sharp; Dark theme retains subtle rack-focus breath
    const introBlurBoost = (1 - rackEase) * 1.45;
    mat.uniforms.uBlurAmount.value =
      allowBlurRef.current && !isLightRef.current ? 0.42 + introBlurBoost : 0;

    // Slow ping-pong dolly-in (1.08 -> 1.14 over 20s)
    const dollyWave = 0.5 - 0.5 * Math.cos((t / 20.0) * Math.PI * 2.0);
    mat.uniforms.uDolly.value = 1.08 + dollyWave * 0.06;
    mat.uniforms.uTime.value = t;

    const px = THREE.MathUtils.clamp(pointerRef.current?.x ?? 0, -1, 1);
    const py = THREE.MathUtils.clamp(pointerRef.current?.y ?? 0, -1, 1);
    const lightMode = isLightRef.current;
    const targetX = lightMode
      ? px * 0.0045 + Math.sin(t * 0.42) * 0.0025
      : px * 0.015 + Math.sin(t * 0.42) * 0.004;
    const targetY = lightMode
      ? py * 0.0038 + Math.cos(t * 0.36) * 0.002
      : py * 0.013 + Math.cos(t * 0.36) * 0.003;
    const maxRangeX = lightMode ? 0.007 : 0.02;
    const maxRangeY = lightMode ? 0.006 : 0.02;
    const lerpSpeed = lightMode ? 4.8 : 5;

    const offset = mat.uniforms.uOffset.value as THREE.Vector2;
    offset.x = THREE.MathUtils.lerp(
      offset.x,
      THREE.MathUtils.clamp(targetX, -maxRangeX, maxRangeX),
      1 - Math.exp(-lerpSpeed * dt)
    );
    offset.y = THREE.MathUtils.lerp(
      offset.y,
      THREE.MathUtils.clamp(targetY, -maxRangeY, maxRangeY),
      1 - Math.exp(-lerpSpeed * dt)
    );

    if (meshRef.current) {
      meshRef.current.scale.set(state.viewport.width, state.viewport.height, 1);
    }

    const scale = mat.uniforms.uScale.value as THREE.Vector2;
    const imgAspect = 16 / 9;
    const viewAspect = state.viewport.width / Math.max(0.01, state.viewport.height);
    if (viewAspect > imgAspect) {
      scale.set(1, imgAspect / viewAspect);
    } else {
      scale.set(viewAspect / imgAspect, 1);
    }

    const res = mat.uniforms.uResolution.value as THREE.Vector2;
    res.set(state.size.width, state.size.height);
  });

  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/**
 * Motion Stack D:
 * Procedural 6-axis industrial robotic arm with IK-style pick-and-place cycle
 * (reach down -> pick chip -> place on PCB -> retract) + synced spark burst.
 */
function ProceduralRoboticArmFallback({
  pointerRef,
  particleScale,
  allowPostprocessing,
  allowChromaticAberration,
  onPlacementBurst,
}: {
  pointerRef: React.RefObject<HeroPointerRef>;
  particleScale: number;
  allowPostprocessing: boolean;
  allowChromaticAberration: boolean;
  onPlacementBurst?: () => void;
}) {
  const turretRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const elbowRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const gripperLRef = useRef<THREE.Mesh>(null);
  const gripperRRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const caOffset = useMemo(() => new THREE.Vector2(0.0005, 0.0003), []);
  const lastCycleRef = useRef<number>(-1);
  const onBurstRef = useRef(onPlacementBurst);
  useEffect(() => {
    onBurstRef.current = onPlacementBurst;
  }, [onPlacementBurst]);

  useEffect(() => {
    notifyHeroReadyOnce();
  }, []);

  const { normalMap, roughnessMap } = useMemo(() => {
    const size = 128;
    const nData = new Uint8Array(size * size * 4);
    const rData = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const streak = Math.sin(y * 0.72) * 16 + ((y * 37) % 21) - 10;
      const rBand = Math.sin(y * 0.55) * 18 + ((y * 19) % 25);
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const grain = ((x * 13 + y * 29) % 13) - 6;
        nData[idx] = Math.max(0, Math.min(255, 128 + grain));
        nData[idx + 1] = Math.max(0, Math.min(255, 128 + streak));
        nData[idx + 2] = 250;
        nData[idx + 3] = 255;
        const rVal = Math.max(70, Math.min(210, Math.round(135 + rBand + grain)));
        rData[idx] = rVal;
        rData[idx + 1] = rVal;
        rData[idx + 2] = rVal;
        rData[idx + 3] = 255;
      }
    }
    const nTex = new THREE.DataTexture(nData, size, size, THREE.RGBAFormat);
    nTex.wrapS = THREE.RepeatWrapping;
    nTex.wrapT = THREE.RepeatWrapping;
    nTex.repeat.set(3, 3);
    nTex.needsUpdate = true;

    const rTex = new THREE.DataTexture(rData, size, size, THREE.RGBAFormat);
    rTex.wrapS = THREE.RepeatWrapping;
    rTex.wrapT = THREE.RepeatWrapping;
    rTex.repeat.set(4, 4);
    rTex.needsUpdate = true;
    return { normalMap: nTex, roughnessMap: rTex };
  }, []);

  const mats = useMemo(() => {
    return {
      anodized: new THREE.MeshStandardMaterial({
        color: "#20262E",
        metalness: 0.9,
        roughness: 0.3,
        roughnessMap,
        normalMap,
        normalScale: new THREE.Vector2(0.36, 0.36),
        envMapIntensity: 1.35,
      }),
      machined: new THREE.MeshStandardMaterial({
        color: "#7E8894",
        metalness: 0.94,
        roughness: 0.22,
        roughnessMap,
        envMapIntensity: 1.4,
      }),
      bench: new THREE.MeshStandardMaterial({
        color: "#11161D",
        metalness: 0.82,
        roughness: 0.36,
        normalMap,
        normalScale: new THREE.Vector2(0.26, 0.26),
      }),
      forgeGlow: new THREE.MeshStandardMaterial({
        color: "#E8672A",
        emissive: new THREE.Color("#FF6B2B"),
        emissiveIntensity: 2.35,
        roughness: 0.25,
      }),
      pcb: new THREE.MeshStandardMaterial({
        color: "#0F241A",
        metalness: 0.42,
        roughness: 0.38,
      }),
      limeLed: new THREE.MeshStandardMaterial({
        color: "#B6F23A",
        emissive: new THREE.Color("#B6F23A"),
        emissiveIntensity: 2.6,
        roughness: 0.18,
      }),
      spark: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#FF9852"),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    };
  }, [normalMap, roughnessMap]);

  useEffect(() => {
    return () => {
      normalMap.dispose();
      roughnessMap.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [normalMap, roughnessMap, mats]);

  const sparkCount = Math.max(16, Math.round(52 * particleScale));
  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: 52 }, (_, i) => ({
        x: ((i * 19) % 100) / 100 * 1.1 - 0.55,
        z: ((i * 29) % 100) / 100 * 0.8 - 0.4,
        speed: 0.55 + (i % 7) * 0.12,
        phase: i * 0.43,
        scale: 0.45 + (i % 4) * 0.24,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);
    const mx = pointerRef.current?.x ?? 0;
    const my = pointerRef.current?.y ?? 0;

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      0.35 + mx * 0.18,
      1 - Math.exp(-4 * dt)
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      1.25 + my * 0.12,
      1 - Math.exp(-4 * dt)
    );
    state.camera.lookAt(0.75, -0.15, 0);

    // 4-phase IK pick-place-retract loop (6s per cycle)
    const cyclePhase = (t % 6) / 6;
    const cycleIdx = Math.floor(t / 6);
    if (cyclePhase >= 0.48 && lastCycleRef.current !== cycleIdx) {
      lastCycleRef.current = cycleIdx;
      onBurstRef.current?.();
    }

    const reach = Math.sin(cyclePhase * Math.PI);
    if (turretRef.current) turretRef.current.rotation.y = Math.sin(t * 0.52) * 0.22 - 0.18;
    if (shoulderRef.current) shoulderRef.current.rotation.z = -0.38 + reach * 0.3;
    if (elbowRef.current) elbowRef.current.rotation.z = 0.96 - reach * 0.4;
    if (wristRef.current) {
      wristRef.current.rotation.z = -0.58 + reach * 0.12;
      wristRef.current.rotation.y = t * 0.55;
    }
    if (gripperLRef.current && gripperRRef.current) {
      const pinch = cyclePhase > 0.52 && cyclePhase < 0.78 ? 0.105 : 0.068;
      gripperLRef.current.position.x = -pinch;
      gripperRRef.current.position.x = pinch;
    }

    if (sparksRef.current) {
      const burstWindow = Math.max(0, 1 - Math.abs(cyclePhase - 0.52) * 5.2);
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const age = ((t * s.speed + s.phase) % 1.4) / 1.4;
        const y = -1.16 + age * 2.1;
        const x = 1.05 + s.x * 0.4 + Math.sin(t * 2.2 + s.phase) * 0.14;
        const z = s.z * 0.4;
        const fade = Math.sin(age * Math.PI) * s.scale * (0.25 + burstWindow * 0.95);
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, t * 2.2 + s.phase);
        dummy.scale.set(fade * 0.6, fade * 1.5, fade);
        dummy.updateMatrix();
        sparksRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={["#07090B", 0.042]} />
      <Environment preset="warehouse" environmentIntensity={0.85}>
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#FF8A4C"
          position={[5, 2.5, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5, 4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.32} color="#8BA6B0" />
      <directionalLight position={[4.5, 6.5, 4.5]} intensity={2.0} color="#FFF2E6" />
      <pointLight position={[2.8, 1.8, 2.4]} intensity={5.6} distance={10} color="#E8672A" />
      <pointLight position={[-3.2, 2.2, -1.8]} intensity={2.8} distance={9} color="#285866" />
      <ContactShadows position={[0.85, -1.36, 0]} opacity={0.55} scale={9} blur={2.4} far={4} />

      <group position={[0.95, -1.32, 0]}>
        <mesh material={mats.bench} position={[0, -0.08, 0]}>
          <boxGeometry args={[3.5, 0.16, 2.2]} />
        </mesh>

        <group position={[0.25, 0.04, 0.1]}>
          <mesh material={mats.pcb}>
            <boxGeometry args={[1.45, 0.05, 1.05]} />
          </mesh>
          <mesh material={mats.machined} position={[0, 0.04, 0]}>
            <boxGeometry args={[0.38, 0.035, 0.38]} />
          </mesh>
          {[-0.5, -0.38, -0.26].map((lx, idx) => (
            <mesh key={idx} material={mats.limeLed} position={[lx, 0.04, 0.36]}>
              <boxGeometry args={[0.055, 0.025, 0.055]} />
            </mesh>
          ))}
        </group>

        <group position={[-0.95, 0.02, -0.15]}>
          <mesh material={mats.anodized} position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.38, 0.48, 0.28, 28]} />
          </mesh>
          <mesh material={mats.forgeGlow} position={[0, 0.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.35, 0.022, 12, 32]} />
          </mesh>

          <group ref={turretRef} position={[0, 0.34, 0]}>
            <mesh material={mats.bench} position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.28, 0.32, 0.36, 24]} />
            </mesh>

            <group ref={shoulderRef} position={[0, 0.36, 0]}>
              <mesh material={mats.machined} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.42, 24]} />
              </mesh>
              <mesh material={mats.forgeGlow} position={[0, 0, 0.215]}>
                <torusGeometry args={[0.14, 0.022, 12, 28]} />
              </mesh>
              <mesh material={mats.anodized} position={[0, 0.62, 0]}>
                <boxGeometry args={[0.24, 1.24, 0.26]} />
              </mesh>

              <group ref={elbowRef} position={[0, 1.24, 0]}>
                <mesh material={mats.machined} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.135, 0.135, 0.36, 24]} />
                </mesh>
                <mesh material={mats.forgeGlow} position={[0, 0, 0.185]}>
                  <torusGeometry args={[0.11, 0.02, 12, 28]} />
                </mesh>
                <mesh material={mats.anodized} position={[0.56, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <boxGeometry args={[0.18, 1.12, 0.2]} />
                </mesh>

                <group ref={wristRef} position={[1.12, 0, 0]}>
                  <mesh material={mats.bench} position={[0, -0.1, 0]}>
                    <cylinderGeometry args={[0.11, 0.09, 0.22, 18]} />
                  </mesh>
                  <mesh ref={gripperLRef} material={mats.machined} position={[-0.08, -0.24, 0]}>
                    <boxGeometry args={[0.035, 0.22, 0.07]} />
                  </mesh>
                  <mesh ref={gripperRRef} material={mats.machined} position={[0.08, -0.24, 0]}>
                    <boxGeometry args={[0.035, 0.22, 0.07]} />
                  </mesh>
                  <mesh material={mats.limeLed} position={[0, -0.22, 0]}>
                    <boxGeometry args={[0.12, 0.04, 0.12]} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      <instancedMesh ref={sparksRef} args={[undefined, undefined, sparkCount]}>
        <planeGeometry args={[0.024, 0.06]} />
        <primitive object={mats.spark} attach="material" />
      </instancedMesh>

      {allowPostprocessing && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.22} intensity={0.6} />
          {allowChromaticAberration ? (
            <ChromaticAberration
              blendFunction={BlendFunction.NORMAL}
              offset={caOffset}
              radialModulation
              modulationOffset={0.3}
            />
          ) : (
            <></>
          )}
          <Noise opacity={0.02} blendFunction={BlendFunction.SOFT_LIGHT} />
          <Vignette eskil={false} offset={0.22} darkness={0.52} />
        </EffectComposer>
      )}
    </>
  );
}

export const HeroMediaCanvas = memo(function HeroMediaCanvas({
  mode,
  isLight = false,
  keyframeSrc,
  depthSrc,
  active,
  dprMax,
  allowPostprocessing,
  allowDepthBlur,
  allowChromaticAberration,
  particleScale,
  pointerRef,
  onPlacementBurst,
}: HeroMediaCanvasProps) {
  return (
    <Canvas
      dpr={[1, dprMax]}
      frameloop={active ? "always" : "demand"}
      camera={
        mode === "depth"
          ? { position: [0, 0, 5], fov: 45, near: 0.1, far: 20 }
          : { position: [0.35, 1.25, 5.4], fov: 38, near: 0.1, far: 40 }
      }
      gl={{
        alpha: true,
        antialias: mode === "procedural",
        powerPreference: "high-performance",
        toneMapping: isLight ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping,
        toneMappingExposure: isLight ? 1.0 : 1.08,
      }}
    >
      <Suspense fallback={null}>
        {mode === "depth" && keyframeSrc && depthSrc ? (
          <DepthRackFocusPlane
            keyframeSrc={keyframeSrc}
            depthSrc={depthSrc}
            isLight={isLight}
            pointerRef={pointerRef}
            allowDepthBlur={allowDepthBlur}
          />
        ) : (
          <ProceduralRoboticArmFallback
            pointerRef={pointerRef}
            particleScale={particleScale}
            allowPostprocessing={allowPostprocessing}
            allowChromaticAberration={allowChromaticAberration}
            onPlacementBurst={onPlacementBurst}
          />
        )}
      </Suspense>
    </Canvas>
  );
});
