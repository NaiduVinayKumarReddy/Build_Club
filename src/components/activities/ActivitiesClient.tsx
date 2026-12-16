"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  Layers,
  Terminal,
  Users,
} from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { Badge } from "@/components/ui/Badge";
import type { ClubEvent, ClubProject } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

interface TrackItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  tools: string[];
  deliverable: string;
  image: string;
  progress: number;
  iconName: "grad" | "cpu" | "flask" | "layers" | "users" | "term";
}

const TRACKS: TrackItem[] = [
  {
    id: "clinics",
    code: "TRK-01",
    title: "Learning Clinics",
    subtitle: "Peer-Led Technical Foundations",
    description:
      "Hands-on workshops where senior student builders teach schematic capture, microcontroller bring-up, Linux tooling, and modern full-stack engineering directly at the bench.",
    tools: ["KiCad 8", "ESP-IDF", "TypeScript", "Git"],
    deliverable: "Working breadboard or deployed microservice per clinic",
    image: "/images/activity-clinics.webp",
    progress: 88,
    iconName: "grad",
  },
  {
    id: "cycles",
    code: "TRK-02",
    title: "Studio Build Cycles",
    subtitle: "Multi-Week Squad Prototypes",
    description:
      "Cross-branch teams commit to 4-to-6 week sprint cycles to design, machine, wire, and test real hardware and software systems from first sketch to campus demo.",
    tools: ["ROS2", "Fusion 360", "Next.js", "3D Printing"],
    deliverable: "Tested physical or software prototype in the Build Archive",
    image: "/images/activity-cycles.webp",
    progress: 94,
    iconName: "cpu",
  },
  {
    id: "challenges",
    code: "TRK-03",
    title: "Prototype Challenges",
    subtitle: "24-Hour Build Sprints & Jams",
    description:
      "Time-boxed hardware and code jams challenging student squads to move from problem statement to working live demonstration without relying on slide-only pitches.",
    tools: ["Oscilloscopes", "Benchtop PSUs", "LoRa", "React"],
    deliverable: "Live bench demonstration at Demo Floor",
    image: "/images/activity-challenges.webp",
    progress: 76,
    iconName: "flask",
  },
  {
    id: "openlabs",
    code: "TRK-04",
    title: "Open Lab Sessions",
    subtitle: "Unstructured Bench & Shader Hours",
    description:
      "Drop-in studio hours for soldering, calibrating sensors, experimenting with Three.js / GLSL shaders, and debugging thorny systems problems with peers.",
    tools: ["Three.js", "GLSL", "WebSerial", "Hot Air Rework"],
    deliverable: "Weekly experiment logs and lab bench notes",
    image: "/images/activity-openlab.webp",
    progress: 82,
    iconName: "layers",
  },
  {
    id: "collab",
    code: "TRK-05",
    title: "Collaborative Engineering",
    subtitle: "Cross-Department Squad Formation",
    description:
      "Pairing Mechanical, ECE, EEE, CSE, Civil, and IT students on the same workbench so mechanical assemblies, PCBs, and cloud telemetry evolve as one product.",
    tools: ["CAD Assemblies", "CAN/UART", "PostgreSQL", "MQTT"],
    deliverable: "Unified multidisciplinary system build",
    image: "/images/activity-collab.webp",
    progress: 90,
    iconName: "users",
  },
  {
    id: "demos",
    code: "TRK-06",
    title: "Technical Demonstrations",
    subtitle: "Build Log Reviews & Showcases",
    description:
      "Open studio critiques where builders walk through schematics, BOM costs, failed iterations, and live code before publishing to the Engineering Logbook.",
    tools: ["Architecture Reviews", "BOM Audits", "Technical Writing"],
    deliverable: "Published case study & open-source repository",
    image: "/images/activity-demos.webp",
    progress: 72,
    iconName: "term",
  },
];

function TrackIcon({ name }: { name: TrackItem["iconName"] }) {
  switch (name) {
    case "grad":
      return <GraduationCap className="h-5 w-5" />;
    case "cpu":
      return <Cpu className="h-5 w-5" />;
    case "flask":
      return <FlaskConical className="h-5 w-5" />;
    case "layers":
      return <Layers className="h-5 w-5" />;
    case "users":
      return <Users className="h-5 w-5" />;
    case "term":
      return <Terminal className="h-5 w-5" />;
  }
}

export function ActivitiesClient({
  projects,
  events,
}: {
  projects: ClubProject[];
  events: ClubEvent[];
}) {
  const { reduceEffects } = useCinematic();
  const [activeId, setActiveId] = useState<string>(TRACKS[0].id);
  const active = TRACKS.find((t) => t.id === activeId) ?? TRACKS[0];

  const reelRef = useRef<HTMLDivElement>(null);
  const dragInfo = useRef<{ down: boolean; startX: number; scrollLeft: number }>({
    down: false,
    startX: 0,
    scrollLeft: 0,
  });

  const scrollReel = (dir: -1 | 1) => {
    const el = reelRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-16">
      {/* Interactive Exhibition Console */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-2.5 lg:col-span-5">
          {TRACKS.map((track) => {
            const isSelected = track.id === active.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setActiveId(track.id)}
                className={cn(
                  "flex items-center justify-between gap-4 rounded-lg border p-4 text-left transition-all cursor-pointer",
                  isSelected
                    ? "glass-metal border-accent shadow-[0_12px_32px_-12px_rgba(224,101,47,0.38)]"
                    : "glass-metal-subtle hover:border-border-strong"
                )}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded border",
                      isSelected
                        ? "border-accent bg-accent text-obsidian"
                        : "border-border bg-surface-secondary text-accent-secondary"
                    )}
                  >
                    <TrackIcon name={track.iconName} />
                  </span>
                  <div>
                    <span className="font-mono text-[10px] tracking-widest text-text-muted">
                      {track.code}
                    </span>
                    <h2 className="font-display text-lg font-bold text-soft-white">
                      {track.title}
                    </h2>
                    <p className="text-xs text-titanium">{track.subtitle}</p>
                  </div>
                </div>
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    isSelected ? "text-accent-secondary" : "text-text-muted"
                  )}
                >
                  {isSelected ? "ACTIVE" : "→"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Track Cinema Exhibition Stage with Ken Burns & Copper Sweep */}
        <TiltCard className="flex flex-col justify-between lg:col-span-7" maxTilt={3.5}>
          <div className="relative h-72 overflow-hidden sm:h-96">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={reduceEffects ? false : { opacity: 0.25, scale: 1.07 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceEffects ? undefined : { opacity: 0.2 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="relative h-full w-full"
              >
                <CinematicImage
                  src={active.image}
                  alt={active.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className={cn(
                    "object-cover",
                    !reduceEffects && "transition-transform duration-[6000ms] ease-out hover:scale-105"
                  )}
                />
                {!reduceEffects && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: "-100%", opacity: 0.7 }}
                    animate={{ x: "140%", opacity: 0 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-y-0 w-1/2"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, rgba(255, 138, 76, 0.32), transparent)",
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/25 to-transparent" />
            <div className="absolute right-5 bottom-4 left-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <Badge variant="highlight">{active.code}</Badge>
                <h3 className="mt-2 font-display text-2xl font-bold text-soft-white sm:text-4xl">
                  {active.title}
                </h3>
              </div>
              <span className="font-mono text-xs text-accent-secondary tabular-nums">
                STUDIO ENGAGEMENT: {active.progress}%
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-5 p-6 sm:p-8">
            <p className="text-sm leading-relaxed text-titanium sm:text-base [text-wrap:pretty]">
              {active.description}
            </p>

            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase text-text-muted">
                <span>BENCH CADENCE &amp; COHORT OUTPUT</span>
                <span className="text-accent-secondary tabular-nums">{active.progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                <div
                  className="h-full bg-accent transition-all duration-500 shadow-[0_0_8px_#E0652F]"
                  style={{ width: `${active.progress}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  TOOLING &amp; STACK
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {active.tools.map((tool) => (
                    <Badge key={tool} variant="neutral">
                      {tool}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  OUTPUT DELIVERABLE
                </span>
                <p className="mt-1.5 text-sm font-medium text-soft-white">
                  {active.deliverable}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/events"
                className="anamorphic-btn inline-flex items-center gap-1.5 rounded bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-obsidian hover:bg-accent-hover"
              >
                <span>BROWSE RELATED SESSIONS</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/join"
                className="glass-metal-subtle inline-flex items-center gap-1.5 rounded px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-soft-white hover:border-accent-secondary"
              >
                <span>JOIN THIS TRACK</span>
              </Link>
            </div>
          </div>
        </TiltCard>
      </div>

      {/* CLEAN DRAGGABLE + SNAP HORIZONTAL FILM REEL (ZERO CLIPPED EDGES) */}
      <div className="glass-metal rounded-xl p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-accent-secondary">
            <span>WORKSHOP TRACK REEL</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollReel(-1)}
              aria-label="Scroll reel left"
              className="glass-metal-subtle rounded p-2 text-soft-white hover:border-accent cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollReel(1)}
              aria-label="Scroll reel right"
              className="glass-metal-subtle rounded p-2 text-soft-white hover:border-accent cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={reelRef}
          onPointerDown={(e) => {
            const el = reelRef.current;
            if (!el) return;
            dragInfo.current = {
              down: true,
              startX: e.clientX,
              scrollLeft: el.scrollLeft,
            };
          }}
          onPointerMove={(e) => {
            const el = reelRef.current;
            if (!dragInfo.current.down || !el) return;
            el.scrollLeft = dragInfo.current.scrollLeft - (e.clientX - dragInfo.current.startX);
          }}
          onPointerUp={() => {
            dragInfo.current.down = false;
          }}
          onPointerLeave={() => {
            dragInfo.current.down = false;
          }}
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 select-none"
        >
          {TRACKS.map((track) => {
            const isSelected = track.id === active.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setActiveId(track.id)}
                className={cn(
                  "group relative w-[290px] shrink-0 snap-start overflow-hidden rounded-lg border text-left transition-all cursor-pointer sm:w-[360px]",
                  isSelected
                    ? "border-accent shadow-[0_14px_34px_-12px_rgba(224,101,47,0.45)]"
                    : "border-border hover:border-accent-secondary"
                )}
              >
                <div className="relative h-48 overflow-hidden">
                  <CinematicImage
                    src={track.image}
                    alt={track.title}
                    fill
                    sizes="360px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/35 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <Badge variant={isSelected ? "accent" : "neutral"}>{track.code}</Badge>
                  </div>
                  <div className="absolute right-4 bottom-3 left-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-accent-secondary">
                      {track.subtitle}
                    </p>
                    <h3 className="font-display text-lg font-bold text-soft-white">
                      {track.title}
                    </h3>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Connected Projects & Sessions */}
      <div className="grid grid-cols-1 gap-6 border-t border-border pt-10 lg:grid-cols-2">
        <div className="glass-metal hud-corners rounded-lg p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="font-mono text-xs uppercase text-accent-secondary">
              ACTIVE PROJECT BUILDS
            </span>
            <Link href="/projects" className="font-mono text-xs text-accent hover:underline">
              VIEW ALL →
            </Link>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {projects.slice(0, 3).map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.slug}`}
                className="glass-metal-subtle flex items-center justify-between gap-3 rounded px-4 py-3 transition-colors hover:border-accent"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-soft-white">
                    {p.title}
                  </p>
                  <p className="truncate font-mono text-[11px] text-titanium">{p.category}</p>
                </div>
                <Badge variant="highlight">{p.status}</Badge>
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-metal hud-corners rounded-lg p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="font-mono text-xs uppercase text-accent-secondary">
              UPCOMING &amp; ONGOING SESSIONS
            </span>
            <Link href="/events" className="font-mono text-xs text-accent hover:underline">
              SCHEDULE →
            </Link>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {events.slice(0, 3).map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="glass-metal-subtle flex items-center justify-between gap-3 rounded px-4 py-3 transition-colors hover:border-accent-secondary"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-soft-white">
                    {ev.title}
                  </p>
                  <p className="truncate font-mono text-[11px] text-titanium">
                    {ev.category} · {ev.registered_count}/{ev.capacity} seats
                  </p>
                </div>
                <Badge variant={ev.registration_status === "open" ? "success" : "warning"}>
                  {ev.registration_status.replace("_", " ")}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
