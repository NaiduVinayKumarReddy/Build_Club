"use client";

import React from "react";
import type { TeamDomain } from "../mesh/team-mesh-types";

interface TeamDivisionBackdropProps {
  domain: TeamDomain;
  active: boolean;
  lowTier: boolean;
  reducedMotion: boolean;
}

/**
 * Lightweight procedural backdrop per division (SVG/CSS, zero WebGL).
 * Only active chapter +/-1 renders live motion; off-screen chapters render static poster frame.
 */
export function TeamDivisionBackdrop({
  domain,
  active,
  lowTier,
  reducedMotion,
}: TeamDivisionBackdropProps) {
  const animate = active && !reducedMotion;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#07090B]"
    >
      {/* Division-specific procedural layer */}
      {domain === "Hardware & Robotics" && (
        <div className="absolute inset-0 flex items-center justify-end pr-4 opacity-50">
          <svg
            width="280"
            height="280"
            viewBox="0 0 280 280"
            fill="none"
            className={animate ? "bc-team-m-spin-slow" : ""}
          >
            <circle cx="140" cy="140" r="96" stroke="#E8672A" strokeWidth="1.5" strokeDasharray="12 10" />
            <circle cx="140" cy="140" r="64" stroke="rgba(243,241,234,0.22)" strokeWidth="2" />
            <circle cx="140" cy="140" r="24" stroke="#FF8A4C" strokeWidth="1.5" />
          </svg>
          {!lowTier && (
            <svg
              width="160"
              height="160"
              viewBox="0 0 160 160"
              fill="none"
              className={`absolute bottom-16 left-10 opacity-60 ${animate ? "bc-team-m-spin-rev" : ""}`}
            >
              <circle cx="80" cy="80" r="56" stroke="#E8672A" strokeWidth="1.2" strokeDasharray="8 8" />
              <circle cx="80" cy="80" r="28" stroke="rgba(243,241,234,0.2)" strokeWidth="1.2" />
            </svg>
          )}
        </div>
      )}

      {domain === "Embedded & IoT" && (
        <svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-55">
          <path d="M40 120 H180 L220 160 H320" stroke="rgba(243,241,234,0.12)" strokeWidth="1.5" fill="none" />
          <path d="M70 300 H210 L250 260 H340" stroke="rgba(243,241,234,0.12)" strokeWidth="1.5" fill="none" />
          <path d="M50 480 H160 L200 520 H310" stroke="rgba(243,241,234,0.12)" strokeWidth="1.5" fill="none" />
          <path
            d="M40 120 H180 L220 160 H320"
            stroke="#B6F23A"
            strokeWidth="2"
            fill="none"
            className={animate ? "bc-team-m-trace-flow" : ""}
          />
          <path
            d="M70 300 H210 L250 260 H340"
            stroke="#B6F23A"
            strokeWidth="2"
            fill="none"
            className={animate ? "bc-team-m-trace-flow" : ""}
            style={animate ? { animationDelay: "-1.6s" } : undefined}
          />
          <circle cx="320" cy="160" r="4" fill="#B6F23A" />
          <circle cx="340" cy="260" r="4" fill="#E8672A" />
        </svg>
      )}

      {domain === "Software & Web" && (
        <div
          className={`absolute inset-0 overflow-hidden opacity-22 ${lowTier ? "" : "blur-[0.6px]"}`}
        >
          <pre
            className={`font-mono text-[10px] leading-6 tracking-widest text-[#B6F23A]/70 select-none ${
              animate ? "bc-team-m-code-scroll" : ""
            }`}
          >
            {Array.from({ length: 16 })
              .map(
                (_, i) =>
                  `0x${(i * 17 + 160).toString(16)}  const node = mesh.connect(bus[${i}]);  // SYNC OK`
              )
              .join("\n")}
          </pre>
        </div>
      )}

      {domain === "Industrial Design" && (
        <div className="absolute inset-0 flex items-center justify-center opacity-45">
          <svg
            width="240"
            height="240"
            viewBox="0 0 240 240"
            fill="none"
            className={animate ? "bc-team-m-spin-slow" : ""}
          >
            <polygon points="120,24 210,74 210,166 120,216 30,166 30,74" stroke="#E8672A" strokeWidth="1.4" />
            <polygon points="120,56 178,90 178,150 120,184 62,150 62,90" stroke="rgba(243,241,234,0.28)" strokeWidth="1.2" />
            <line x1="120" y1="24" x2="120" y2="216" stroke="rgba(243,241,234,0.16)" />
            <line x1="30" y1="74" x2="210" y2="166" stroke="rgba(243,241,234,0.16)" />
            <line x1="210" y1="74" x2="30" y2="166" stroke="rgba(243,241,234,0.16)" />
          </svg>
        </div>
      )}

      {domain === "Events & Community" && (
        <svg viewBox="0 0 320 480" className="absolute inset-0 h-full w-full opacity-50">
          <g stroke="rgba(232,103,42,0.28)" strokeWidth="1.2">
            <line x1="64" y1="110" x2="190" y2="180" />
            <line x1="190" y1="180" x2="264" y2="130" />
            <line x1="190" y1="180" x2="130" y2="300" />
            <line x1="130" y1="300" x2="250" y2="360" />
            <line x1="64" y1="110" x2="130" y2="300" />
          </g>
          {[
            [64, 110],
            [190, 180],
            [264, 130],
            [130, 300],
            [250, 360],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx % 2 === 0 ? 5 : 4}
              fill={idx % 2 === 0 ? "#B6F23A" : "#E8672A"}
            />
          ))}
        </svg>
      )}

      {domain === "Media" && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className={`absolute top-1/3 -right-12 -left-12 h-24 ${
              animate ? "bc-team-m-flare-sweep" : "opacity-45"
            }`}
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(232,103,42,0.26) 45%, rgba(255,180,120,0.42) 50%, rgba(232,103,42,0.22) 55%, transparent)",
              filter: "blur(14px)",
            }}
          />
          <div
            className="absolute inset-y-0 right-6 w-12 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, rgba(243,241,234,0.28) 0 12px, transparent 12px 26px)",
            }}
          />
        </div>
      )}

      {/* Atmospheric Haze + Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 70% 25%, rgba(232,103,42,0.16), transparent 55%), radial-gradient(circle at 50% 50%, transparent 40%, rgba(7,9,11,0.92) 100%)",
        }}
      />
    </div>
  );
}
