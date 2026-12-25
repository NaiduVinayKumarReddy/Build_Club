"use client";

import React, { memo, Suspense, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const LazyProceduralArm = dynamic(
  () =>
    import("./ProceduralRoboticArmFallback").then(
      (m) => m.ProceduralRoboticArmFallback
    ),
  { ssr: false }
);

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
 * Full-screen R3F depth-parallax + rack-focus + 3-layer articulated arm sway +
 * handheld micro-shake + slow 20s ping-pong dolly + highlight shimmer.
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
        uBlurAmount: { value: allowBlurRef.current && !isLightRef.current ? 1.0 : 0.0 },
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

          float luma = dot(base, vec3(0.299, 0.587, 0.114));
          if (uIsLight > 0.5) {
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

          base *= 1.09;
          float gray = dot(base, vec3(0.299, 0.587, 0.114));
          base = mix(vec3(gray), base, 0.92);
          float shadowMask = 1.0 - smoothstep(0.05, 0.42, gray);
          float hiMask = smoothstep(0.45, 0.95, gray);
          base += shadowMask * vec3(-0.012, 0.015, 0.022);
          base += hiMask * vec3(0.04, 0.015, -0.012);
          base = smoothstep(-0.02, 1.02, base);
          return base;
        }

        void main() {
          vec2 frameUv = uIsLight > 0.5
            ? (vUv - vec2(0.5)) * uScale / max(uDolly, 1.09) + vec2(0.5)
            : (vUv - vec2(0.56, 0.48)) * uScale / uDolly + vec2(0.54, 0.48);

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

          float midMask = smoothstep(0.18, 0.3, depth) * (1.0 - smoothstep(0.68, 0.8, depth));
          float fgMask = smoothstep(0.68, 0.8, depth);
          float layerSpeed = uIsLight > 0.5 ? mix(0.22, 0.55, midMask) : mix(0.25, 0.65, midMask);
          layerSpeed = mix(layerSpeed, uIsLight > 0.5 ? 0.85 : 1.15, fgMask);

          float armWave = sin(uTime * (6.2831853 / 8.0));
          float swayAngle = armWave * 0.0104 * midMask;
          vec2 swayedUv = rotateAround(sampleUv, vec2(0.76, 0.36), swayAngle);
          swayedUv.y += armWave * 0.0038 * midMask;

          vec2 parallaxUv = clamp(swayedUv - uOffset * (depth - 0.22) * layerSpeed, 0.002, 0.998);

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

    const rackP = Math.min(1, sinceLoad / 1.6);
    const rackEase = rackP === 1 ? 1 : 1 - Math.pow(2, -10 * rackP);
    const targetFocus = 0.15 + rackEase * 0.63 + Math.sin(t * 0.65) * 0.035;
    mat.uniforms.uFocusDist.value = targetFocus;

    const introBlurBoost = (1 - rackEase) * 1.45;
    mat.uniforms.uBlurAmount.value =
      allowBlurRef.current && !isLightRef.current ? 0.42 + introBlurBoost : 0;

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
          <LazyProceduralArm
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
