"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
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

export interface ProceduralArmProps {
  pointerRef: React.RefObject<{ x: number; y: number }>;
  particleScale: number;
  allowPostprocessing: boolean;
  allowChromaticAberration: boolean;
  onPlacementBurst?: () => void;
}

function notifyHeroReadyOnce() {
  if (typeof window === "undefined") return;
  (window as unknown as { __bcHeroReady?: boolean }).__bcHeroReady = true;
  window.dispatchEvent(new CustomEvent("buildclub:hero-ready"));
}

/**
 * Motion Stack D (lazy-loaded only when procedural fallback mode is active):
 * Procedural 6-axis industrial robotic arm with IK-style pick-and-place cycle
 * (reach down -> pick chip -> place on PCB -> retract) + synced spark burst.
 */
export function ProceduralRoboticArmFallback({
  pointerRef,
  particleScale,
  allowPostprocessing,
  allowChromaticAberration,
  onPlacementBurst,
}: ProceduralArmProps) {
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
        x: (((i * 19) % 100) / 100) * 1.1 - 0.55,
        z: (((i * 29) % 100) / 100) * 0.8 - 0.4,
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
