"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  createBrushedMetalNormalMap,
  createBrushedRoughnessMap,
  RealismRig,
} from "./RealismRig";

interface ExplodedRobotSceneProps {
  /** 0 = fully exploded parts, 1 = precision assembled humanoid */
  progressRef: React.RefObject<number>;
}

/**
 * Procedural R3F Exploded-View Humanoid Robot (About Pinned Assembly Scene).
 * Smoothly interpolates LIDAR head, PCB torso core, SERVO arms, BATTERY pack,
 * and chassis frame into locked assembly as ScrollTrigger scrubs 0 -> 1.
 */
export function ExplodedRobotScene({ progressRef }: ExplodedRobotSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lidarRingRef = useRef<THREE.Mesh>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const pcbRef = useRef<THREE.Group>(null);
  const batteryRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const legsRef = useRef<THREE.Group>(null);

  const normalMap = useMemo(() => createBrushedMetalNormalMap(128), []);
  const roughnessMap = useMemo(() => createBrushedRoughnessMap(128), []);

  const materials = useMemo(() => {
    const shell = new THREE.MeshStandardMaterial({
      color: "#3F4854",
      metalness: 0.88,
      roughness: 0.24,
      roughnessMap,
      normalMap,
      normalScale: new THREE.Vector2(0.38, 0.38),
      envMapIntensity: 1.35,
    });
    const alloy = new THREE.MeshStandardMaterial({
      color: "#A7B0BC",
      metalness: 0.94,
      roughness: 0.18,
      roughnessMap,
      envMapIntensity: 1.4,
    });
    const forgeServo = new THREE.MeshStandardMaterial({
      color: "#E8672A",
      emissive: new THREE.Color("#FF6A28"),
      emissiveIntensity: 2.35,
      roughness: 0.26,
      metalness: 0.32,
    });
    const pcbGreen = new THREE.MeshStandardMaterial({
      color: "#142D20",
      metalness: 0.45,
      roughness: 0.35,
      envMapIntensity: 1.15,
    });
    const limeCore = new THREE.MeshStandardMaterial({
      color: "#B6F23A",
      emissive: new THREE.Color("#B6F23A"),
      emissiveIntensity: 2.6,
      roughness: 0.18,
    });

    return { shell, alloy, forgeServo, pcbGreen, limeCore };
  }, [normalMap, roughnessMap]);

  useEffect(() => {
    return () => {
      normalMap.dispose();
      roughnessMap.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [normalMap, roughnessMap, materials]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);
    const assemble = THREE.MathUtils.clamp(progressRef.current ?? 0, 0, 1);
    const explode = 1 - assemble;

    if (rootRef.current) {
      // Gentle turntable sway for 3D depth
      const targetRotY = Math.sin(t * 0.4) * 0.22 - (1 - assemble) * 0.28;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        1 - Math.exp(-6 * dt)
      );
      rootRef.current.position.y = Math.sin(t * 1.1) * 0.04;
    }

    if (lidarRingRef.current) {
      lidarRingRef.current.rotation.z = t * 2.4;
    }

    // Exploded -> Assembled kinematics
    if (headRef.current) {
      headRef.current.position.set(0, 1.08 + explode * 0.92, explode * 0.15);
      headRef.current.rotation.x = explode * -0.18;
    }
    if (pcbRef.current) {
      pcbRef.current.position.set(0, 0.25, 0.22 + explode * 0.95);
    }
    if (batteryRef.current) {
      batteryRef.current.position.set(0, 0.18 - explode * 0.15, -0.24 - explode * 0.95);
    }
    if (torsoRef.current) {
      torsoRef.current.position.set(0, 0.24 + explode * 0.15, 0);
    }
    if (leftArmRef.current) {
      leftArmRef.current.position.set(-0.62 - explode * 0.92, 0.42 + explode * 0.28, explode * 0.2);
      leftArmRef.current.rotation.z = explode * 0.22;
    }
    if (rightArmRef.current) {
      rightArmRef.current.position.set(0.62 + explode * 0.92, 0.42 + explode * 0.28, explode * 0.2);
      rightArmRef.current.rotation.z = -explode * 0.22;
    }
    if (legsRef.current) {
      legsRef.current.position.set(0, -0.58 - explode * 0.65, 0);
    }
  });

  return (
    <>
      <RealismRig enableContactShadows shadowY={-1.65} fogDensity={0.025} />
      <directionalLight position={[-3.5, 3, 4]} intensity={1.1} color="#C7D7E2" />

      <group ref={rootRef} position={[0, 0.04, 0]} scale={0.82}>
        {/* HEAD + LIDAR SCANNER */}
        <group ref={headRef} position={[0, 1.08, 0]}>
          <mesh material={materials.shell}>
            <boxGeometry args={[0.56, 0.44, 0.5]} />
          </mesh>
          {/* Visor */}
          <mesh material={materials.limeCore} position={[0, 0.02, 0.255]}>
            <boxGeometry args={[0.42, 0.08, 0.02]} />
          </mesh>
          {/* Top LiDAR Puck */}
          <mesh material={materials.alloy} position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.18, 0.2, 0.14, 24]} />
          </mesh>
          <mesh ref={lidarRingRef} material={materials.limeCore} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.016, 10, 28]} />
          </mesh>
        </group>

        {/* TORSO CHASSIS FRAME */}
        <group ref={torsoRef} position={[0, 0.24, 0]}>
          <mesh material={materials.shell}>
            <boxGeometry args={[0.92, 0.96, 0.52]} />
          </mesh>
          <mesh material={materials.alloy} position={[0, 0.44, 0]}>
            <boxGeometry args={[1.04, 0.12, 0.46]} />
          </mesh>
          {/* Neck Collar */}
          <mesh material={materials.forgeServo} position={[0, 0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.16, 0.024, 10, 24]} />
          </mesh>
        </group>

        {/* FRONT PCB CONTROLLER MODULE */}
        <group ref={pcbRef} position={[0, 0.25, 0.22]}>
          <mesh material={materials.pcbGreen}>
            <boxGeometry args={[0.64, 0.62, 0.06]} />
          </mesh>
          <mesh material={materials.alloy} position={[0, 0.04, 0.04]}>
            <boxGeometry args={[0.26, 0.26, 0.04]} />
          </mesh>
          <mesh material={materials.forgeServo} position={[0, 0.04, 0.065]}>
            <torusGeometry args={[0.09, 0.014, 8, 24]} />
          </mesh>
          {[-0.2, -0.1, 0, 0.1, 0.2].map((x, idx) => (
            <mesh key={idx} material={materials.limeCore} position={[x, -0.22, 0.04]}>
              <boxGeometry args={[0.04, 0.04, 0.025]} />
            </mesh>
          ))}
        </group>

        {/* REAR HIGH-DENSITY BATTERY PACK */}
        <group ref={batteryRef} position={[0, 0.18, -0.24]}>
          <mesh material={materials.shell}>
            <boxGeometry args={[0.68, 0.72, 0.24]} />
          </mesh>
          <mesh material={materials.limeCore} position={[0, 0, -0.125]}>
            <boxGeometry args={[0.08, 0.48, 0.02]} />
          </mesh>
          <mesh material={materials.forgeServo} position={[0, 0.37, 0]}>
            <boxGeometry args={[0.42, 0.05, 0.14]} />
          </mesh>
        </group>

        {/* LEFT SERVO ARM */}
        <group ref={leftArmRef} position={[-0.62, 0.42, 0]}>
          <mesh material={materials.forgeServo} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.13, 0.028, 12, 24]} />
          </mesh>
          <mesh material={materials.alloy} position={[-0.12, -0.26, 0]}>
            <boxGeometry args={[0.18, 0.52, 0.2]} />
          </mesh>
          <mesh material={materials.forgeServo} position={[-0.12, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.22, 18]} />
          </mesh>
          <mesh material={materials.shell} position={[-0.12, -0.84, 0]}>
            <boxGeometry args={[0.16, 0.46, 0.18]} />
          </mesh>
        </group>

        {/* RIGHT SERVO ARM */}
        <group ref={rightArmRef} position={[0.62, 0.42, 0]}>
          <mesh material={materials.forgeServo} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.13, 0.028, 12, 24]} />
          </mesh>
          <mesh material={materials.alloy} position={[0.12, -0.26, 0]}>
            <boxGeometry args={[0.18, 0.52, 0.2]} />
          </mesh>
          <mesh material={materials.forgeServo} position={[0.12, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.22, 18]} />
          </mesh>
          <mesh material={materials.shell} position={[0.12, -0.84, 0]}>
            <boxGeometry args={[0.16, 0.46, 0.18]} />
          </mesh>
        </group>

        {/* LOWER CHASSIS & ACTUATED LEGS */}
        <group ref={legsRef} position={[0, -0.58, 0]}>
          <mesh material={materials.alloy} position={[0, 0.2, 0]}>
            <boxGeometry args={[0.74, 0.18, 0.42]} />
          </mesh>
          {[-0.24, 0.24].map((lx, idx) => (
            <group key={idx} position={[lx, -0.24, 0]}>
              <mesh material={materials.shell}>
                <boxGeometry args={[0.24, 0.62, 0.26]} />
              </mesh>
              <mesh material={materials.forgeServo} position={[0, -0.34, 0]} rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.26, 18]} />
              </mesh>
              <mesh material={materials.alloy} position={[0, -0.54, 0.06]}>
                <boxGeometry args={[0.26, 0.16, 0.42]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </>
  );
}
