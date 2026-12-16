"use client";

import React, { Suspense, useEffect, useMemo, useRef } from "react";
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

export interface HeroPointerRef {
  x: number;
  y: number;
}

interface HeroMediaCanvasProps {
  mode: "depth" | "procedural";
  keyframeSrc: string | null;
  depthSrc: string | null;
  active: boolean;
  dprMax: number;
  allowPostprocessing: boolean;
  particleScale: number;
  pointerRef: React.RefObject<HeroPointerRef>;
}

/**
 * Depth-parallax shader plane using hero-keyframe.webp + hero-depth.webp.
 * Max displacement capped to +/-0.02 UV with smooth idle breathing drift.
 */
function DepthParallaxPlane({
  keyframeSrc,
  depthSrc,
  pointerRef,
}: {
  keyframeSrc: string;
  depthSrc: string;
  pointerRef: React.RefObject<HeroPointerRef>;
}) {
  const { viewport } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const colorTex = loader.load(keyframeSrc);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.minFilter = THREE.LinearFilter;
    colorTex.magFilter = THREE.LinearFilter;

    const depthTex = loader.load(depthSrc);
    depthTex.minFilter = THREE.LinearFilter;
    depthTex.magFilter = THREE.LinearFilter;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColorMap: { value: colorTex },
        uDepthMap: { value: depthTex },
        uOffset: { value: new THREE.Vector2(0, 0) },
        uScale: { value: new THREE.Vector2(1, 1) },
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
        varying vec2 vUv;

        void main() {
          // Cover crop + slight 1.07 zoom so parallax edges never expose seams
          vec2 centered = (vUv - 0.5) * uScale * 0.93 + 0.5;
          float depth = texture2D(uDepthMap, centered).r;
          vec2 parallaxUv = clamp(centered - uOffset * (depth - 0.25), 0.002, 0.998);
          gl_FragColor = texture2D(uColorMap, parallaxUv);
        }
      `,
      depthWrite: false,
    });

    materialRef.current = mat;
    if (meshRef.current) {
      meshRef.current.material = mat;
    }

    return () => {
      materialRef.current = null;
      mat.dispose();
      colorTex.dispose();
      depthTex.dispose();
    };
  }, [keyframeSrc, depthSrc]);

  useFrame((state, delta) => {
    const mat = materialRef.current;
    if (!mat) return;
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const px = THREE.MathUtils.clamp(pointerRef.current?.x ?? 0, -1, 1);
    const py = THREE.MathUtils.clamp(pointerRef.current?.y ?? 0, -1, 1);

    const targetX = px * 0.016 + Math.sin(t * 0.45) * 0.004;
    const targetY = py * 0.014 + Math.cos(t * 0.38) * 0.003;

    const offset = mat.uniforms.uOffset.value as THREE.Vector2;
    offset.x = THREE.MathUtils.lerp(
      offset.x,
      THREE.MathUtils.clamp(targetX, -0.02, 0.02),
      1 - Math.exp(-5 * dt)
    );
    offset.y = THREE.MathUtils.lerp(
      offset.y,
      THREE.MathUtils.clamp(targetY, -0.02, 0.02),
      1 - Math.exp(-5 * dt)
    );

    const scale = mat.uniforms.uScale.value as THREE.Vector2;
    const imgAspect = 16 / 9;
    const viewAspect = viewport.width / Math.max(0.01, viewport.height);
    if (viewAspect > imgAspect) {
      scale.set(1, imgAspect / viewAspect);
    } else {
      scale.set(viewAspect / imgAspect, 1);
    }
  });

  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/**
 * Procedural 6-axis industrial robotic arm fallback (rendered when hero-keyframe/hero-loop are absent).
 */
function ProceduralRoboticArmFallback({
  pointerRef,
  particleScale,
  allowPostprocessing,
}: {
  pointerRef: React.RefObject<HeroPointerRef>;
  particleScale: number;
  allowPostprocessing: boolean;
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

  const normalMap = useMemo(() => {
    const size = 128;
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
  }, []);

  const mats = useMemo(() => {
    return {
      anodized: new THREE.MeshStandardMaterial({
        color: "#1B2027",
        metalness: 0.9,
        roughness: 0.25,
        normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        envMapIntensity: 1.35,
      }),
      machined: new THREE.MeshStandardMaterial({
        color: "#697380",
        metalness: 0.94,
        roughness: 0.2,
        envMapIntensity: 1.4,
      }),
      bench: new THREE.MeshStandardMaterial({
        color: "#0D1116",
        metalness: 0.78,
        roughness: 0.38,
        normalMap,
        normalScale: new THREE.Vector2(0.25, 0.25),
      }),
      forgeGlow: new THREE.MeshStandardMaterial({
        color: "#E8672A",
        emissive: new THREE.Color("#FF6B2B"),
        emissiveIntensity: 2.3,
        roughness: 0.26,
      }),
      pcb: new THREE.MeshStandardMaterial({
        color: "#0E2218",
        metalness: 0.4,
        roughness: 0.38,
      }),
      limeLed: new THREE.MeshStandardMaterial({
        color: "#B6F23A",
        emissive: new THREE.Color("#B6F23A"),
        emissiveIntensity: 2.6,
        roughness: 0.18,
      }),
      spark: new THREE.MeshBasicMaterial({
        color: new THREE.Color("#FF8A4C"),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    };
  }, [normalMap]);

  useEffect(() => {
    return () => {
      normalMap.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [normalMap, mats]);

  const sparkCount = Math.max(16, Math.round(56 * particleScale));
  const sparkSeeds = useMemo(
    () =>
      Array.from({ length: 56 }, (_, i) => ({
        x: ((i * 19) % 100) / 100 * 1.4 - 0.7,
        z: ((i * 29) % 100) / 100 * 1.0 - 0.5,
        speed: 0.5 + (i % 7) * 0.11,
        phase: i * 0.43,
        scale: 0.45 + (i % 4) * 0.25,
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

    const cycle = (Math.sin(t * 0.9) + 1) * 0.5;
    if (turretRef.current) turretRef.current.rotation.y = Math.sin(t * 0.45) * 0.25 - 0.2;
    if (shoulderRef.current) shoulderRef.current.rotation.z = -0.34 + cycle * 0.24;
    if (elbowRef.current) elbowRef.current.rotation.z = 0.9 - cycle * 0.32;
    if (wristRef.current) {
      wristRef.current.rotation.z = -0.56 + cycle * 0.12;
      wristRef.current.rotation.y = t * 0.6;
    }
    if (gripperLRef.current && gripperRRef.current) {
      const pinch = 0.07 + (1 - cycle) * 0.035;
      gripperLRef.current.position.x = -pinch;
      gripperRRef.current.position.x = pinch;
    }

    if (sparksRef.current) {
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const age = ((t * s.speed + s.phase) % 2.2) / 2.2;
        const y = -1.1 + age * 2.5;
        const x = 1.05 + s.x * 0.45 + Math.sin(t * 2 + s.phase) * 0.15;
        const z = s.z * 0.45;
        const fade = Math.sin(age * Math.PI) * s.scale;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, t * 2 + s.phase);
        dummy.scale.set(fade * 0.7, fade * 1.8, fade);
        dummy.updateMatrix();
        sparksRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={["#07090B", 0.045]} />
      <Environment preset="warehouse" environmentIntensity={0.78}>
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#FF8A4C"
          position={[5, 2.5, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[5, 4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.28} color="#8BA6B0" />
      <directionalLight position={[4.5, 6.5, 4.5]} intensity={1.9} color="#FFF2E6" />
      <pointLight position={[2.8, 1.8, 2.4]} intensity={5.4} distance={10} color="#E8672A" />
      <pointLight position={[-3.2, 2.2, -1.8]} intensity={2.5} distance={9} color="#285866" />
      <ContactShadows position={[0.85, -1.36, 0]} opacity={0.55} scale={9} blur={2.4} far={4} />

      <group position={[0.95, -1.32, 0]}>
        <mesh material={mats.bench} position={[0, -0.08, 0]}>
          <boxGeometry args={[3.5, 0.16, 2.2]} />
        </mesh>

        {/* PCB & Lime Status LEDs */}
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

        {/* 6-Axis Articulated Robotic Arm */}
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
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={caOffset}
            radialModulation
            modulationOffset={0.25}
          />
          <Noise opacity={0.022} blendFunction={BlendFunction.SOFT_LIGHT} />
          <Vignette eskil={false} offset={0.22} darkness={0.55} />
        </EffectComposer>
      )}
    </>
  );
}

export function HeroMediaCanvas({
  mode,
  keyframeSrc,
  depthSrc,
  active,
  dprMax,
  allowPostprocessing,
  particleScale,
  pointerRef,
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
        alpha: mode === "procedural",
        antialias: mode === "procedural",
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
    >
      <Suspense fallback={null}>
        {mode === "depth" && keyframeSrc && depthSrc ? (
          <DepthParallaxPlane
            keyframeSrc={keyframeSrc}
            depthSrc={depthSrc}
            pointerRef={pointerRef}
          />
        ) : (
          <ProceduralRoboticArmFallback
            pointerRef={pointerRef}
            particleScale={particleScale}
            allowPostprocessing={allowPostprocessing}
          />
        )}
      </Suspense>
    </Canvas>
  );
}
