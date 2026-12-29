import React from "react";
import Image from "next/image";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { JournalIndex } from "@/components/journal/JournalIndex";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { DraftingMarks } from "@/components/motion/DraftingMarks";
import { EDITORIAL_PHOTOS } from "@/lib/data/editorial-photos";
import {
  getClubSettings,
  getPublishedAnnouncements,
  getPublishedEvents,
  getPublishedGallery,
  getPublishedJournal,
  getPublishedProjects,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";
import { cn } from "@/lib/utilities/cn";
import {
  canRegisterNow,
  eventPlace,
  getRegistrationState,
  seatsLabel,
} from "@/lib/utilities/event-time";

export const dynamic = "force-dynamic";

const DEFAULT_TAGLINE = "Ideas don't build themselves. We do.";
const DEFAULT_INTRO =
  "A community of curious minds, creative thinkers, and ambitious builders turning imagination into working hardware, software, and experimental technology.";

const BUILD_LOOP = [
  {
    title: "THINK",
    detail: "Question how things work.",
    tone: "bg-surface",
    number: "text-outline",
  },
  {
    title: "EXPERIMENT",
    detail: "Wire up rough proofs fast.",
    tone: "bg-mist-mint",
    number: "text-on-mist-mint",
  },
  {
    title: "BUILD",
    detail: "Solder, code, and assemble.",
    tone: "bg-surface",
    number: "text-outline",
  },
  {
    title: "BREAK",
    detail: "Stress-test until limits show.",
    tone: "bg-surface",
    number: "text-outline",
  },
  { title: "CREATE", detail: "Ship a working system.", tone: "bg-surface", number: "text-outline" },
  {
    title: "REPEAT",
    detail: "Document and start the next.",
    tone: "bg-surface-container-low",
    number: "text-secondary",
  },
];

const TRACKS = [
  ["Robotics & Hardware", "Autonomous rovers, custom actuators, and mechanical chassis builds."],
  ["Sensors & Electronics", "KiCad PCB layouts, embedded microcontrollers, and live telemetry."],
  ["Software & AI", "ROS2 navigation stacks, web interfaces, and edge inference tools."],
  ["3D & Product Design", "CAD enclosures, functional 3D prints, and ergonomic housings."],
  ["Hands-on Technology", "Peer-led build nights where first-year beginners work beside leads."],
];

const WORKSHOP_PHOTOS = [
  {
    id: "soldering",
    src: EDITORIAL_PHOTOS.soldering.media_url,
    alt: "Precision soldering station, custom green circuit board, and oscilloscope in the student electronics workshop",
    title: "Soldering & PCB Bench",
  },
  {
    id: "rover",
    src: EDITORIAL_PHOTOS.rover.media_url,
    alt: "Student-built autonomous rover prototype with aluminum frame and sensors",
    title: "Robotics & IoT Rover",
  },
  {
    id: "fabrication",
    src: EDITORIAL_PHOTOS.fabrication.media_url,
    alt: "3D printer, calipers, and mechanical sketches on a studio desk",
    title: "3D Design & Enclosures",
  },
];

const container = "page-container";
const textLink =
  "inline-flex items-center gap-gutter-xs border-b border-primary pb-gutter-xs font-label text-label-lg text-primary transition-colors duration-state-change ease-state-change hover:border-secondary hover:text-secondary";

function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="draw-rule flex items-baseline justify-between gap-gutter-md border-b border-soft-border pb-gutter-sm">
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-mono text-mono-sm uppercase text-outline">{eyebrow}</span>
        <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
      </div>
      <Link
        href={href}
        className="shrink-0 font-label text-label-lg text-primary transition-colors duration-state-change ease-state-change hover:text-secondary"
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [settings, cmsComponents] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("home"),
  ]);
  const sections = resolveSectionVisibility(settings);

  const [events, projects, gallery, announcements, journal] = await Promise.all([
    sections.events ? getPublishedEvents() : Promise.resolve([]),
    sections.projects ? getPublishedProjects() : Promise.resolve([]),
    sections.gallery ? getPublishedGallery() : Promise.resolve([]),
    sections.announcements ? getPublishedAnnouncements() : Promise.resolve([]),
    sections.journal ? getPublishedJournal() : Promise.resolve([]),
  ]);

  const openEvents = events.filter((e) => e.status !== "past");
  const event = openEvents.find((e) => e.featured) ?? openEvents[0] ?? null;
  const previewProjects = [...projects]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);
  const photos = [
    ...gallery
      .filter((item) => item.media_type === "image" || item.thumbnail_url)
      .map((item) => ({
        id: item.id,
        src: item.thumbnail_url || item.media_url,
        alt: item.caption || item.title,
        title: item.title,
      })),
    ...WORKSHOP_PHOTOS,
  ].slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {sections.hero && (
          <section className="blueprint-grid relative isolate overflow-hidden border-b border-soft-border bg-mist-mint">
            <div className={cn(container, "py-section-sm md:py-section-lg")}>
              <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
                <div className="flex flex-col items-start gap-gutter-lg lg:col-span-7">
                  <span className="font-mono text-mono-sm uppercase tracking-wider text-on-surface-variant">
                    Vishnu Institute of Technology · Student Building Community
                  </span>
                  <h1 className="text-balance font-display text-display-lg-mobile text-on-mist-mint md:text-display-lg">
                    <span className="hero-line">
                      <span>BUILD BEYOND </span>
                    </span>
                    <span className="hero-line">
                      <span>THE BLUEPRINT.</span>
                    </span>
                  </h1>
                  <div className="flex max-w-prose flex-col gap-gutter-sm">
                    <p className="font-headline text-headline-sm text-on-mist-mint">
                      {settings.hero_tagline || DEFAULT_TAGLINE}
                    </p>
                    <p className="text-pretty font-body text-body-lg text-on-surface-variant">
                      {settings.hero_intro || DEFAULT_INTRO}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                    <ButtonLink href="#what-we-build">
                      Enter the Workshop
                      <Icon name="arrow_downward" size={18} className="nudge-y" />
                    </ButtonLink>
                    <ButtonLink href="/join" variant="secondary">
                      Become a Member
                    </ButtonLink>
                  </div>
                </div>

                <div className="relative lg:col-span-5">
                  <DraftingMarks />
                  <figure className="hero-photo relative overflow-hidden rounded-md border border-soft-border bg-surface">
                    <Image
                      src={EDITORIAL_PHOTOS.workbench.media_url}
                      alt="Student engineering workbench with custom robotics chassis, circuit boards, and multimeter in natural daylight"
                      width={1200}
                      height={896}
                      priority
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <figcaption className="flex items-center justify-between gap-gutter-sm border-t border-soft-border bg-clean-off-white px-gutter-md py-gutter-sm">
                      <span className="font-mono text-mono-sm text-outline">
                        OPEN LAB BENCH · VISHNUPUR
                      </span>
                      <span className="font-mono text-mono-sm text-secondary">
                        HARDWARE &amp; SOFTWARE
                      </span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </div>
          </section>
        )}

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        {(sections.marquee || sections.disciplines) && (
          <section
            id="what-we-build"
            className="scroll-mt-[72px] border-b border-soft-border bg-clean-off-white"
          >
            <div
              className={cn(
                container,
                "flex flex-col gap-gutter-xl section-y",
              )}
            >
              {sections.marquee && (
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex flex-col justify-between gap-gutter-xs sm:flex-row sm:items-baseline">
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      Our Build Loop
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Try ideas, test them, fix what breaks, and start again.
                    </span>
                  </div>
                  <ol className="build-loop grid grid-cols-2 border-l border-t border-soft-border sm:grid-cols-3 lg:grid-cols-6">
                    {BUILD_LOOP.map((step, index) => (
                      <li
                        key={step.title}
                        style={{ "--step": index } as React.CSSProperties}
                        className={cn(
                          "relative flex flex-col gap-gutter-xs border-b border-r border-soft-border p-gutter-md",
                          step.tone,
                        )}
                      >
                        <span className={cn("font-mono text-mono-sm", step.number)}>
                          {`0${index + 1}`}
                        </span>
                        <span className="font-headline text-title-md text-on-surface">
                          {step.title}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {step.detail}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {sections.disciplines && (
                <div
                  className={cn(
                    "grid grid-cols-1 gap-gutter-xl lg:grid-cols-12",
                    sections.marquee && "border-t border-soft-border pt-gutter-md",
                  )}
                >
                  <div className="flex flex-col gap-gutter-md lg:col-span-5">
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      Open to All Students
                    </span>
                    <h2 className="text-balance font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                      What we build together
                    </h2>
                    <p className="text-pretty font-body text-body-md text-on-surface-variant">
                      BUILD CLUB brings Vishnu Institute of Technology students from every branch
                      together to turn curiosity into real hardware, software, robotics, and tech
                      projects.
                    </p>
                    <div className="pt-gutter-xs">
                      <Link href="/about#how-we-build" className={textLink}>
                        Read our 7-step build process
                        <Icon name="arrow_forward" size={18} className="nudge-x" />
                      </Link>
                    </div>
                  </div>

                  <div className="border-t border-soft-border lg:col-span-7">
                    {TRACKS.map(([title, detail]) => (
                      <div
                        key={title}
                        className="reveal track-row flex flex-col justify-between gap-gutter-sm border-b border-soft-border py-gutter-md sm:flex-row sm:items-center"
                      >
                        <h3 className="font-headline text-headline-sm text-on-surface">{title}</h3>
                        <p className="max-w-xl text-pretty font-body text-body-md text-on-surface-variant sm:text-right">
                          {detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <CmsSlotRenderer components={cmsComponents} slot="middle" />

        {sections.workshop_showcase && (
          <section className="border-b border-soft-border bg-surface">
            <div className={cn(container, "section-y")}>
              <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
                <div className="flex flex-col gap-gutter-md lg:col-span-7">
                  <SectionHeading
                    eyebrow="Inside the Workshop"
                    title="Shared workbenches & student builds"
                    href="/gallery"
                    linkLabel="Open gallery"
                  />
                  <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
                    {photos.map((item) => (
                      <figure
                        key={item.id}
                        className="reveal self-start overflow-hidden rounded-md border border-soft-border bg-clean-off-white"
                      >
                        <div className="aspect-[4/3]">
                          <CinematicImage
                            src={item.src}
                            alt={item.alt}
                            fill
                            sizes="(max-width: 640px) 100vw, 20vw"
                            className="object-cover"
                          />
                        </div>
                        <figcaption className="p-gutter-sm font-mono text-mono-sm text-on-surface-variant">
                          {item.title}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-md lg:col-span-5">
                  <SectionHeading
                    eyebrow="Schedule"
                    title="Upcoming Events"
                    href="/events"
                    linkLabel="All events"
                  />
                  <div className="flex flex-1 flex-col items-start justify-between gap-gutter-md rounded-md border border-soft-border bg-surface-container-low p-gutter-lg">
                    <div className="flex flex-col gap-gutter-sm">
                      <Icon name="event_note" size={24} className="text-secondary" />
                      {event ? (
                        <>
                          <span className="font-mono text-mono-sm uppercase text-outline">
                            {event.category} · {event.event_date_label}
                          </span>
                          <h3 className="text-balance font-headline text-headline-sm text-on-surface">
                            {event.title}
                          </h3>
                          <p className="text-pretty font-body text-body-md text-on-surface-variant">
                            {event.summary}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {[eventPlace(event), seatsLabel(event)].filter(Boolean).join(" · ")}
                          </p>
                        </>
                      ) : (
                        <>
                          <h3 className="text-balance font-headline text-headline-sm text-on-surface">
                            No workshops scheduled right now
                          </h3>
                          <p className="text-pretty font-body text-body-md text-on-surface-variant">
                            New build nights, hardware jams, and open lab sessions are published on
                            the Events board as soon as dates are confirmed.
                          </p>
                        </>
                      )}
                    </div>
                    <Link href={event ? `/events/${event.slug}` : "/events"} className={textLink}>
                      {event
                        ? canRegisterNow(getRegistrationState(event))
                          ? "View details and register"
                          : "View details"
                        : "Check events archive"}
                      <Icon name="arrow_forward" size={16} className="nudge-x" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Optional sections: only shown once switched on and filled in the CMS */}
        {previewProjects.length > 0 && (
          <section className="border-b border-soft-border bg-clean-off-white">
            <div
              className={cn(
                container,
                "flex flex-col gap-gutter-md section-y",
              )}
            >
              <SectionHeading
                eyebrow="Student Projects"
                title="Built on our benches"
                href="/projects"
                linkLabel="All projects"
              />
              <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
                {previewProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className="reveal group flex flex-col gap-gutter-sm"
                  >
                    <div className="aspect-[4/3] overflow-hidden rounded-md border border-soft-border">
                      <CinematicImage
                        src={project.cover_image}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      {project.category}
                    </span>
                    <h3 className="font-headline text-title-md text-on-surface group-hover:text-secondary">
                      {project.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {project.tagline}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {announcements.length > 0 && (
          <section className="border-b border-soft-border bg-surface">
            <div
              className={cn(
                container,
                "flex flex-col gap-gutter-md section-y",
              )}
            >
              <SectionHeading
                eyebrow="Notices"
                title="Announcements"
                href="/announcements"
                linkLabel="All notices"
              />
              <ul>
                {announcements.slice(0, 3).map((notice) => (
                  <li
                    key={notice.id}
                    className="flex flex-col gap-gutter-xs border-b border-soft-border py-gutter-sm"
                  >
                    <h3 className="font-headline text-title-md text-on-surface">{notice.title}</h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {notice.summary}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {journal.length > 0 && (
          <section className="border-b border-soft-border bg-clean-off-white">
            <div
              className={cn(
                container,
                "flex flex-col gap-gutter-md section-y",
              )}
            >
              <SectionHeading
                eyebrow="Journal"
                title="From the logbook"
                href="/journal"
                linkLabel="Read the journal"
              />
              <JournalIndex posts={journal.slice(0, 3)} />
            </div>
          </section>
        )}

        <CmsSlotRenderer components={cmsComponents} slot="bottom" />

        {sections.join_banner && (
          <section className="border-b border-soft-border bg-muted-teal">
            <div
              className={cn(
                container,
                "flex flex-col justify-between gap-gutter-lg section-y md:flex-row md:items-center",
              )}
            >
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-mono-sm uppercase text-on-muted-teal">
                  BUILD CLUB · VIT BHIMAVARAM
                </span>
                <h2 className="text-balance font-display text-display-md-mobile text-on-muted-teal md:text-display-md">
                  THE END? NO, THE NEXT BUILD STARTS HERE.
                </h2>
              </div>
              <ButtonLink href="/join" size="lg" className="shrink-0">
                Join Us
                <Icon name="arrow_forward" size={18} className="nudge-x" />
              </ButtonLink>
            </div>
          </section>
        )}
      </main>

      <SiteFooter divider={false} />
    </div>
  );
}
