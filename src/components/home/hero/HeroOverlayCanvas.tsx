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
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
}

function OverlayParticlesAndGear({
  particleScale,
  pointerRef,
  allowPostprocessing,
}: {
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
  allowPostprocessing: boolean;
}) {
  const gearRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const caOffset = useMemo(() => new THREE.Vector2(0.00045, 0.00025), []);

  const sparkCount = Math.max(12, Math.round(52 * particleScale));
  const dustCount = Math.max(10, Math.round(36 * particleScale));

  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: 52 }, (_, i) => ({
        x: 0.4 + ((i * 23) % 100) / 100 * 3.8,
        yOffset: ((i * 17) % 100) / 100 * 4.5,
        z: ((i * 31) % 100) / 100 * 2.4 - 1.2,
        speed: 0.35 + (i % 6) * 0.09,
        phase: i * 0.61,
        scale: 0.55 + (i % 4) * 0.25,
      })),
    []
  );

  const dustSeeds = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        x: ((i * 29) % 100) / 100 * 7.6 - 3.8,
        y: ((i * 41) % 100) / 100 * 4.4 - 2.2,
        z: ((i * 19) % 100) / 100 * 3.0 - 1.5,
        speed: 0.14 + (i % 5) * 0.04,
        phase: i * 0.87,
        scale: 0.4 + (i % 3) * 0.25,
      })),
    []
  );

  const materials = useMemo(() => {
    return {
      sparkMat: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#FF9254"),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      dustMat: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#F3F1EA"),
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      gearWireMat: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#E8672A"),
        wireframe: true,
        transparent: true,
        opacity: 0.18,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);

    // Mouse-parallax camera drift capped at <= 2 degrees (~0.034 rad)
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

    if (gearRef.current) {
      gearRef.current.rotation.z = t * 0.14;
      gearRef.current.rotation.y = Math.sin(t * 0.28) * 0.2;
    }

    if (sparksRef.current) {
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const age = ((t * s.speed + s.phase) % 2.8) / 2.8;
        const y = -2.2 + age * 4.4;
        const x = s.x + Math.sin(t * 1.5 + s.phase) * 0.24;
        const fade = Math.sin(age * Math.PI) * s.scale;
        dummy.position.set(x, y, s.z);
        dummy.rotation.set(0, 0, t * 1.6 + s.phase);
        dummy.scale.set(fade * 0.55, fade * 1.6, fade);
        dummy.updateMatrix();
        sparksRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dustRef.current) {
      for (let i = 0; i < dustCount; i++) {
        const d = dustSeeds[i];
        const x = d.x + Math.sin(t * d.speed + d.phase) * 0.35;
        const y = d.y + Math.cos(t * d.speed * 0.8 + d.phase) * 0.25;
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
      <group ref={gearRef} position={[2.6, 0.35, -2.0]}>
        <mesh material={materials.gearWireMat}>
          <torusGeometry args={[1.22, 0.22, 8, 26]} />
        </mesh>
      </group>

      <instancedMesh ref={sparksRef} args={[undefined, undefined, sparkCount]}>
        <planeGeometry args={[0.024, 0.075]} />
        <primitive object={materials.sparkMat} attach="material" />
      </instancedMesh>

      <instancedMesh ref={dustRef} args={[undefined, undefined, dustCount]}>
        <planeGeometry args={[0.022, 0.022]} />
        <primitive object={materials.dustMat} attach="material" />
      </instancedMesh>

      {allowPostprocessing && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.22} intensity={0.6} />
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={caOffset}
            radialModulation
            modulationOffset={0.25}
          />
          <Noise opacity={0.02} blendFunction={BlendFunction.SOFT_LIGHT} />
          <Vignette eskil={false} offset={0.24} darkness={0.48} />
        </EffectComposer>
      )}
    </>
  );
}

export function HeroOverlayCanvas({
  active,
  dprMax,
  allowPostprocessing,
  particleScale,
  pointerRef,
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
        toneMappingExposure: 1.05,
      }}
    >
      <Suspense fallback={null}>
        <OverlayParticlesAndGear
          particleScale={particleScale}
          pointerRef={pointerRef}
          allowPostprocessing={allowPostprocessing}
        />
      </Suspense>
    </Canvas>
  );
}
