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
import { RoboticsHero } from "@/components/home/hero/RoboticsHero";
import { AtelierMarqueeStrip } from "@/components/home/AtelierScrollStory";
import { HomeMotionChoreography } from "@/components/home/HomeMotionChoreography";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { FacultyCoordinators } from "@/components/team/FacultyCoordinators";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { Badge } from "@/components/ui/Badge";
import {
  getClubSettings,
  getPublishedAnnouncements,
  getPublishedEvents,
  getPublishedGallery,
  getPublishedProjects,
  getPublishedTeam,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

const DISCIPLINES = [
  {
    code: "Smart Devices & Coding",
    title: "Learn",
    description:
      "Start with beginner-friendly workshops—make circuit boards, code small microcontrollers like ESP32, and build websites.",
    footer: "Workshops & Mentors",
    image: "/images/workshop/backdrop-iot-desk.webp",
    Icon: Terminal,
    accentColor: "text-accent-secondary",
  },
  {
    code: "Robotics & Motors",
    title: "Build",
    description:
      "Turn ideas into working projects—moving rovers, motor-driven arms, wireless weather sensors, and 3D-printed cases.",
    footer: "Hardware & Software",
    image: "/images/workshop/backdrop-robot-servo.webp",
    Icon: Cpu,
    accentColor: "text-accent-text",
  },
  {
    code: "3D Printing & Testing",
    title: "Experiment",
    description:
      "Test your ideas, find what breaks, and improve it using 3D printers, laser cutters, and electronics test scopes.",
    footer: "Testing & Making",
    image: "/images/workshop/backdrop-cnc-printer.webp",
    Icon: FlaskConical,
    accentColor: "text-accent-secondary",
  },
  {
    code: "Team Projects",
    title: "Collaborate",
    description:
      "Team up with students from every branch—pairing computer, electronics, mechanical, and civil students on shared builds.",
    footer: "All Branches Welcome",
    image: "/images/workshop/backdrop-drone-pcb.webp",
    Icon: Users,
    accentColor: "text-accent-text",
  },
];

function CircuitDividerSvg() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 18"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -top-[9px] right-0 left-0 z-20 h-[18px] w-full"
    >
      <path
        d="M 0 9 H 310 L 328 2 H 580 L 598 15 H 910 L 926 9 H 1200"
        fill="none"
        stroke="rgba(224,101,47,0.48)"
        strokeWidth="1.2"
        pathLength="100"
        data-circuit-draw
      />
      <circle cx="328" cy="2" r="2.2" fill="var(--accent-secondary)" />
      <circle cx="598" cy="15" r="2.2" fill="var(--accent)" />
      <circle cx="926" cy="9" r="2.2" fill="var(--accent-secondary)" />
    </svg>
  );
}

export default async function HomePage() {
  const [settings, cmsComponents] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("home"),
  ]);
  const sections = resolveSectionVisibility(settings);

  const [events, projects, team, gallery, announcements] = await Promise.all([
    sections.events ? getPublishedEvents() : Promise.resolve([]),
    sections.projects ? getPublishedProjects() : Promise.resolve([]),
    sections.team || sections.mentors ? getPublishedTeam() : Promise.resolve([]),
    sections.gallery ? getPublishedGallery() : Promise.resolve([]),
    sections.announcements ? getPublishedAnnouncements() : Promise.resolve([]),
  ]);

  const featuredEvent = events.find((e) => e.featured) ?? events[0] ?? null;
  const flagshipProject = projects.find((p) => p.featured) ?? projects[0] ?? null;
  const secondaryProjects = projects
    .filter((p) => p.id !== flagshipProject?.id)
    .slice(0, 2);
  const facultyMembers = team.filter((m) => m.group_type === "faculty");
  const studentMembers = team.filter((m) => m.group_type !== "faculty");
  const previewTeam = studentMembers.slice(0, 4);
  const previewGallery = gallery.slice(0, 3);
  const latestNotice = announcements[0] ?? null;
  const showMobileStats = sections.team || sections.activities;
  const hasCommunityRightColumn =
    (sections.mentors && facultyMembers.length > 0) ||
    (sections.team && previewTeam.length > 0) ||
    (sections.gallery && previewGallery.length > 0) ||
    (sections.announcements && Boolean(latestNotice));
  const hasPendingSections =
    !sections.activities ||
    !sections.projects ||
    !sections.events ||
    !sections.mentors ||
    !sections.team ||
    !sections.gallery ||
    !sections.announcements;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* ROBOTICS + IoT HERO */}
        {sections.hero && <RoboticsHero />}

        <HomeMotionChoreography>
          {/* DARK CINEMATIC MANIFESTO STRIP */}
          {sections.marquee && <AtelierMarqueeStrip />}

          <CmsSlotRenderer components={cmsComponents} slot="top" />

          {/* SIMPLE COMMUNITY STATS STRIP (MOBILE, shown only when verified metrics are ready) */}
          {showMobileStats && (
            <div className="border-b border-border bg-surface-secondary py-3.5 lg:hidden">
              <div className="mx-auto grid max-w-[1360px] grid-cols-3 divide-x divide-border px-4 text-center font-mono">
                <div className="px-2">
                  <span className="block text-xs text-text-secondary">
                    Members
                  </span>
                  <span
                    data-countup="50"
                    className="text-lg font-bold tabular-nums text-accent-secondary"
                  >
                    50
                  </span>
                </div>
                <div className="px-2">
                  <span className="block text-xs text-text-secondary">
                    Build Teams
                  </span>
                  <span
                    data-countup="6"
                    className="text-lg font-bold tabular-nums text-accent-text"
                  >
                    6
                  </span>
                </div>
                <div className="px-2">
                  <span className="block text-xs text-text-secondary">
                    Tracks
                  </span>
                  <span
                    data-countup="4"
                    className="text-lg font-bold tabular-nums text-text-primary"
                  >
                    4
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SINGLE PRE-LAUNCH OVERVIEW WHEN ANY SHOWCASE SECTION IS STILL BEING PREPARED */}
          {hasPendingSections && sections.join_banner && (
            <section
              data-section-id="building-toward"
              className="relative z-10 border-b border-border bg-obsidian py-[clamp(20px,4vw,38px)]"
            >
              <div data-home-divider className="bc-home-divider absolute top-0 right-0 left-0" />
              <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
                <TiltCard className="p-5 sm:p-7">
                  <div className="grid grid-cols-1 items-end gap-5 lg:grid-cols-12">
                    <div className="flex flex-col gap-2.5 lg:col-span-8">
                      <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
                        OPEN TO ALL STUDENTS
                      </span>
                      <h2 className="font-display text-[clamp(26px,3.6vw,46px)] font-bold leading-[1.06] tracking-tight text-soft-white [text-wrap:balance]">
                        What we build together
                      </h2>
                      <p className="max-w-2xl text-[clamp(15px,1.1vw,17px)] leading-relaxed text-titanium [text-wrap:pretty]">
                        Build Club brings Vishnu Institute of Technology students from every branch
                        together to turn curiosity into real hardware, software, robotics, and tech
                        projects.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {[
                          "Robots & Hardware",
                          "Sensors & Electronics",
                          "Software & AI",
                          "3D & Product Design",
                          "Hands-On Tech",
                        ].map((track) => (
                          <span
                            key={track}
                            className="rounded border border-border bg-surface-secondary px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-text-secondary"
                          >
                            {track}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex lg:col-span-4 lg:justify-end">
                      <Link
                        href="/join"
                        className="anamorphic-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded bg-accent px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-on-accent hover:bg-accent-hover"
                      >
                        <span>Join Build Club</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </TiltCard>
              </div>
            </section>
          )}

          {/* WHAT WE DO */}
          {sections.activities && sections.disciplines && (
            <section
              data-section-id="disciplines"
            className="relative z-10 border-b border-border bg-obsidian py-[clamp(28px,6vw,52px)] lg:py-[clamp(44px,5.5vw,68px)]"
          >
            <div
              aria-hidden="true"
              className="pcb-trace-backdrop pointer-events-none absolute inset-0 opacity-35 dark:opacity-20"
            />
            <div data-home-divider className="bc-home-divider absolute top-0 right-0 left-0" />
            <CircuitDividerSvg />

            <div className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-7 px-[clamp(16px,4vw,48px)]">
              <div
                data-home-heading
                className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end lg:gap-6"
              >
                <div className="lg:col-span-7">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
                    What We Do
                  </span>
                  <h2 className="mt-2 font-display text-[clamp(30px,4.5vw,64px)] font-bold leading-[1.04] tracking-tight text-soft-white [text-wrap:balance]">
                    Four ways we learn and build together.
                  </h2>
                </div>
                <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end lg:text-right">
                  <p className="text-[clamp(15px,1.15vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
                    From beginner soldering sessions to complete hardware and software builds,
                    every activity helps you turn ideas into real working projects.
                  </p>
                  <Link
                    href="/activities"
                    className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary hover:text-accent"
                  >
                    <span>Explore all activities</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div
                data-home-stagger
                className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 lg:pb-4"
              >
                  {DISCIPLINES.map((item, idx) => {
                    const Icon = item.Icon;
                    return (
                      <div
                        key={item.title}
                        data-home-card
                        className={idx % 2 === 1 ? "lg:translate-y-4" : undefined}
                      >
                        <TiltCard className="group relative flex h-full min-h-[215px] flex-col justify-between p-4 sm:min-h-[265px] sm:p-6">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                          >
                            <div data-home-parallax className="bc-home-parallax-img absolute -inset-4">
                              <CinematicImage
                                src={item.image}
                                alt=""
                                fill
                                loading="eager"
                                sizes="(max-width: 768px) 100vw, 25vw"
                                className="object-cover opacity-22 transition-transform duration-700 group-hover:scale-110 dark:opacity-50"
                              />
                            </div>
                            <div
                              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(251,249,244,0.82)_0%,rgba(251,249,244,0.92)_50%,rgba(251,249,244,0.98)_100%)] dark:bg-[linear-gradient(180deg,rgba(11,15,14,0.62)_0%,rgba(11,15,14,0.82)_55%,rgba(11,15,14,0.95)_100%)]"
                            />
                          </div>

                          <div className="relative z-10 flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`font-mono text-xs font-semibold ${item.accentColor}`}>
                                {item.code}
                              </span>
                              <Icon
                                className={`h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${item.accentColor}`}
                                aria-hidden="true"
                              />
                            </div>
                            <h3 className="font-display text-2xl font-bold tracking-tight text-soft-white">
                              {item.title}
                            </h3>
                            <p className="text-[15px] leading-relaxed text-titanium [text-wrap:pretty]">
                              {item.description}
                            </p>
                          </div>
                          <div className="relative z-10 border-t border-border pt-3 font-mono text-xs font-medium text-text-muted">
                            {item.footer}
                          </div>
                        </TiltCard>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* FEATURED STUDENT PROJECTS */}
          {sections.projects && flagshipProject && (
            <section
              data-section-id="projects"
            className="relative z-10 border-b border-border bg-surface-secondary/75 py-[clamp(28px,6vw,52px)] lg:py-[clamp(44px,5.5vw,68px)]"
          >
            <div data-home-divider className="bc-home-divider absolute top-0 right-0 left-0" />
            <CircuitDividerSvg />

            <div className="mx-auto flex max-w-[1360px] flex-col gap-7 px-[clamp(16px,4vw,48px)]">
              <div
                data-home-heading
                className="flex flex-wrap items-end justify-between gap-4"
              >
                <div>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
                    Our Projects
                  </span>
                  <h2 className="mt-2 font-display text-[clamp(30px,4.5vw,64px)] font-bold tracking-tight text-soft-white [text-wrap:balance]">
                    Featured Student Projects
                  </h2>
                </div>
                <Link
                  href="/projects"
                  className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-text hover:text-accent"
                >
                  <span>View all projects</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {flagshipProject && (
                <div data-home-stagger className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <Link
                    href={`/projects/${flagshipProject.slug}`}
                    data-cursor="VIEW"
                    data-home-card
                    className="group lg:col-span-7"
                  >
                    <TiltCard className="flex h-full flex-col">
                      <div
                        data-blueprint-wipe
                        className="relative h-64 shrink-0 overflow-hidden sm:h-[380px]"
                      >
                        <div data-home-parallax className="bc-home-parallax-img absolute -inset-4">
                          <CinematicImage
                            src={flagshipProject.cover_image}
                            alt={flagshipProject.title}
                            fill
                            loading="eager"
                            sizes="(max-width: 1024px) 100vw, 58vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                          />
                        </div>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface/75 via-transparent to-transparent" />
                        <div className="absolute top-4 left-4 z-10">
                          <Badge variant="highlight">{flagshipProject.status}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3 p-5 sm:p-8">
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
                        <p className="text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                          {flagshipProject.tagline}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {flagshipProject.technologies.map((tech) => (
                            <Badge key={tech} variant="neutral">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </TiltCard>
                  </Link>

                  <div className="flex flex-col gap-6 lg:col-span-5">
                    {secondaryProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.slug}`}
                        data-cursor="VIEW"
                        data-home-card
                        className="group flex-1"
                      >
                        <TiltCard className="flex h-full flex-col">
                          <div data-blueprint-wipe className="relative h-44 overflow-hidden sm:h-48">
                            <div data-home-parallax className="bc-home-parallax-img absolute -inset-4">
                              <CinematicImage
                                src={project.cover_image}
                                alt={project.title}
                                fill
                                loading="eager"
                                sizes="(max-width: 1024px) 100vw, 42vw"
                                className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                              />
                            </div>
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface/70 via-transparent to-transparent" />
                            <div className="absolute top-3 left-3 z-10">
                              <Badge variant="secondary">{project.status}</Badge>
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col justify-between gap-2 p-5">
                            <div>
                              <span className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                                {project.category}
                              </span>
                              <h3 className="mt-1 font-display text-xl font-bold text-soft-white transition-colors group-hover:text-accent">
                                {project.title}
                              </h3>
                              <p className="mt-1.5 text-sm leading-relaxed text-titanium">
                                {project.tagline}
                              </p>
                            </div>
                            <span className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-accent-secondary">
                              View Project Details →
                            </span>
                          </div>
                        </TiltCard>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            </section>
          )}

          <CmsSlotRenderer components={cmsComponents} slot="middle" />

          {/* UPCOMING EVENTS */}
          {sections.events && featuredEvent && (
            <section
              data-section-id="events"
            className="relative z-10 border-b border-border bg-obsidian py-[clamp(28px,6vw,52px)] lg:py-[clamp(44px,5.5vw,68px)]"
          >
            <div data-home-divider className="bc-home-divider absolute top-0 right-0 left-0" />
            <CircuitDividerSvg />

            <div className="mx-auto flex max-w-[1360px] flex-col gap-7 px-[clamp(16px,4vw,48px)]">
              <div
                data-home-heading
                className="flex flex-wrap items-end justify-between gap-4"
              >
                <div>
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
                    Events
                  </span>
                  <h2 className="mt-2 font-display text-[clamp(30px,4.5vw,64px)] font-bold tracking-tight text-soft-white [text-wrap:balance]">
                    Upcoming Events
                  </h2>
                </div>
                <Link
                  href="/events"
                  className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary hover:text-accent"
                >
                  <span>View all events</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div data-home-stagger>
                <div data-home-card>
                  <TiltCard className="grid grid-cols-1 lg:grid-cols-12" maxTilt={3}>
                      <div
                        data-blueprint-wipe
                        className="relative min-h-[240px] overflow-hidden lg:col-span-6 lg:min-h-[400px]"
                      >
                        <div data-home-parallax className="bc-home-parallax-img absolute -inset-4">
                          <CinematicImage
                            src={featuredEvent.cover_image}
                            alt={featuredEvent.title}
                            fill
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-cover"
                          />
                        </div>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface/40 via-transparent to-surface/20 dark:from-obsidian/55 dark:to-obsidian/30" />
                        <div className="absolute top-4 left-4 z-10 flex gap-2">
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

                      <div className="flex flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-8 lg:col-span-6">
                        <div className="flex flex-col gap-3.5">
                          <span className="font-mono text-xs text-titanium">
                            {featuredEvent.category.toUpperCase()}
                          </span>
                          <h3 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-4xl">
                            {featuredEvent.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-titanium sm:text-base [text-wrap:pretty]">
                            {featuredEvent.summary}
                          </p>

                          <div className="glass-metal-subtle rounded p-4">
                            <div className="flex items-center justify-between font-mono text-xs">
                              <span className="text-titanium">Available Seats</span>
                              <span className="text-accent-secondary tabular-nums">
                                <span data-countup={String(featuredEvent.registered_count)}>
                                  {featuredEvent.registered_count}
                                </span>{" "}
                                / {featuredEvent.capacity} seats
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                              <div
                                className="h-full bg-accent-secondary dark:shadow-[0_0_8px_#C6F24E]"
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

                          <div className="grid grid-cols-1 gap-3 border-t border-border pt-3.5 sm:grid-cols-2 sm:gap-4">
                            <div>
                              <span className="block font-mono text-xs uppercase text-text-muted">
                                Venue
                              </span>
                              <span className="text-sm font-medium text-soft-white">
                                {featuredEvent.venue}
                              </span>
                            </div>
                            <div>
                              <span className="block font-mono text-xs uppercase text-text-muted">
                                Who Can Join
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
                            className="anamorphic-btn inline-flex items-center justify-center rounded bg-accent px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-on-accent hover:bg-accent-hover sm:px-6"
                          >
                            REGISTER NOW
                          </Link>
                          <Link
                            href={`/events/${featuredEvent.slug}`}
                            className="glass-metal-subtle inline-flex items-center justify-center rounded px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-soft-white hover:border-accent-secondary sm:px-6"
                          >
                            VIEW DETAILS
                          </Link>
                        </div>
                      </div>
                    </TiltCard>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* WORKSHOP, FACULTY, TEAM, GALLERY & ANNOUNCEMENTS PREVIEW */}
          {sections.workshop_showcase && (
          <section
            data-section-id="workshop"
            className="relative z-10 border-b border-border bg-surface-secondary/60 py-[clamp(24px,3.6vw,44px)]"
          >
            <div data-home-divider className="bc-home-divider absolute top-0 right-0 left-0" />
            <CircuitDividerSvg />

            <div
              data-home-stagger
              className="mx-auto grid max-w-[1360px] grid-cols-1 items-stretch gap-6 px-[clamp(16px,4vw,48px)] lg:grid-cols-12"
            >
              <div
                data-home-card
                className={hasCommunityRightColumn ? "flex lg:col-span-5" : "flex lg:col-span-12"}
              >
                <TiltCard
                  className={
                    hasCommunityRightColumn
                      ? "flex flex-1 flex-col gap-5 p-5 sm:p-6"
                      : "grid flex-1 grid-cols-1 items-center gap-6 p-5 sm:p-8 lg:grid-cols-12"
                  }
                >
                  <div
                    className={
                      hasCommunityRightColumn
                        ? "flex flex-col gap-3"
                        : "flex flex-col gap-3 lg:col-span-6"
                    }
                  >
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
                      Our Workshop
                    </span>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white sm:text-3xl [text-wrap:balance]">
                      Shared workbenches, tools, and student-led build sessions.
                    </h2>
                    <p className="text-[15px] leading-relaxed text-titanium [text-wrap:pretty]">
                      Open to students from every branch—turning classroom ideas into real
                      software and hardware using soldering stations, 3D design tools, and sensors.
                    </p>
                  </div>

                  <div
                    data-blueprint-wipe
                    className={
                      hasCommunityRightColumn
                        ? "relative min-h-[240px] flex-1 overflow-hidden rounded border border-border sm:min-h-[280px]"
                        : "relative min-h-[240px] overflow-hidden rounded border border-border sm:min-h-[300px] lg:col-span-6"
                    }
                  >
                    <div data-home-parallax className="bc-home-parallax-img absolute -inset-3">
                      <CinematicImage
                        src="/images/campus-studio.webp"
                        alt="Students working together inside the workshop"
                        fill
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/85 via-background/15 to-transparent"
                    />
                    <div className="relative z-10 flex h-full items-end p-3.5 sm:p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {["Soldering stations", "3D design", "Sensors"].map((tag) => (
                          <span
                            key={tag}
                            className="rounded border border-border-strong bg-surface/90 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-text-primary backdrop-blur-xs"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </TiltCard>
              </div>

              {hasCommunityRightColumn && (
                <div className="flex flex-col gap-6 lg:col-span-7">
                  {((sections.mentors && facultyMembers.length > 0) ||
                    (sections.team && previewTeam.length > 0)) && (
                    <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                      {sections.mentors && facultyMembers.length > 0 && (
                        <div data-home-card className="flex">
                          <FacultyCoordinators variant="compact" faculty={facultyMembers} />
                        </div>
                      )}

                      {sections.team && previewTeam.length > 0 && (
                        <div
                          data-home-card
                          className="glass-metal hud-corners flex flex-col gap-4 rounded-lg p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <div>
                              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary">
                                Our Team
                              </span>
                              <h3 className="font-display text-lg font-bold text-soft-white">
                                Student Leads &amp; Coordinators
                              </h3>
                            </div>
                            <Link
                              href="/team"
                              className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                            >
                              Meet our team →
                            </Link>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5">
                            {previewTeam.slice(0, 3).map((m) => (
                              <div
                                key={m.id}
                                className="glass-metal-subtle flex items-center justify-between gap-3 rounded px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-soft-white">
                                    {m.name}
                                  </p>
                                  <p className="truncate font-mono text-xs text-titanium">
                                    {m.role} · {m.working_group}
                                  </p>
                                </div>
                                <Badge variant="neutral">{m.branch || "Member"}</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {sections.gallery && previewGallery.length > 0 && (
                    <div data-home-card className="glass-metal hud-corners flex flex-col gap-4 rounded-lg p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <div>
                          <span className="font-mono text-xs font-semibold uppercase text-accent-secondary">
                            Gallery
                          </span>
                          <h3 className="font-display text-xl font-bold text-soft-white">
                            Inside the Workshop
                          </h3>
                        </div>
                        <Link
                          href="/gallery"
                          className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                        >
                          Open gallery →
                        </Link>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {previewGallery.map((g) => (
                          <Link
                            key={g.id}
                            href="/gallery"
                            data-cursor="crosshair"
                            className="group relative h-24 overflow-hidden rounded border border-border sm:h-32"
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
                    </div>
                  )}

                  {sections.announcements && latestNotice && (
                    <div
                      data-home-card
                      className="glass-metal-subtle flex flex-col justify-between gap-3 rounded-lg p-5"
                    >
                      <div>
                        <span className="font-mono text-xs font-semibold uppercase text-accent-secondary">
                          Announcements
                        </span>
                        <div className="mt-2.5">
                          <Badge variant="highlight">{latestNotice.category}</Badge>
                          <h4 className="mt-2 font-display text-lg font-bold text-soft-white">
                            {latestNotice.title}
                          </h4>
                          <p className="mt-1 text-sm leading-relaxed text-titanium">
                            {latestNotice.summary}
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/announcements"
                        className="inline-flex min-h-[40px] items-center gap-1 font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                      >
                        <span>View all announcements</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
          )}

          <CmsSlotRenderer components={cmsComponents} slot="bottom" />
        </HomeMotionChoreography>
      </main>

      <SiteFooter />
    </div>
  );
}
