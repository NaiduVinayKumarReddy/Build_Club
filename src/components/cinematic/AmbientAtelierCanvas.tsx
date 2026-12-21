"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useCinematic } from "./CinematicProvider";

const EMBER_COUNT = 54;
const SPARK_COUNT = 72;

export function triggerForgeSparkBurst(intensity = 1) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("buildclub:forge-burst", { detail: { intensity } })
  );
}

/**
 * ONE shared lightweight Three.js WebGL layer for ambient rising embers,
 * volumetric copper glow shafts, and Hammer-Strike instanced spark bursts.
 * Includes adaptive quality governor (< 50fps for 2s drops particles -> DPR 1).
 */
export function AmbientAtelierCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { reduceEffects } = useCinematic();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const isLightRef = useRef(isLight);

  const materialsRef = useRef<{
    hazeUniforms: { uTime: { value: number }; uFlash: { value: number }; uAspect: { value: number }; uIsLight: { value: number } };
    hazeMat: THREE.ShaderMaterial;
    emberMat: THREE.MeshBasicMaterial;
    sparkMat: THREE.MeshBasicMaterial;
  } | null>(null);

  useEffect(() => {
    isLightRef.current = isLight;
    const refs = materialsRef.current;
    if (!refs) return;
    refs.hazeUniforms.uIsLight.value = isLight ? 1.0 : 0.0;
    refs.hazeMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    refs.hazeMat.needsUpdate = true;

    refs.emberMat.color.set(isLight ? "#C85A26" : "#FF8A4C");
    refs.emberMat.opacity = isLight ? 0.32 : 0.72;
    refs.emberMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    refs.emberMat.needsUpdate = true;

    refs.sparkMat.color.set(isLight ? "#E0652F" : "#FFC187");
    refs.sparkMat.opacity = isLight ? 0.82 : 0.95;
    refs.sparkMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    refs.sparkMat.needsUpdate = true;
  }, [isLight]);

  useEffect(() => {
    if (reduceEffects) return;
    const container = mountRef.current;
    if (!container) return;

    const initialLight = isLightRef.current;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dprCap = Math.min(window.devicePixelRatio || 1, 1.5);
    let currentDpr = dprCap;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      40
    );
    camera.position.set(0, 0, 10);

    // Subtle volumetric copper atmospheric plane (theme-reactive via uIsLight uniform)
    const hazeUniforms = {
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
      uIsLight: { value: initialLight ? 1.0 : 0.0 },
    };

    const hazeGeo = new THREE.PlaneGeometry(24, 14);
    const hazeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: initialLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: hazeUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uFlash;
        uniform float uAspect;
        uniform float uIsLight;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.62, 0.42);
          p.x *= uAspect * 0.55;
          float d = length(p);
          float shimmer = sin(vUv.y * 22.0 - uTime * 3.2) * 0.04;
          float beam = smoothstep(0.65, 0.02, d + shimmer);
          vec3 darkCol = mix(vec3(0.09, 0.14, 0.13), vec3(0.88, 0.40, 0.18), beam * 0.65);
          vec3 lightCol = mix(vec3(0.98, 0.94, 0.88), vec3(0.92, 0.54, 0.30), beam * 0.55);
          vec3 col = mix(darkCol, lightCol, uIsLight);
          float darkAlpha = beam * (0.11 + uFlash * 0.48);
          float lightAlpha = beam * (0.045 + uFlash * 0.16);
          float alpha = mix(darkAlpha, lightAlpha, uIsLight);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const hazeMesh = new THREE.Mesh(hazeGeo, hazeMat);
    hazeMesh.position.set(0, 0, -2);
    scene.add(hazeMesh);

    // Shared Instanced Embers / Daylight Dust Sparks
    const emberGeo = new THREE.PlaneGeometry(0.045, 0.045);
    const emberMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialLight ? "#C85A26" : "#FF8A4C"),
      transparent: true,
      opacity: initialLight ? 0.32 : 0.72,
      blending: initialLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
    scene.add(embers);

    const isMobile = window.innerWidth < 768;
    let activeEmberCount = isMobile ? 24 : EMBER_COUNT;
    embers.count = activeEmberCount;

    const emberSeeds = Array.from({ length: EMBER_COUNT }, (_, i) => ({
      x: ((i * 17) % 100) / 100 * 14 - 7,
      y: ((i * 31) % 100) / 100 * 9 - 4.5,
      vy: 0.35 + ((i * 11) % 10) * 0.08,
      sway: 0.4 + (i % 5) * 0.18,
      phase: i * 0.9,
      scale: 0.55 + (i % 4) * 0.35,
    }));

    // Instanced Hammer-Strike Sparks
    const sparkGeo = new THREE.PlaneGeometry(0.035, 0.22);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialLight ? "#E0652F" : "#FFC187"),
      transparent: true,
      opacity: initialLight ? 0.82 : 0.95,
      blending: initialLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    materialsRef.current = { hazeUniforms, hazeMat, emberMat, sparkMat };
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
    sparks.visible = false;
    scene.add(sparks);

    const sparkSeeds = Array.from({ length: SPARK_COUNT }, (_, i) => {
      const ang = (i / SPARK_COUNT) * Math.PI * 2 + (i % 3) * 0.12;
      const spd = 3.2 + ((i * 13) % 15) * 0.42;
      return {
        vx: Math.cos(ang) * spd,
        vy: 1.5 + Math.sin(ang) * spd * 0.65 + ((i * 7) % 7) * 0.45,
        spin: (i % 2 === 0 ? 1 : -1) * (4 + (i % 6)),
      };
    });

    let burstStart = -10;
    let burstOriginX = 1.6;
    let burstOriginY = -0.35;

    const onBurst = (e: Event) => {
      const custom = e as CustomEvent<{ intensity?: number }>;
      burstStart = performance.now();
      burstOriginX = window.innerWidth >= 1024 ? 1.5 : 0;
      burstOriginY = window.innerWidth >= 1024 ? -0.35 : 0.1;
      hazeUniforms.uFlash.value = Math.min(1, custom.detail?.intensity ?? 1);
      sparks.visible = true;
    };
    window.addEventListener("buildclub:forge-burst", onBurst);

    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      hazeUniforms.uAspect.value = w / h;
    };
    window.addEventListener("resize", onResize);

    const dummy = new THREE.Object3D();
    let rafId = 0;
    let prev = performance.now();
    let lowFpsAccum = 0;
    let governorTier = 0; // 0 = full, 1 = reduced embers, 2 = lower dpr + minimal shader

    const animate = (now: number) => {
      if (disposed || !renderer) return;
      rafId = requestAnimationFrame(animate);

      if (document.hidden) {
        prev = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      const fps = 1 / Math.max(0.001, (now - prev) / 1000);
      prev = now;

      // Adaptive Quality Governor: drop load if FPS < 50 for > 2s
      if (fps < 50 && fps > 5) {
        lowFpsAccum += dt;
        if (lowFpsAccum > 2.0 && governorTier < 2) {
          governorTier += 1;
          lowFpsAccum = 0;
          if (governorTier === 1) {
            activeEmberCount = Math.max(14, Math.floor(activeEmberCount * 0.55));
            embers.count = activeEmberCount;
            if (process.env.NODE_ENV === "development") {
              console.info("[ForgeGovernor] Dropped ember density -> tier 1");
            }
          } else if (governorTier === 2) {
            currentDpr = 1;
            renderer.setPixelRatio(1);
            hazeMesh.visible = false;
            if (process.env.NODE_ENV === "development") {
              console.info("[ForgeGovernor] Disabled atmospheric haze + DPR=1 -> tier 2");
            }
          }
        }
      } else {
        lowFpsAccum = Math.max(0, lowFpsAccum - dt * 0.5);
      }

      const t = now * 0.001;
      hazeUniforms.uTime.value = t;
      hazeUniforms.uFlash.value *= Math.exp(-3.4 * dt);

      // Update Embers
      for (let i = 0; i < activeEmberCount; i++) {
        const p = emberSeeds[i];
        p.y += p.vy * dt;
        const driftX = p.x + Math.sin(t * p.sway + p.phase) * 0.35;
        if (p.y > 4.8) p.y = -4.8;
        dummy.position.set(driftX, p.y, 0);
        dummy.rotation.set(0, 0, t * 0.5 + p.phase);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        embers.setMatrixAt(i, dummy.matrix);
      }
      embers.instanceMatrix.needsUpdate = true;

      // Update Hammer Strike Sparks
      const burstElapsed = (now - burstStart) / 1000;
      if (burstElapsed >= 0 && burstElapsed < 1.55) {
        sparks.visible = true;
        const life = Math.max(0, 1 - burstElapsed / 1.55);
        for (let i = 0; i < SPARK_COUNT; i++) {
          const s = sparkSeeds[i];
          const x = burstOriginX + s.vx * burstElapsed;
          const y = burstOriginY + s.vy * burstElapsed - 5.8 * burstElapsed * burstElapsed;
          const lenScale = Math.max(0.001, life * 1.3);
          dummy.position.set(x, y, 0.5);
          dummy.rotation.set(0, 0, Math.atan2(s.vy - 11.6 * burstElapsed, s.vx) + Math.PI / 2);
          dummy.scale.set(life, lenScale, 1);
          dummy.updateMatrix();
          sparks.setMatrixAt(i, dummy.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      } else if (sparks.visible) {
        sparks.visible = false;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      materialsRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("buildclub:forge-burst", onBurst);
      window.removeEventListener("resize", onResize);
      hazeGeo.dispose();
      hazeMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [reduceEffects]);

  if (reduceEffects) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] h-full w-full"
    />
  );
}
