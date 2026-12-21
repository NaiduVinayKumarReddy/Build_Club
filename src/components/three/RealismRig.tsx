"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import * as THREE from "three";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useDeviceTier } from "@/hooks/useDeviceTier";

/**
 * Tileable brushed-anodized metal normal map (CPU-synthesized, zero external texture fetch).
 */
export function createBrushedMetalNormalMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const streak = Math.sin(y * 0.72) * 16 + ((y * 37) % 21) - 10;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const grain = ((x * 13 + y * 29) % 13) - 6;
      data[idx] = Math.max(0, Math.min(255, 128 + grain));
      data[idx + 1] = Math.max(0, Math.min(255, 128 + streak));
      data[idx + 2] = 250;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tileable micro-roughness map for machined aluminum & powder-coated housings.
 */
export function createBrushedRoughnessMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const band = Math.sin(y * 0.55) * 18 + ((y * 19) % 25);
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const micro = ((x * 17 + y * 43) % 23) - 11;
      const val = Math.max(70, Math.min(220, Math.round(135 + band + micro)));
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

interface RealismRigProps {
  enableContactShadows?: boolean;
  shadowY?: number;
  enableDoF?: boolean;
  fogDensity?: number;
}

/**
 * Realism Pass Rig:
 * - Local HDRI warehouse Lightformer environment (zero external network fetches)
 * - Volumetric exponential fog
 * - Soft ContactShadows
 * - Tiered postprocessing (Bloom threshold 0.85 intensity 0.6, Vignette, Noise, ChromaticAberration, desktop DoF)
 */
function subscribeThemeClass(cb: () => void) {
  if (typeof document === "undefined") return () => {};
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  return () => obs.disconnect();
}

function getIsDarkClass() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function RealismRig({
  enableContactShadows = true,
  shadowY = -1.35,
  enableDoF = false,
  fogDensity = 0.042,
}: RealismRigProps) {
  const profile = useDeviceTier();
  const isDark = useSyncExternalStore(subscribeThemeClass, getIsDarkClass, () => false);
  const caOffset = useMemo(() => new THREE.Vector2(0.0005, 0.0003), []);

  const fogHex = isDark ? "#07090B" : "#ECE7DC";

  return (
    <>
      <fogExp2 attach="fog" args={[fogHex, isDark ? fogDensity : fogDensity * 0.45]} />

      {/* Warehouse HDRI Simulation via Local Lightformers */}
      <Environment resolution={256} frames={1} environmentIntensity={isDark ? 0.88 : 1.15}>
        <color attach="background" args={[isDark ? "#07090B" : "#F4F1EA"]} />
        <Lightformer
          form="rect"
          intensity={isDark ? 2.6 : 3.2}
          color="#F3F1EA"
          position={[0, 6.5, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[14, 2.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#FF8A4C"
          position={[5.8, 2.4, 3.2]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5.5, 4.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color={isDark ? "#788882" : "#DCE2DE"}
          position={[-6, 2.0, -2.2]}
          rotation={[0, Math.PI / 2.5, 0]}
          scale={[6.5, 3.8, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.15}
          color={isDark ? "#B6F23A" : "#E0652F"}
          position={[0, -3.5, 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[4.5, 4.5, 1]}
        />
      </Environment>

      {/* 3-Point Anamorphic Studio Lighting */}
      <ambientLight intensity={isDark ? 0.32 : 0.72} color={isDark ? "#B8C4BE" : "#FBF9F4"} />
      <directionalLight
        position={[4.5, 6.8, 4.5]}
        intensity={isDark ? 2.05 : 2.35}
        color="#FFF6EC"
      />
      <pointLight position={[2.8, 1.8, 2.5]} intensity={isDark ? 5.4 : 3.4} distance={11} color="#E8672A" />
      <pointLight position={[-3.4, 2.4, -1.6]} intensity={isDark ? 2.6 : 2.2} distance={10} color="#C9C5BB" />

      {enableContactShadows && profile.tier !== "minimal" && (
        <ContactShadows
          position={[0, shadowY, 0]}
          opacity={isDark ? 0.58 : 0.28}
          scale={9.5}
          blur={2.4}
          far={4.2}
          resolution={profile.tier === "high" ? 512 : 256}
          color={isDark ? "#020304" : "#3A3028"}
        />
      )}

      {profile.allowPostprocessing && (
        <EffectComposer multisampling={profile.tier === "high" ? 2 : 0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={isDark ? 0.85 : 0.94}
            luminanceSmoothing={0.22}
            intensity={isDark ? 0.6 : 0.32}
          />
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={caOffset}
            radialModulation
            modulationOffset={0.28}
          />
          <Noise opacity={isDark ? 0.024 : 0.014} blendFunction={BlendFunction.SOFT_LIGHT} />
          <Vignette eskil={false} offset={0.22} darkness={isDark ? 0.58 : 0.16} />
          {enableDoF && profile.allowDepthOfField ? (
            <DepthOfField focusDistance={0.014} focalLength={0.042} bokehScale={1.8} />
          ) : (
            <></>
          )}
        </EffectComposer>
      )}
    </>
  );
}
