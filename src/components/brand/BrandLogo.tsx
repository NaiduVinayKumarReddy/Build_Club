"use client";

import React, { useId } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/utilities/cn";

export type BrandLogoVariant = "full" | "simple" | "mono";
export type BrandLogoTone = "auto" | "dark" | "light";

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  animated?: boolean;
  decorative?: boolean;
  className?: string;
  width?: number;
  height?: number;
  idPrefix?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}

const B_UPPER_PATH =
  "M 308 227 L 635 227 L 697 290 L 697 372 L 635 434 L 683 434 L 700 451 L 673 488 L 641 520 L 593 472 L 552 472 L 580 444 L 520 444 L 640 352 L 640 314 L 607 281 L 420 281 L 420 340 Z";
const B_LOWER_PATH = "M 394 470 L 475 552 L 586 552 L 554 574 L 394 646 Z";
const V_FACET_PATH = "M 338 356 L 402 356 L 475 434 L 548 356 L 618 356 L 475 525 Z";
const V_FACET_SHADE_PATH = "M 475 434 L 548 356 L 618 356 L 475 525 Z";
const ORBIT_MAIN_PATH =
  "M 226 462 C 102 582, 70 698, 124 734 C 186 774, 362 720, 594 576 C 786 456, 922 308, 914 202 C 908 156, 836 164, 720 222 C 818 184, 882 192, 878 244 C 870 318, 730 452, 546 560 C 330 688, 174 732, 146 678 C 124 634, 160 546, 226 462 Z";
const ORBIT_SWEEP_PATH =
  "M 224 464 C 110 578, 86 686, 134 714 C 194 748, 358 696, 570 568 C 760 454, 898 312, 896 218 C 894 176, 826 184, 724 224";

function buildGearPath(
  cx: number,
  cy: number,
  teeth: number,
  rOuter: number,
  rRoot: number,
  rHole: number,
  startAngleDeg: number,
  toothFrac = 0.28
): string {
  const step = (Math.PI * 2) / teeth;
  const start = (startAngleDeg * Math.PI) / 180;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a0 = start + i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * toothFrac;
    const a3 = a0 + step * (0.84 - toothFrac);
    const a4 = a0 + step * 0.68;
    const p = (r: number, a: number) =>
      `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    d += i === 0 ? `M ${p(rRoot, a0)} ` : `L ${p(rRoot, a0)} `;
    d += `L ${p(rRoot, a1)} L ${p(rOuter, a2)} L ${p(rOuter, a3)} L ${p(rRoot, a4)} `;
  }
  d += "Z";
  d += ` M ${cx + rHole},${cy} A ${rHole},${rHole} 0 1,0 ${cx - rHole},${cy} A ${rHole},${rHole} 0 1,0 ${cx + rHole},${cy} Z`;
  return d;
}

const GEAR_FULL_PATH = buildGearPath(652, 550, 15, 143, 117, 52, -20, 0.28);
const GEAR_SIMPLE_PATH = buildGearPath(652, 550, 11, 146, 112, 50, -18, 0.26);

/**
 * Build Club VB Emblem as a clean, transparent, animatable multi-layer SVG.
 * Automatically switches between Daylight Graphite+Copper and Dark Bone-Steel+Copper palettes.
 */
export function BrandLogo({
  variant = "full",
  tone = "auto",
  animated = false,
  decorative = false,
  className,
  width,
  height,
  idPrefix,
  svgRef,
}: BrandLogoProps) {
  const reactId = useId().replace(/:/g, "");
  const { resolvedTheme } = useTheme();
  const isLightSurface = tone === "auto" ? resolvedTheme === "light" : tone === "light";

  const defId = (name: string) => `bc-${reactId}-${name}`;
  const layerId = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);

  const isSimple = variant === "simple";
  const isMono = variant === "mono";
  const monoFill = isLightSurface ? "#121513" : "#F4F1EA";
  const gearPath = isSimple ? GEAR_SIMPLE_PATH : GEAR_FULL_PATH;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="80 155 855 635"
      width={width}
      height={height}
      fill="none"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Build Club"}
      aria-hidden={decorative ? true : undefined}
      data-variant={variant}
      data-tone={isLightSurface ? "light" : "dark"}
      data-animated={animated ? "true" : undefined}
      className={cn("block shrink-0 select-none", className)}
      style={{ aspectRatio: "855 / 635" }}
    >
      {!decorative && <title>Build Club</title>}

      <defs>
        <linearGradient
          id={defId("steel")}
          x1="308"
          y1="227"
          x2="660"
          y2="646"
          gradientUnits="userSpaceOnUse"
        >
          {isLightSurface ? (
            <>
              <stop offset="0%" stopColor="#1B1F1D" />
              <stop offset="52%" stopColor="#2B312D" />
              <stop offset="100%" stopColor="#3A403C" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#F4F1EA" />
              <stop offset="52%" stopColor="#D7D2C8" />
              <stop offset="100%" stopColor="#B9B4AA" />
            </>
          )}
        </linearGradient>

        <linearGradient
          id={defId("steel-lower")}
          x1="394"
          y1="470"
          x2="540"
          y2="646"
          gradientUnits="userSpaceOnUse"
        >
          {isLightSurface ? (
            <>
              <stop offset="0%" stopColor="#242926" />
              <stop offset="100%" stopColor="#3A403C" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#EAE6DD" />
              <stop offset="60%" stopColor="#C9C4BA" />
              <stop offset="100%" stopColor="#A6A197" />
            </>
          )}
        </linearGradient>

        <linearGradient
          id={defId("gear")}
          x1="560"
          y1="450"
          x2="770"
          y2="680"
          gradientUnits="userSpaceOnUse"
        >
          {isLightSurface ? (
            <>
              <stop offset="0%" stopColor="#C9C5BB" />
              <stop offset="55%" stopColor="#A8ACA8" />
              <stop offset="100%" stopColor="#8A8F8B" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#EFECE4" />
              <stop offset="50%" stopColor="#C9C4BA" />
              <stop offset="100%" stopColor="#9A958C" />
            </>
          )}
        </linearGradient>

        <linearGradient
          id={defId("facet")}
          x1="340"
          y1="355"
          x2="540"
          y2="510"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isLightSurface ? "#FF8A4C" : "#FFA97A"} />
          <stop offset="45%" stopColor={isLightSurface ? "#E0652F" : "#FF8A4C"} />
          <stop offset="100%" stopColor={isLightSurface ? "#C44E1E" : "#E0652F"} />
        </linearGradient>

        <linearGradient
          id={defId("facet-shade")}
          x1="475"
          y1="356"
          x2="618"
          y2="525"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isLightSurface ? "#E0652F" : "#FF8A4C"} />
          <stop offset="100%" stopColor={isLightSurface ? "#A53F15" : "#AE4217"} />
        </linearGradient>

        <linearGradient
          id={defId("orbit")}
          x1="98"
          y1="730"
          x2="915"
          y2="195"
          gradientUnits="userSpaceOnUse"
        >
          {isLightSurface ? (
            <>
              <stop offset="0%" stopColor="#C44E1E" />
              <stop offset="32%" stopColor="#E0652F" />
              <stop offset="68%" stopColor="#FF8A4C" />
              <stop offset="86%" stopColor="#FFB385" />
              <stop offset="100%" stopColor="#E0652F" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FF8A4C" />
              <stop offset="28%" stopColor="#E0652F" />
              <stop offset="62%" stopColor="#FF8A4C" />
              <stop offset="82%" stopColor="#FFC299" />
              <stop offset="100%" stopColor="#E0652F" />
            </>
          )}
        </linearGradient>

        <linearGradient
          id={defId("circuit")}
          x1="196"
          y1="267"
          x2="367"
          y2="658"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={isLightSurface ? "#E0652F" : "#FF8A4C"} />
          <stop offset="100%" stopColor={isLightSurface ? "#B84A1E" : "#E0652F"} />
        </linearGradient>

        <radialGradient id={defId("glow-rad")} cx="52%" cy="54%" r="50%">
          {isLightSurface ? (
            <>
              <stop offset="0%" stopColor="#50280A" stopOpacity="0.14" />
              <stop offset="60%" stopColor="#50280A" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#50280A" stopOpacity="0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FF8A4C" stopOpacity="0.34" />
              <stop offset="58%" stopColor="#E0652F" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E0652F" stopOpacity="0" />
            </>
          )}
        </radialGradient>

        <clipPath id={defId("gear-arc")}>
          <path d="M 652 550 L 796 452 A 176 176 0 1 1 502 664 Z" />
        </clipPath>

        <mask id={defId("swoosh-cut")}>
          <rect x="0" y="0" width="1000" height="1000" fill="white" />
          <path
            d="M 380 656 C 555 568, 728 455, 878 294"
            stroke="black"
            strokeWidth={isSimple ? 30 : 24}
            strokeLinecap="round"
          />
        </mask>

        {isMono && (
          <mask id={defId("mono-mark-cut")}>
            <rect x="0" y="0" width="1000" height="1000" fill="white" />
            <path
              d="M 380 656 C 555 568, 728 455, 878 294"
              stroke="black"
              strokeWidth="26"
              strokeLinecap="round"
            />
            <path
              d={V_FACET_PATH}
              stroke="black"
              strokeWidth="14"
              strokeLinejoin="round"
            />
          </mask>
        )}
      </defs>

      {/* #glow */}
      <g
        id={layerId("glow")}
        data-layer="glow"
        opacity={isMono ? 0 : undefined}
      >
        <ellipse
          cx="520"
          cy={isLightSurface ? 510 : 495}
          rx="340"
          ry="215"
          transform={`rotate(-28 520 ${isLightSurface ? 510 : 495})`}
          fill={`url(#${defId("glow-rad")})`}
        />
      </g>

      {/* #gear */}
      <g
        id={layerId("gear")}
        data-layer="gear"
        mask={`url(#${defId("swoosh-cut")})`}
        clipPath={`url(#${defId("gear-arc")})`}
        opacity={isMono ? 0.72 : undefined}
      >
        <g
          id={layerId("gear-rotor")}
          data-layer="gear-rotor"
          style={{ transformOrigin: "652px 550px" }}
        >
          <path
            d={gearPath}
            fill={isMono ? monoFill : `url(#${defId("gear")})`}
            fillRule="evenodd"
            stroke={isMono ? "none" : isLightSurface ? "#3A403C" : "#172221"}
            strokeWidth={isSimple ? 5 : 3.5}
            strokeLinejoin="round"
          />
          {!isMono && (
            <>
              <circle
                cx="652"
                cy="550"
                r={isSimple ? 82 : 88}
                fill="none"
                stroke={isLightSurface ? "#3A403C" : "#172221"}
                strokeWidth={isSimple ? 8.5 : 6.5}
                opacity="0.52"
              />
              {!isSimple && (
                <circle
                  cx="652"
                  cy="550"
                  r="83"
                  fill="none"
                  stroke="#F4F1EA"
                  strokeWidth="2"
                  opacity="0.6"
                />
              )}
              <circle
                cx="652"
                cy="550"
                r={isSimple ? 50 : 52}
                fill="none"
                stroke={isLightSurface ? "#E0652F" : "#FF8A4C"}
                strokeWidth={isSimple ? 4 : 2.6}
                opacity={isLightSurface ? 0.72 : 0.48}
              />
              {!isSimple && (
                <path
                  d={gearPath}
                  fill="none"
                  stroke={isLightSurface ? "#E0652F" : "#FF8A4C"}
                  strokeWidth="1.5"
                  opacity={isLightSurface ? 0.45 : 0.38}
                />
              )}
            </>
          )}
        </g>
      </g>

      {/* #mark */}
      <g
        id={layerId("mark")}
        data-layer="mark"
        mask={isMono ? `url(#${defId("mono-mark-cut")})` : `url(#${defId("swoosh-cut")})`}
      >
        <path
          data-layer="mark-upper"
          d={B_UPPER_PATH}
          fill={isMono ? monoFill : `url(#${defId("steel")})`}
          stroke={isMono ? "none" : isLightSurface ? "#121513" : "#172221"}
          strokeWidth={isSimple ? 4.8 : 3.8}
          strokeLinejoin="round"
        />
        {!isMono && !isSimple && (
          <path
            d="M 318 232 L 632 232 L 691 292 L 691 369"
            fill="none"
            stroke={isLightSurface ? "#F4F1EA" : "#FFFFFF"}
            strokeWidth="2.2"
            opacity="0.52"
          />
        )}
        <path
          data-layer="mark-lower"
          d={B_LOWER_PATH}
          fill={isMono ? monoFill : `url(#${defId("steel-lower")})`}
          stroke={isMono ? "none" : isLightSurface ? "#121513" : "#172221"}
          strokeWidth={isSimple ? 4.8 : 3.8}
          strokeLinejoin="round"
        />
        {!isMono && !isSimple && (
          <path
            d="M 399 479 L 399 638"
            fill="none"
            stroke={isLightSurface ? "#F4F1EA" : "#FFFFFF"}
            strokeWidth="2"
            opacity="0.38"
          />
        )}
        {animated && !isMono && (
          <g data-layer="mark-edges" opacity="0">
            <path
              d={B_UPPER_PATH}
              fill="none"
              stroke="#FF8A4C"
              strokeWidth="4.5"
              strokeLinejoin="round"
              pathLength={100}
            />
            <path
              d={B_LOWER_PATH}
              fill="none"
              stroke="#FF8A4C"
              strokeWidth="4.5"
              strokeLinejoin="round"
              pathLength={100}
            />
          </g>
        )}
      </g>

      {/* #circuit */}
      <g
        id={layerId("circuit")}
        data-layer="circuit"
        opacity={isMono ? 0.88 : undefined}
      >
        {isSimple ? (
          <>
            <path
              data-layer="circuit-trace"
              d="M 212 378 L 298 464 L 298 584 L 270 612"
              stroke={isLightSurface ? "#B84A1E" : "#E0652F"}
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <path
              data-layer="circuit-trace"
              d="M 262 290 L 262 365 L 348 451 L 348 594 L 314 628"
              stroke={isLightSurface ? "#E0652F" : "#FF8A4C"}
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <g
              data-layer="circuit-nodes"
              stroke={isLightSurface ? "#121513" : "#C6F24E"}
              strokeWidth={isLightSurface ? 7.5 : 8.5}
              fill={isLightSurface ? "#C6F24E" : "#0B0F0E"}
            >
              <circle data-layer="circuit-node" cx="204" cy="370" r={isLightSurface ? 18 : 17} />
              <circle data-layer="circuit-node" cx="262" cy="274" r={isLightSurface ? 18 : 17} />
              <circle data-layer="circuit-node" cx="262" cy="620" r={isLightSurface ? 17 : 16} />
            </g>
          </>
        ) : (
          <>
            <path
              data-layer="circuit-trace"
              d="M 205 390 L 296 481 L 296 577 L 273 600"
              stroke={isMono ? monoFill : `url(#${defId("circuit")})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <path
              data-layer="circuit-trace"
              d="M 230 328 L 230 385 L 330 485 L 330 604 L 297 637 L 297 646"
              stroke={isMono ? monoFill : `url(#${defId("circuit")})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <path
              data-layer="circuit-trace"
              d="M 287 280 L 287 364 L 364 441 L 364 592 L 332 624"
              stroke={isMono ? monoFill : `url(#${defId("circuit")})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <path
              data-layer="circuit-trace"
              d="M 332 325 L 332 344 L 348 360"
              stroke={isMono ? monoFill : `url(#${defId("circuit")})`}
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
            />
            <g
              data-layer="circuit-nodes"
              stroke={isMono ? monoFill : isLightSurface ? "#121513" : "#C6F24E"}
              strokeWidth={isMono ? 6 : isLightSurface ? 4.5 : 5.5}
              fill={isMono ? "none" : isLightSurface ? "#C6F24E" : "#0B0F0E"}
            >
              <circle data-layer="circuit-node" cx="196" cy="381" r={isLightSurface ? 12.5 : 11.5} />
              <circle data-layer="circuit-node" cx="230" cy="315" r={isLightSurface ? 12.5 : 11.5} />
              <circle data-layer="circuit-node" cx="287" cy="267" r={isLightSurface ? 12.5 : 11.5} />
              <circle data-layer="circuit-node" cx="332" cy="312" r={isLightSurface ? 12.5 : 11.5} />
              <circle data-layer="circuit-node" cx="266" cy="608" r={isLightSurface ? 12 : 11} />
              <circle data-layer="circuit-node" cx="297" cy="658" r={isLightSurface ? 12 : 11} />
            </g>
            {!isMono && isLightSurface && (
              <g fill="#121513">
                <circle cx="196" cy="381" r="4" />
                <circle cx="230" cy="315" r="4" />
                <circle cx="287" cy="267" r="4" />
                <circle cx="332" cy="312" r="4" />
                <circle cx="266" cy="608" r="3.8" />
                <circle cx="297" cy="658" r="3.8" />
              </g>
            )}
          </>
        )}
      </g>

      {/* #mark-facet */}
      <g id={layerId("mark-facet")} data-layer="mark-facet">
        <path
          d={V_FACET_PATH}
          fill={isMono ? monoFill : `url(#${defId("facet")})`}
          stroke={isMono ? "none" : isLightSurface ? "#121513" : "#172221"}
          strokeWidth={isSimple ? 4.2 : 3.1}
          strokeLinejoin="round"
          opacity={isMono ? 0.92 : undefined}
        />
        {!isMono && !isSimple && (
          <>
            <path
              d={V_FACET_SHADE_PATH}
              fill={`url(#${defId("facet-shade")})`}
              opacity="0.72"
            />
            <path
              d="M 344 359 L 401 359 L 475 438 L 549 359 L 610 359"
              fill="none"
              stroke="#FFD2B3"
              strokeWidth="2.2"
              opacity="0.62"
            />
          </>
        )}
      </g>

      {/* #orbit */}
      <g id={layerId("orbit")} data-layer="orbit">
        <path
          data-layer="orbit-main"
          d={ORBIT_MAIN_PATH}
          fill={isMono ? monoFill : `url(#${defId("orbit")})`}
        />
        {!isMono && !isSimple && (
          <>
            <path
              data-layer="orbit-highlight"
              d="M 140 704 C 190 738, 336 692, 535 574 C 722 464, 862 326, 892 232"
              stroke={isLightSurface ? "#FFE6D4" : "#FFD8BE"}
              strokeWidth="3.8"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              data-layer="orbit-arc"
              d="M 730 220 C 810 202, 864 206, 862 246 C 858 272, 840 295, 816 322 C 836 282, 840 246, 810 232 C 788 222, 760 222, 730 220 Z"
              fill={`url(#${defId("orbit")})`}
              opacity="0.92"
            />
            <path
              data-layer="orbit-arc"
              d="M 164 772 C 254 745, 342 710, 412 672"
              stroke={`url(#${defId("orbit")})`}
              strokeWidth="3.6"
              strokeLinecap="round"
              opacity="0.82"
            />
            <path
              data-layer="orbit-arc"
              d="M 678 264 C 756 218, 816 190, 866 176"
              stroke={`url(#${defId("orbit")})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.78"
            />
            <path
              data-layer="orbit-arc"
              d="M 704 468 C 774 416, 830 368, 872 324"
              stroke={`url(#${defId("orbit")})`}
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.72"
            />
          </>
        )}
        {isMono && (
          <path
            d="M 730 220 C 810 202, 864 206, 862 246 C 858 272, 840 295, 816 322 C 836 282, 840 246, 810 232 C 788 222, 760 222, 730 220 Z"
            fill={monoFill}
            opacity="0.85"
          />
        )}
        {animated && !isMono && (
          <path
            data-layer="orbit-sweep"
            d={ORBIT_SWEEP_PATH}
            fill="none"
            stroke={isLightSurface ? "#FF8A4C" : "#FFD6BA"}
            strokeWidth={isSimple ? 22 : 16}
            strokeLinecap="round"
            pathLength={100}
            opacity="0"
          />
        )}
      </g>
    </svg>
  );
}
