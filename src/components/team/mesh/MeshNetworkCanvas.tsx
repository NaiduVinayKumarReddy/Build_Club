"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  getMemberMonogram,
  isPlaceholderMember,
  type MeshNetworkData,
  type MeshTeamMember,
} from "./team-mesh-types";

interface MeshNetworkCanvasProps {
  members: MeshTeamMember[];
  network: MeshNetworkData;
  matchedIds: Set<string>;
  hasActiveFilter: boolean;
  searchOriginKey: string;
  selectedMemberId: string | null;
  onSelectMember: (member: MeshTeamMember, triggerEl?: HTMLElement | null) => void;
}

interface Packet {
  edgeIdx: number;
  t: number;
  speed: number;
  dir: 1 | -1;
}

interface Ripple {
  x: number;
  y: number;
  born: number;
  color: string;
}

export function MeshNetworkCanvas({
  members,
  network,
  matchedIds,
  hasActiveFilter,
  searchOriginKey,
  selectedMemberId,
  onSelectMember,
}: MeshNetworkCanvasProps) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme !== "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticDirtyRef = useRef(true);

  // Camera state (kept in ref for 60fps zero-react-rerender pan/zoom)
  const camRef = useRef({
    x: 0,
    y: 0,
    scale: 1,
    targetX: 0,
    targetY: 0,
    targetScale: 1,
  });

  const hoveredIdRef = useRef<string | null>(null);
  const ripplesRef = useRef<Ripple[]>([]);
  const searchWaveBornRef = useRef<number>(-10000);
  const isVisibleRef = useRef(true);

  const [hoveredMember, setHoveredMember] = useState<{
    member: MeshTeamMember;
    sx: number;
    sy: number;
    stageWidth: number;
  } | null>(null);

  // Precompute adjacency + path-to-gateway for instant highlight on hover
  const { adjMap, gatewayPathMap } = useMemo(() => {
    const adj = new Map<string, Set<string>>();
    members.forEach((m) => adj.set(m.id, new Set()));
    network.edges.forEach((e) => {
      adj.get(e.source)?.add(e.target);
      adj.get(e.target)?.add(e.source);
    });

    // BFS shortest path from gateway ("bc-01" or first faculty) to every node
    const gatewayId =
      members.find((m) => m.tier === "faculty")?.id ?? members[0]?.id ?? "";
    const parent = new Map<string, string | null>();
    parent.set(gatewayId, null);
    const queue = [gatewayId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of adj.get(cur) ?? []) {
        if (!parent.has(nxt)) {
          parent.set(nxt, cur);
          queue.push(nxt);
        }
      }
    }

    const paths = new Map<string, Set<string>>();
    for (const m of members) {
      const set = new Set<string>();
      let cur: string | null | undefined = m.id;
      while (cur) {
        set.add(cur);
        cur = parent.get(cur);
      }
      paths.set(m.id, set);
    }
    return { adjMap: adj, gatewayPathMap: paths };
  }, [members, network.edges]);

  // Mark static layer dirty whenever filters/selection change
  useEffect(() => {
    staticDirtyRef.current = true;
  }, [matchedIds, hasActiveFilter, selectedMemberId]);

  useEffect(() => {
    if (hasActiveFilter) {
      searchWaveBornRef.current = performance.now();
    }
  }, [searchOriginKey, hasActiveFilter]);

  const resetCamera = useCallback(() => {
    camRef.current.targetX = 0;
    camRef.current.targetY = 0;
    camRef.current.targetScale = 1;
  }, []);

  // Preload optional member photos into an offscreen image cache
  const photoCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  useEffect(() => {
    members.forEach((m) => {
      if (m.photo && !photoCacheRef.current.has(m.photo)) {
        const img = new Image();
        img.src = m.photo;
        img.onload = () => {
          staticDirtyRef.current = true;
        };
        photoCacheRef.current.set(m.photo, img);
      }
    });
  }, [members]);

  // Main visibility observer to pause RAF when scrolled off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Helper: convert normalized [-1, 1] coords to screen pixels
  const getNodeScreenCoords = useCallback(
    (id: string, width: number, height: number) => {
      const pos = network.positions[id] ?? { x: 0, y: 0 };
      const cam = camRef.current;
      const rx = width * 0.43;
      const ry = height * 0.42;
      const wx = pos.x * rx;
      const wy = pos.y * ry;
      return {
        x: width * 0.5 + (wx + cam.x) * cam.scale,
        y: height * 0.5 + (wy + cam.y) * cam.scale,
      };
    },
    [network.positions]
  );

  // Main Canvas2D render loop + adaptive quality governor
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!staticCanvasRef.current) {
      staticCanvasRef.current = document.createElement("canvas");
    }
    const staticCanvas = staticCanvasRef.current;
    const sCtx = staticCanvas.getContext("2d");
    if (!sCtx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = container.clientWidth || 1024;
    let height = container.clientHeight || 680;

    const resize = () => {
      width = container.clientWidth || 1024;
      height = container.clientHeight || 680;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      staticCanvas.width = Math.round(width * dpr);
      staticCanvas.height = Math.round(height * dpr);
      staticDirtyRef.current = true;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Subtle PCB texture for static layer
    const pcbBg = new Image();
    pcbBg.src = isLight
      ? "/images/light/team/pcb-board-texture.webp"
      : "/images/dark/team/pcb-board-texture.webp";
    pcbBg.onload = () => {
      staticDirtyRef.current = true;
    };
    staticDirtyRef.current = true;

    // Ambient packets
    const MAX_PACKETS = 52;
    const packets: Packet[] = Array.from({ length: MAX_PACKETS }, (_, i) => ({
      edgeIdx: i % Math.max(1, network.edges.length),
      t: (i * 0.17) % 1,
      speed: 0.14 + (i % 5) * 0.04,
      dir: i % 2 === 0 ? 1 : -1,
    }));

    // Node staggered blink phases
    const blinkPhases = new Map<string, number>();
    members.forEach((m, i) => blinkPhases.set(m.id, i * 0.63));

    const getChipRadius = (tier: MeshTeamMember["tier"]) =>
      tier === "faculty"
        ? 25
        : tier === "lead"
        ? 19
        : tier === "domain-lead"
        ? 17
        : 13;

    const drawStaticLayer = () => {
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sCtx.clearRect(0, 0, width, height);

      // Base surface + faint PCB texture
      sCtx.fillStyle = isLight ? "#ECE7DC" : "#0B0F0E";
      sCtx.fillRect(0, 0, width, height);
      if (pcbBg.complete && pcbBg.naturalWidth > 0) {
        sCtx.save();
        sCtx.globalAlpha = isLight ? 0.34 : 0.28;
        const pat = sCtx.createPattern(pcbBg, "repeat");
        if (pat) {
          sCtx.fillStyle = pat;
          sCtx.fillRect(0, 0, width, height);
        }
        sCtx.restore();
      }

      const activeId = hoveredIdRef.current ?? selectedMemberId;
      const activeNeighbors = activeId ? adjMap.get(activeId) : null;
      const activeGatewayPath = activeId ? gatewayPathMap.get(activeId) : null;

      // Edges (copper traces)
      for (const edge of network.edges) {
        const sp = getNodeScreenCoords(edge.source, width, height);
        const tp = getNodeScreenCoords(edge.target, width, height);
        const sMatch = !hasActiveFilter || matchedIds.has(edge.source);
        const tMatch = !hasActiveFilter || matchedIds.has(edge.target);

        const isHighlighted =
          activeId &&
          ((edge.source === activeId || edge.target === activeId) ||
            (activeGatewayPath?.has(edge.source) && activeGatewayPath?.has(edge.target)));

        sCtx.beginPath();
        sCtx.moveTo(sp.x, sp.y);
        sCtx.lineTo(tp.x, tp.y);

        if (isHighlighted) {
          sCtx.strokeStyle = isLight
            ? "rgba(224, 101, 47, 0.88)"
            : "rgba(255, 138, 76, 0.78)";
          sCtx.lineWidth = 1.9;
        } else if (!sMatch || !tMatch) {
          sCtx.strokeStyle = isLight
            ? "rgba(18, 21, 19, 0.14)"
            : "rgba(42, 52, 50, 0.26)";
          sCtx.lineWidth = 0.9;
        } else {
          sCtx.strokeStyle =
            edge.kind === "backbone"
              ? isLight
                ? "rgba(169, 64, 22, 0.44)"
                : "rgba(224, 101, 47, 0.42)"
              : edge.kind === "domain"
              ? isLight
                ? "rgba(169, 64, 22, 0.28)"
                : "rgba(224, 101, 47, 0.28)"
              : isLight
              ? "rgba(88, 94, 89, 0.18)"
              : "rgba(183, 192, 186, 0.14)";
          sCtx.lineWidth = edge.kind === "backbone" ? 1.35 : 1;
        }
        sCtx.stroke();
      }

      // Nodes (QFP chip packages with pins + die monogram/photo)
      for (const m of members) {
        const pt = getNodeScreenCoords(m.id, width, height);
        const isMatched = !hasActiveFilter || matchedIds.has(m.id);
        const isActive = m.id === activeId;
        const isNeighbor = activeNeighbors?.has(m.id) ?? false;
        const isOnPath = activeGatewayPath?.has(m.id) ?? false;
        const dimmed =
          (!isMatched) ||
          (activeId !== null && !isActive && !isNeighbor && !isOnPath);

        const baseR = getChipRadius(m.tier) * Math.min(1.25, Math.max(0.85, camRef.current.scale));
        const r = isActive ? baseR * 1.18 : baseR;

        sCtx.save();
        sCtx.globalAlpha = dimmed ? 0.28 : 1;

        // Chip perimeter pins (top/bottom/left/right)
        const pinCount = m.tier === "faculty" ? 5 : m.tier === "lead" || m.tier === "domain-lead" ? 4 : 3;
        sCtx.strokeStyle = isActive
          ? isLight
            ? "#E0652F"
            : "#FF8A4C"
          : m.tier === "faculty" || m.tier === "lead"
          ? isLight
            ? "rgba(169, 64, 22, 0.75)"
            : "rgba(224, 101, 47, 0.75)"
          : isLight
          ? "rgba(88, 94, 89, 0.45)"
          : "rgba(183, 192, 186, 0.45)";
        sCtx.lineWidth = 1.3;
        for (let p = 0; p < pinCount; p++) {
          const offset = ((p + 0.5) / pinCount - 0.5) * r * 1.35;
          // top & bottom
          sCtx.beginPath();
          sCtx.moveTo(pt.x + offset, pt.y - r - 3.5);
          sCtx.lineTo(pt.x + offset, pt.y - r);
          sCtx.moveTo(pt.x + offset, pt.y + r);
          sCtx.lineTo(pt.x + offset, pt.y + r + 3.5);
          // left & right
          sCtx.moveTo(pt.x - r - 3.5, pt.y + offset);
          sCtx.lineTo(pt.x - r, pt.y + offset);
          sCtx.moveTo(pt.x + r, pt.y + offset);
          sCtx.lineTo(pt.x + r + 3.5, pt.y + offset);
          sCtx.stroke();
        }

        // Subtle rim glow on active / gateway
        if (isActive || m.tier === "faculty") {
          sCtx.shadowColor = isLight
            ? isActive
              ? "rgba(224, 101, 47, 0.38)"
              : "rgba(80, 40, 10, 0.18)"
            : isActive
            ? "rgba(255, 138, 76, 0.7)"
            : "rgba(224, 101, 47, 0.45)";
          sCtx.shadowBlur = isActive ? 14 : 8;
        }

        // Chip body
        sCtx.fillStyle = isLight
          ? isActive
            ? "#FFFFFF"
            : "#FBF9F4"
          : isActive
          ? "#182120"
          : "#121817";
        sCtx.strokeStyle = isActive
          ? isLight
            ? "#E0652F"
            : "#FF8A4C"
          : isNeighbor || isOnPath
          ? isLight
            ? "#526C00"
            : "#C6F24E"
          : m.tier === "faculty"
          ? "#E0652F"
          : m.tier === "lead" || m.tier === "domain-lead"
          ? "rgba(224, 101, 47, 0.65)"
          : isLight
          ? "#C5BEB0"
          : "#2A3432";
        sCtx.lineWidth = isActive || m.tier === "faculty" ? 1.8 : 1.25;

        const corner = 4;
        sCtx.beginPath();
        sCtx.roundRect(pt.x - r, pt.y - r, r * 2, r * 2, corner);
        sCtx.fill();
        sCtx.stroke();
        sCtx.shadowBlur = 0;

        // Inner die photo (duotone graded) or monogram
        const cachedImg = m.photo ? photoCacheRef.current.get(m.photo) : null;
        if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
          sCtx.save();
          sCtx.beginPath();
          sCtx.roundRect(pt.x - r + 2, pt.y - r + 2, (r - 2) * 2, (r - 2) * 2, 2);
          sCtx.clip();
          if (!isActive) {
            sCtx.filter = "grayscale(1) contrast(1.1)";
          }
          sCtx.drawImage(cachedImg, pt.x - r + 2, pt.y - r + 2, (r - 2) * 2, (r - 2) * 2);
          if (!isActive) {
            sCtx.fillStyle = "rgba(224, 101, 47, 0.2)";
            sCtx.fillRect(pt.x - r + 2, pt.y - r + 2, (r - 2) * 2, (r - 2) * 2);
          }
          sCtx.restore();
        } else {
          const mono = getMemberMonogram(m);
          sCtx.fillStyle = isLight
            ? isActive
              ? "#121513"
              : isPlaceholderMember(m)
              ? "#585E59"
              : "#121513"
            : isActive
            ? "#F4F1EA"
            : isPlaceholderMember(m)
            ? "#B7C0BA"
            : "#F4F1EA";
          sCtx.font = `600 ${Math.max(8, Math.round(r * 0.56))}px "JetBrains Mono", monospace`;
          sCtx.textAlign = "center";
          sCtx.textBaseline = "middle";
          sCtx.fillText(mono, pt.x, pt.y + 0.5);
        }

        sCtx.restore();
      }

      staticDirtyRef.current = false;
    };

    let lowFpsMs = 0;
    let degraded = false;
    let lastTime = performance.now();
    let idlePingTimer = 0;
    let rafId = 0;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisibleRef.current || document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Adaptive quality governor (<50fps for 2s drops DPR to 1 & halves packets)
      if (dt > 1 / 50) {
        lowFpsMs += dt * 1000;
        if (lowFpsMs > 2000 && !degraded) {
          degraded = true;
          dpr = 1;
          resize();
        }
      } else {
        lowFpsMs = Math.max(0, lowFpsMs - dt * 500);
      }

      // Smooth camera inertia
      const cam = camRef.current;
      const dxCam = cam.targetX - cam.x;
      const dyCam = cam.targetY - cam.y;
      const dsCam = cam.targetScale - cam.scale;
      if (
        Math.abs(dxCam) > 0.1 ||
        Math.abs(dyCam) > 0.1 ||
        Math.abs(dsCam) > 0.001
      ) {
        cam.x += dxCam * 0.16;
        cam.y += dyCam * 0.16;
        cam.scale += dsCam * 0.16;
        staticDirtyRef.current = true;
      }

      if (staticDirtyRef.current) {
        drawStaticLayer();
      }

      // Blit static layer
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Idle ambient gateway ping every ~3.4s
      idlePingTimer += dt;
      if (idlePingTimer > 3.4 && members.length > 0) {
        idlePingTimer = 0;
        const pick = members[Math.floor((now / 100) % members.length)];
        const pt = getNodeScreenCoords(pick.id, width, height);
        ripplesRef.current.push({
          x: pt.x,
          y: pt.y,
          born: now,
          color: isLight ? "rgba(82, 108, 0, 0.58)" : "rgba(198, 242, 78, 0.7)",
        });
      }

      // Search origin ripple
      const searchAge = now - searchWaveBornRef.current;
      if (searchAge >= 0 && searchAge < 650) {
        const p = searchAge / 650;
        ctx.save();
        ctx.strokeStyle = `rgba(224, 101, 47, ${(1 - p) * 0.55})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, p * Math.max(width, height) * 0.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Dynamic data packets (lime dots flowing along traces)
      const activeId = hoveredIdRef.current ?? selectedMemberId;
      const packetLimit = degraded ? Math.floor(MAX_PACKETS / 2) : MAX_PACKETS;
      for (let i = 0; i < packetLimit; i++) {
        const pkt = packets[i];
        const edge = network.edges[pkt.edgeIdx];
        if (!edge) continue;

        const isHot =
          activeId !== null && (edge.source === activeId || edge.target === activeId);
        const speedMul = isHot ? 2.6 : 1;
        pkt.t += pkt.speed * pkt.dir * speedMul * dt;
        if (pkt.t > 1) pkt.t = 0;
        if (pkt.t < 0) pkt.t = 1;

        if (
          hasActiveFilter &&
          (!matchedIds.has(edge.source) || !matchedIds.has(edge.target))
        ) {
          continue;
        }

        const sp = getNodeScreenCoords(edge.source, width, height);
        const tp = getNodeScreenCoords(edge.target, width, height);
        const px = sp.x + (tp.x - sp.x) * pkt.t;
        const py = sp.y + (tp.y - sp.y) * pkt.t;

        ctx.fillStyle = isHot
          ? isLight
            ? "#E0652F"
            : "#FF8A4C"
          : isLight
          ? "rgba(82, 108, 0, 0.85)"
          : "rgba(198, 242, 78, 0.85)";
        ctx.beginPath();
        ctx.arc(px, py, isHot ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Staggered blinking LEDs on each chip
      for (const m of members) {
        if (hasActiveFilter && !matchedIds.has(m.id)) continue;
        const pt = getNodeScreenCoords(m.id, width, height);
        const r = getChipRadius(m.tier) * Math.min(1.25, Math.max(0.85, cam.scale));
        const phase = blinkPhases.get(m.id) ?? 0;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.003 + phase));
        ctx.fillStyle =
          m.id === activeId
            ? "#E0652F"
            : isLight
            ? `rgba(82, 108, 0, ${pulse.toFixed(2)})`
            : `rgba(198, 242, 78, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x + r - 3, pt.y - r + 3, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sonar ripples
      ripplesRef.current = ripplesRef.current.filter((rp) => {
        const age = now - rp.born;
        if (age > 900) return false;
        const p = age / 900;
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 16 + p * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    members,
    network.edges,
    matchedIds,
    hasActiveFilter,
    selectedMemberId,
    adjMap,
    gatewayPathMap,
    getNodeScreenCoords,
    isLight,
  ]);

  // Pointer hit-testing + pan/zoom + click packet
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 });

  const hitTestNode = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best: { member: MeshTeamMember; sx: number; sy: number; dist: number } | null = null;
      for (const m of members) {
        const pt = getNodeScreenCoords(m.id, rect.width, rect.height);
        const hitR = m.tier === "faculty" ? 30 : m.tier === "lead" ? 24 : 18;
        const d = Math.hypot(x - pt.x, y - pt.y);
        if (d <= hitR && (!best || d < best.dist)) {
          best = { member: m, sx: pt.x, sy: pt.y, dist: d };
        }
      }
      return best;
    },
    [members, getNodeScreenCoords]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: camRef.current.targetX,
      camY: camRef.current.targetY,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 5) {
        dragRef.current.moved = true;
        camRef.current.targetX = Math.max(
          -260,
          Math.min(260, dragRef.current.camX + dx / camRef.current.scale)
        );
        camRef.current.targetY = Math.max(
          -220,
          Math.min(220, dragRef.current.camY + dy / camRef.current.scale)
        );
      }
    }

    const hit = hitTestNode(e.clientX, e.clientY);
    const canvas = canvasRef.current;
    if (hit) {
      if (hoveredIdRef.current !== hit.member.id) {
        hoveredIdRef.current = hit.member.id;
        staticDirtyRef.current = true;
        ripplesRef.current.push({
          x: hit.sx,
          y: hit.sy,
          born: performance.now(),
          color: "rgba(255, 138, 76, 0.85)",
        });
      }
      setHoveredMember({
        member: hit.member,
        sx: hit.sx,
        sy: hit.sy,
        stageWidth: containerRef.current?.clientWidth ?? 800,
      });
      if (canvas) {
        canvas.dataset.cursor = "ping";
        canvas.dataset.cursorLabel = isPlaceholderMember(hit.member)
          ? hit.member.role
          : hit.member.name;
      }
    } else {
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        staticDirtyRef.current = true;
      }
      if (hoveredMember) setHoveredMember(null);
      if (canvas) {
        canvas.dataset.cursor = "drag";
        canvas.dataset.cursorLabel = "DRAG";
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved) return;

    const hit = hitTestNode(e.clientX, e.clientY);
    if (hit) {
      onSelectMember(hit.member, canvasRef.current);
      return;
    }

    // Spawn click ripple on nearest node/edge
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      ripplesRef.current.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        born: performance.now(),
        color: "rgba(198, 242, 78, 0.75)",
      });
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    // Only zoom when ctrl/meta or user explicitly wheels inside stage while not scrolling page?
    // Keep page scroll natural unless hovering with pinch/ctrl, or let +/- buttons & pinch handle zoom smoothly!
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    camRef.current.targetScale = Math.max(
      0.7,
      Math.min(2.2, camRef.current.targetScale * factor)
    );
  };

  return (
    <div
      ref={containerRef}
      data-mesh-stage="true"
      className="relative w-full overflow-hidden rounded-xl border border-border bg-surface-secondary dark:bg-obsidian"
      style={{ height: "clamp(620px, 86vh, 980px)" }}
    >
      <canvas
        ref={canvasRef}
        data-cursor="drag"
        data-cursor-label="DRAG"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          hoveredIdRef.current = null;
          staticDirtyRef.current = true;
          setHoveredMember(null);
        }}
        onDoubleClick={resetCamera}
        onWheel={onWheel}
        className="block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
      />

      {/* Keyboard accessible roving node buttons (screen-reader + Tab/Arrow navigation) */}
      <div className="sr-only" role="region" aria-label="Interactive network nodes">
        {members.map((m) => (
          <button
            key={m.id}
            type="button"
            onFocus={() => {
              hoveredIdRef.current = m.id;
              staticDirtyRef.current = true;
            }}
            onBlur={() => {
              hoveredIdRef.current = null;
              staticDirtyRef.current = true;
            }}
            onClick={(e) => onSelectMember(m, e.currentTarget)}
          >
            {`${m.name}, ${m.role}, ${m.team}`}
          </button>
        ))}
      </div>

      {/* Compact Hover Tooltip */}
      {hoveredMember && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 w-56 rounded-lg border border-accent/60 bg-surface/96 px-3.5 py-2.5 shadow-xl dark:bg-obsidian/95"
          style={{
            left: Math.min(
              Math.max(12, hoveredMember.sx - 112),
              hoveredMember.stageWidth - 240
            ),
            top:
              hoveredMember.sy > 115
                ? hoveredMember.sy - 102
                : hoveredMember.sy + 32,
          }}
        >
          <p className="font-display text-sm font-bold text-soft-white">
            {hoveredMember.member.name}
          </p>
          <p className="text-xs text-accent-secondary">{hoveredMember.member.role}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-titanium">
            {hoveredMember.member.team}
          </p>
        </div>
      )}

      {/* Zoom Controls (bottom-right) */}
      <div className="absolute right-4 bottom-4 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            camRef.current.targetScale = Math.min(2.2, camRef.current.targetScale * 1.18);
          }}
          aria-label="Zoom in network"
          className="rounded border border-border bg-surface/90 px-2.5 py-1 font-mono text-xs text-soft-white hover:border-accent cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => {
            camRef.current.targetScale = Math.max(0.7, camRef.current.targetScale * 0.85);
          }}
          aria-label="Zoom out network"
          className="rounded border border-border bg-surface/90 px-2.5 py-1 font-mono text-xs text-soft-white hover:border-accent cursor-pointer"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetCamera}
          className="rounded border border-border bg-surface/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-titanium hover:border-accent hover:text-soft-white cursor-pointer"
        >
          Reset View
        </button>
      </div>

      {/* Small Legend (bottom-left): Gateway / Router / Node icons ONLY */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-20 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-obsidian/90 px-3.5 py-2 font-mono text-[11px] text-titanium">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-sm border-2 border-accent bg-surface" />
          <span>Gateway</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-accent/80 bg-surface" />
          <span>Router</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-border-strong bg-surface" />
          <span>Node</span>
        </span>
      </div>
    </div>
  );
}
