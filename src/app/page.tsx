import fs from "node:fs";
import path from "node:path";
import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FlaskConical,
  Terminal,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { HammerStrikeHero } from "@/components/home/HammerStrikeHero";
import { AtelierMarqueeStrip } from "@/components/home/AtelierScrollStory";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ImageMaskReveal, Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import {
  getPublishedAnnouncements,
  getPublishedBlogPosts,
  getPublishedEvents,
  getPublishedGallery,
  getPublishedProjects,
  getPublishedTeam,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

const DISCIPLINES = [
  {
    code: "ACT // 01",
    title: "LEARN",
    description:
      "Discover practical engineering skills—embedded C++, KiCad PCB routing, Linux, CAD, and full-stack web architecture.",
    footer: "CLINICS · PEER MENTORSHIP",
    image: "/images/macro-soldering.webp",
    Icon: Terminal,
    accentColor: "text-accent-secondary",
  },
  {
    code: "ACT // 02",
    title: "BUILD",
    description:
      "Turn concepts into working prototypes—autonomous rovers, LoRa weather meshes, custom enclosures, and campus software.",
    footer: "HARDWARE · FIRMWARE · CODE",
    image: "/images/macro-esp32.webp",
    Icon: Cpu,
    accentColor: "text-accent",
  },
  {
    code: "ACT // 03",
    title: "EXPERIMENT",
    description:
      "Test, fail, improve and repeat. A safe studio bench to stress-test ideas, debug failures, and publish build logs.",
    footer: "R&D · SHADERS · SENSORS",
    image: "/images/activity-challenges.webp",
    Icon: FlaskConical,
    accentColor: "text-accent-secondary",
  },
  {
    code: "ACT // 04",
    title: "COLLABORATE",
    description:
      "Build with people from different branches—pairing CSE, ECE, EEE, Mechanical, Civil, and IT students on unified teams.",
    footer: "CROSS-BRANCH SQUADS",
    image: "/images/activity-collab.webp",
    Icon: Users,
    accentColor: "text-accent",
  },
];

export default async function HomePage() {
  const [events, projects, team, gallery, posts, announcements] = await Promise.all([
    getPublishedEvents(),
    getPublishedProjects(),
    getPublishedTeam(),
    getPublishedGallery(),
    getPublishedBlogPosts(),
    getPublishedAnnouncements(),
  ]);

  const hasReferenceHammer = fs.existsSync(
    path.join(process.cwd(), "public", "reference", "hammer.png")
  );

  const featuredEvent = events.find((e) => e.featured) ?? events[0] ?? null;
  const flagshipProject = projects.find((p) => p.featured) ?? projects[0] ?? null;
  const secondaryProjects = projects
    .filter((p) => p.id !== flagshipProject?.id)
    .slice(0, 2);
  const previewTeam = team.slice(0, 4);
  const previewGallery = gallery.slice(0, 3);
  const latestPosts = posts.slice(0, 2);
  const latestNotice = announcements[0] ?? null;

  const openEventsCount = events.filter(
    (e) => e.registration_status === "open" || e.registration_status === "closing_soon"
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        {/* ACT I // THE HAMMER STRIKE OPENING SCENE */}
        <HammerStrikeHero
          openEventsCount={openEventsCount}
          projectsCount={projects.length}
          hasReferenceHammer={hasReferenceHammer}
        />

        {/* WARM CONCRETE EDITORIAL MANIFESTO STRIP */}
        <AtelierMarqueeStrip />

        {/* ACT II // WHAT WE DO — FOUR UNIFIED CINEMATIC MACRO DISCIPLINES */}
        <section className="cv-auto relative z-10 border-b border-border bg-obsidian py-16 lg:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-12 px-4 sm:px-6 lg:px-8">
            <Reveal className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
                  SCENE 02 {"//"} WHAT WE DO
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold leading-[1.04] tracking-tight text-soft-white sm:text-5xl">
                  Four disciplines inside one student fabrication studio.
                </h2>
              </div>
              <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end lg:text-right">
                <p className="text-sm leading-relaxed text-titanium sm:text-base">
                  From peer-led soldering clinics to full-stack telemetry systems, every track
                  exists to move ideas off the whiteboard and onto the test bench.
                </p>
                <Link
                  href="/activities"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary hover:text-accent"
                >
                  <span>Inspect full activity reel</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              {DISCIPLINES.map((item, idx) => {
                const Icon = item.Icon;
                return (
                  <Reveal
                    key={item.code}
                    delay={idx * 0.07}
                    className={idx % 2 === 1 ? "lg:translate-y-4" : undefined}
                  >
                    <TiltCard className="group relative flex h-full min-h-[290px] flex-col justify-between p-6">
                      {/* Macro Engineering Image Layer with Directional Depth Scrim */}
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                        <CinematicImage
                          src={item.image}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 100vw, 25vw"
                          className="object-cover opacity-30 transition-transform duration-700 group-hover:scale-110"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(180deg, rgba(11,15,14,0.72) 0%, rgba(11,15,14,0.88) 55%, rgba(11,15,14,0.96) 100%)",
                          }}
                        />
                      </div>

                      <div className="relative z-10 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className={`font-mono text-[11px] ${item.accentColor}`}>
                            {item.code}
                          </span>
                          <Icon
                            className={`h-5 w-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.accentColor}`}
                            aria-hidden="true"
                          />
                        </div>
                        <h3 className="font-display text-2xl font-bold tracking-tight text-soft-white">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-titanium">
                          {item.description}
                        </p>
                      </div>
                      <div className="relative z-10 border-t border-border pt-3 font-mono text-[10px] uppercase tracking-wider text-text-muted">
                        {item.footer}
                      </div>
                    </TiltCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACT III // FEATURED ENGINEERING PROTOTYPES */}
        <section className="cv-auto relative z-10 border-b border-border bg-surface-secondary/75 py-16 lg:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
                  SCENE 03 {"//"} BUILD ARCHIVE
                </span>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-soft-white sm:text-5xl">
                  Featured Engineering Prototypes
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent hover:text-accent-hover"
              >
                <span>Open complete archive</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {flagshipProject && (
                <Link
                  href={`/projects/${flagshipProject.slug}`}
                  data-cursor="VIEW"
                  className="group lg:col-span-7"
                >
                  <TiltCard className="flex h-full flex-col justify-between">
                    <ImageMaskReveal className="relative h-72 overflow-hidden sm:h-[390px]">
                      <CinematicImage
                        src={flagshipProject.cover_image}
                        alt={flagshipProject.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 58vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent" />
                      <div className="absolute top-4 left-4">
                        <Badge variant="highlight">PRJ {"//"} 01 · {flagshipProject.status}</Badge>
                      </div>
                    </ImageMaskReveal>
                    <div className="flex flex-col gap-3 p-6 sm:p-8">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                          {flagshipProject.category}
                        </span>
                        <ArrowUpRight
                          className="h-4 w-4 text-titanium transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="font-display text-2xl font-bold text-soft-white sm:text-3xl">
                        {flagshipProject.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-titanium">
                        {flagshipProject.tagline}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {flagshipProject.technologies.map((tech) => (
                          <Badge key={tech} variant="neutral">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </TiltCard>
                </Link>
              )}

              <div className="flex flex-col gap-6 lg:col-span-5">
                {secondaryProjects.map((project, idx) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    data-cursor="VIEW"
                    className="group flex-1"
                  >
                    <TiltCard className="flex h-full flex-col">
                      <div className="relative h-48 overflow-hidden">
                        <CinematicImage
                          src={project.cover_image}
                          alt={project.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 42vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />
                        <div className="absolute top-3 left-3">
                          <Badge variant="secondary">PRJ {"//"} 0{idx + 2}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col justify-between gap-2 p-5">
                        <div>
                          <span className="font-mono text-[11px] uppercase tracking-wider text-accent-secondary">
                            {project.category}
                          </span>
                          <h3 className="mt-1 font-display text-xl font-bold text-soft-white transition-colors group-hover:text-accent">
                            {project.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-titanium">
                            {project.tagline}
                          </p>
                        </div>
                        <span className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-accent-secondary">
                          Inspect engineering specs →
                        </span>
                      </div>
                    </TiltCard>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ACT IV // EVENT CONTROL ROOM PREVIEW */}
        {featuredEvent && (
          <section className="cv-auto relative z-10 border-b border-border bg-obsidian py-16 lg:py-24">
            <Reveal className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
                    SCENE 04 {"//"} EVENTS CONTROL ROOM
                  </span>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-soft-white sm:text-5xl">
                    Next on the Build Floor
                  </h2>
                </div>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary hover:text-accent"
                >
                  <span>Browse all {events.length} sessions</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <TiltCard className="grid grid-cols-1 lg:grid-cols-12" maxTilt={3}>
                <div className="relative min-h-[280px] overflow-hidden lg:col-span-6 lg:min-h-[410px]">
                  <CinematicImage
                    src={featuredEvent.cover_image}
                    alt={featuredEvent.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-obsidian/55 via-transparent to-obsidian/30" />
                  <div className="absolute top-4 left-4 flex gap-2">
                    <Badge variant="accent">EVT {"//"} 01</Badge>
                    <Badge
                      variant={
                        featuredEvent.registration_status === "open"
                          ? "success"
                          : featuredEvent.registration_status === "closing_soon"
                          ? "warning"
                          : "error"
                      }
                    >
                      {featuredEvent.registration_status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-6 p-6 sm:p-10 lg:col-span-6">
                  <div className="flex flex-col gap-4">
                    <span className="font-mono text-xs text-titanium">
                      {featuredEvent.event_date_label} · {featuredEvent.category.toUpperCase()}
                    </span>
                    <h3 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-4xl">
                      {featuredEvent.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-titanium sm:text-base">
                      {featuredEvent.summary}
                    </p>

                    <div className="glass-metal-subtle rounded p-4">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-titanium">BENCH CAPACITY TELEMETRY</span>
                        <span className="text-accent-secondary tabular-nums">
                          {featuredEvent.registered_count} / {featuredEvent.capacity} SEATS
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                        <div
                          className="h-full bg-accent-secondary shadow-[0_0_8px_#C6F24E]"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (featuredEvent.registered_count /
                                  Math.max(1, featuredEvent.capacity)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                      <div>
                        <span className="block font-mono text-[10px] uppercase text-text-muted">
                          VENUE
                        </span>
                        <span className="text-sm font-medium text-soft-white">
                          {featuredEvent.venue}
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] uppercase text-text-muted">
                          ELIGIBILITY
                        </span>
                        <span className="text-sm font-medium text-soft-white">
                          {featuredEvent.eligibility}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/events/${featuredEvent.slug}#register`}
                      className="anamorphic-btn inline-flex items-center justify-center rounded bg-accent px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-obsidian hover:bg-accent-hover"
                    >
                      RESERVE BENCH SLOT
                    </Link>
                    <Link
                      href={`/events/${featuredEvent.slug}`}
                      className="glass-metal-subtle inline-flex items-center justify-center rounded px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-soft-white hover:border-accent-secondary"
                    >
                      INSPECT SCHEDULE
                    </Link>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          </section>
        )}

        {/* ACT V // OPEN LAB FLOOR, THE CAST & LOGBOOK */}
        <section className="cv-auto relative z-10 border-b border-border bg-surface-secondary/60 py-16 lg:py-24">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <Reveal className="lg:col-span-5">
              <TiltCard className="flex h-full flex-col justify-between gap-6 p-6">
                <div className="flex flex-col gap-4">
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
                    SCENE 05 {"//"} THE MAKERS&apos; BENCH
                  </span>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl">
                    Hardware benches, open fabrication rigs, and student-led peer sprints.
                  </h2>
                  <p className="text-sm leading-relaxed text-titanium">
                    Open to learners and makers across every engineering discipline in
                    Bhimavaram—bridging classroom theory with soldering irons, CAD benches, and
                    production deployments.
                  </p>
                </div>

                <div className="relative h-56 overflow-hidden rounded border border-border">
                  <CinematicImage
                    src="/images/campus-studio.webp"
                    alt="Students collaborating inside the engineering studio"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </TiltCard>
            </Reveal>

            <div className="flex flex-col gap-6 lg:col-span-7">
              <Reveal className="glass-metal hud-corners rounded-lg p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-accent-secondary">
                      SCENE 06 {"//"} THE CAST
                    </span>
                    <h3 className="font-display text-xl font-bold text-soft-white">
                      Coordinators &amp; Working Group Leads
                    </h3>
                  </div>
                  <Link
                    href="/team"
                    className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                  >
                    ENTER CAST CAROUSEL →
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {previewTeam.map((m) => (
                    <div
                      key={m.id}
                      className="glass-metal-subtle flex items-center justify-between gap-3 rounded px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-soft-white">
                          {m.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-titanium">{m.role}</p>
                      </div>
                      <Badge variant="neutral">{m.branch || "MEMBER"}</Badge>
                    </div>
                  ))}
                </div>
              </Reveal>

              <Reveal delay={0.08} className="glass-metal hud-corners rounded-lg p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-accent-secondary">
                      SCENE 07 {"//"} VISUAL ARCHIVE
                    </span>
                    <h3 className="font-display text-xl font-bold text-soft-white">
                      Inside the Workshop
                    </h3>
                  </div>
                  <Link
                    href="/gallery"
                    className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                  >
                    OPEN CONTACT SHEET →
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  {previewGallery.map((g) => (
                    <Link
                      key={g.id}
                      href="/gallery"
                      data-cursor="VIEW"
                      className="group relative h-28 overflow-hidden rounded border border-border sm:h-32"
                    >
                      <CinematicImage
                        src={g.media_url}
                        alt={g.title}
                        fill
                        sizes="240px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                  ))}
                </div>
              </Reveal>

              <Reveal delay={0.12} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="glass-metal-subtle rounded-lg p-5">
                  <span className="font-mono text-[10px] uppercase text-accent">
                    SCENE 08 {"//"} JOURNAL LOGBOOK
                  </span>
                  <div className="mt-3 flex flex-col gap-3">
                    {latestPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/journal/${post.slug}`}
                        className="group flex flex-col gap-0.5 border-b border-border pb-2.5 last:border-b-0 last:pb-0"
                      >
                        <span className="font-mono text-[10px] text-text-muted">
                          {post.category} · {post.reading_time_minutes} MIN READ
                        </span>
                        <span className="font-display text-sm font-bold text-soft-white group-hover:text-accent">
                          {post.title}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="glass-metal-subtle flex flex-col justify-between rounded-lg p-5">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-accent-secondary">
                      SCENE 09 {"//"} LIVE NOTICE BOARD
                    </span>
                    {latestNotice && (
                      <div className="mt-3">
                        <Badge variant="highlight">{latestNotice.category}</Badge>
                        <h4 className="mt-2 font-display text-base font-bold text-soft-white">
                          {latestNotice.title}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-titanium">
                          {latestNotice.summary}
                        </p>
                      </div>
                    )}
                  </div>
                  <Link
                    href="/announcements"
                    className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-accent-secondary hover:text-accent"
                  >
                    <span>All studio notices</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
