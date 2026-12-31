import React from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { BuildStage } from "@/components/motion/BuildStage";
import { EDITORIAL_PHOTOS } from "@/lib/data/editorial-photos";
import {
  getClubSettings,
  getPublishedAnnouncements,
  getPublishedEvents,
  getPublishedGallery,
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
  ["Think", "Question how things work."],
  ["Experiment", "Wire up rough proofs fast."],
  ["Build", "Solder, code, and assemble."],
  ["Break", "Stress-test until limits show."],
  ["Create", "Ship a working system."],
  ["Repeat", "Document and start the next."],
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
  "inline-flex min-h-[44px] items-center gap-gutter-sm font-label text-label-lg text-primary transition-colors duration-state-change ease-state-change hover:text-secondary";

function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-gutter-lg gap-y-gutter-sm">
      <h2 className="poster max-w-[14ch] font-display text-display-md-mobile text-on-surface md:text-display-md">
        {title}
      </h2>
      <Link href={href} className={textLink}>
        {linkLabel}
        <Icon name="arrow_forward" size={18} className="nudge-x" />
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

  const [events, projects, gallery, announcements] = await Promise.all([
    sections.events ? getPublishedEvents() : Promise.resolve([]),
    sections.projects ? getPublishedProjects() : Promise.resolve([]),
    sections.gallery ? getPublishedGallery() : Promise.resolve([]),
    sections.announcements ? getPublishedAnnouncements() : Promise.resolve([]),
  ]);

  const openEvents = events.filter((e) => e.status !== "past");
  const event = openEvents.find((e) => e.featured) ?? openEvents[0] ?? null;
  const eventOpen = event ? canRegisterNow(getRegistrationState(event)) : false;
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
          <section className="overflow-hidden bg-mist-mint lg:flex lg:h-[calc(100svh-73px)] lg:min-h-[620px] lg:flex-col">
            <h1 className="page-container pt-gutter-lg md:pt-gutter-xl lg:pt-gutter-lg">
              <span className="poster hero-title block font-display text-on-mist-mint">
                <span className="hero-line">
                  <span>BUILD BEYOND </span>
                </span>
                <span className="hero-line">
                  <span>THE BLUEPRINT.</span>
                </span>
              </span>
            </h1>
            <div className="mt-gutter-lg grid grid-cols-1 gap-gutter-xl lg:mt-gutter-lg lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(340px,4fr)_8fr] lg:gap-0">
              <div className="flex flex-col items-start gap-gutter-md px-gutter-md md:px-gutter-lg lg:justify-end lg:pb-gutter-xl xl:pl-section-sm 2xl:pl-section-md">
                <p className="max-w-[22ch] text-balance font-headline text-headline-md text-on-mist-mint">
                  {settings.hero_tagline || DEFAULT_TAGLINE}
                </p>
                <p className="max-w-[44ch] text-pretty font-body text-body-lg text-on-surface-variant">
                  {settings.hero_intro || DEFAULT_INTRO}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
                  {event ? (
                    <ButtonLink href={`/events/${event.slug}`} className="max-w-full">
                      <span className="min-w-0 truncate">
                        {eventOpen ? `Register for ${event.title}` : event.title}
                      </span>
                      <Icon name="arrow_forward" size={18} className="nudge-x shrink-0" />
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="#what-we-build">
                      Enter the Workshop
                      <Icon name="arrow_downward" size={18} className="nudge-y" />
                    </ButtonLink>
                  )}
                  <ButtonLink href="/join" variant="outline">
                    Become a Member
                  </ButtonLink>
                </div>
              </div>
              <BuildStage />
            </div>
          </section>
        )}

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        {sections.workshop_showcase && event && (
          <section className="on-dark bg-primary text-on-primary">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="flex flex-col items-start gap-gutter-lg px-gutter-md py-section-sm md:px-gutter-lg md:py-section-md lg:col-span-7 xl:pl-section-sm 2xl:pl-section-md">
                <p className="font-body text-body-lg text-on-blueprint-variant">
                  {event.status === "ongoing" ? "Happening now" : "Next on the bench"}:{" "}
                  {event.category}
                </p>
                <h2 className="poster max-w-full font-display text-display-lg-mobile md:text-display-lg">
                  {event.title}
                </h2>
                <p className="max-w-[52ch] text-pretty font-body text-body-lg text-on-blueprint">
                  {event.summary}
                </p>
                <dl className="flex flex-wrap gap-x-gutter-xl gap-y-gutter-md">
                  {[
                    ["When", event.event_date_label],
                    ["Where", eventPlace(event)],
                    ["Places", seatsLabel(event)],
                  ]
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt className="font-body text-body-sm text-on-blueprint-variant">{label}</dt>
                        <dd className="font-headline text-title-md">{value}</dd>
                      </div>
                    ))}
                </dl>
                <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm">
                  <ButtonLink href={`/events/${event.slug}`} variant="signal">
                    {eventOpen ? "View details and register" : "View details"}
                    <Icon name="arrow_forward" size={18} className="nudge-x" />
                  </ButtonLink>
                  <ButtonLink href="/events" variant="light">
                    All events
                  </ButtonLink>
                </div>
              </div>
              <div className="drift aspect-[4/3] overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-[520px]">
                <CinematicImage
                  src={event.cover_image}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
          </section>
        )}

        {sections.marquee && (
          <section id="what-we-build" className="scroll-mt-[72px] bg-surface">
            <div className={cn(container, "py-section-md md:py-section-lg")}>
              <h2 className="max-w-[34ch] text-pretty font-headline text-headline-md text-on-surface">
                Try ideas, test them, fix what breaks, and start again.
              </h2>
              <ol className="mt-gutter-xl flex flex-wrap gap-x-[0.6em] gap-y-gutter-lg text-[clamp(28px,4vw,72px)]">
                {BUILD_LOOP.map(([word, detail]) => (
                  <li key={word} className="min-w-0">
                    <h3 className="poster loop-word font-display text-[clamp(64px,8.6vw,168px)] leading-[0.86] tracking-[-0.01em] text-on-surface">
                      {word === "Break" ? (
                        <>
                          <span className="sr-only">Break</span>
                          <span aria-hidden="true" className="fracture">
                            <span>Break</span>
                            <span>Break</span>
                          </span>
                        </>
                      ) : (
                        word
                      )}
                    </h3>
                    <p className="mt-gutter-sm max-w-[26ch] font-body text-body-md text-on-surface-variant">
                      {detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {sections.disciplines && (
          <section
            id={sections.marquee ? undefined : "what-we-build"}
            className="scroll-mt-[72px] bg-surface-container-low"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="drift aspect-[4/3] overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-[680px]">
                <CinematicImage
                  src={EDITORIAL_PHOTOS.soldering.media_url}
                  alt={EDITORIAL_PHOTOS.soldering.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col gap-gutter-lg px-gutter-md py-section-sm md:px-gutter-lg md:py-section-md lg:col-span-7 lg:pl-section-md xl:pr-section-sm 2xl:pr-section-md">
                <h2 className="poster font-display text-display-md-mobile text-on-surface md:text-display-md">
                  What we build together
                </h2>
                <p className="max-w-[58ch] text-pretty font-body text-body-lg text-on-surface-variant">
                  BUILD CLUB brings Vishnu Institute of Technology students from every branch
                  together to turn curiosity into real hardware, software, robotics, and tech
                  projects.
                </p>
                <ul className="mt-gutter-sm">
                  {TRACKS.map(([title, detail]) => (
                    <li
                      key={title}
                      className="track-row flex flex-col gap-gutter-xs border-t border-border-strong py-gutter-md last:border-b"
                    >
                      <h3 className="font-headline text-[clamp(26px,2.4vw,40px)] font-bold leading-[1.05] font-stretch-[72%] text-on-surface">
                        {title}
                      </h3>
                      <p className="max-w-[60ch] text-pretty font-body text-body-md text-on-surface-variant">
                        {detail}
                      </p>
                    </li>
                  ))}
                </ul>
                <Link href="/about#how-we-build" className={textLink}>
                  Read our 7-step build process
                  <Icon name="arrow_forward" size={18} className="nudge-x" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <CmsSlotRenderer components={cmsComponents} slot="middle" />

        {sections.workshop_showcase && (
          <section className="bg-surface">
            <div className={cn(container, "flex flex-col gap-gutter-xl py-section-md md:py-section-lg")}>
              <SectionHeading title="Inside the workshop" href="/gallery" linkLabel="Open gallery" />
              <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-12 md:gap-gutter-lg">
                {photos.map((item, index) => (
                  <figure
                    key={item.id}
                    className={cn(
                      "reveal flex flex-col gap-gutter-sm",
                      index === 0
                        ? "col-span-2 md:col-span-7 md:row-span-2"
                        : "md:col-span-4",
                      index === 1 && "md:col-start-9",
                      index === 2 && "md:col-start-8",
                    )}
                  >
                    <div
                      className={cn(
                        "overflow-hidden",
                        index === 0 ? "aspect-[4/3] md:min-h-0 md:flex-1" : "aspect-[4/3]",
                      )}
                    >
                      <CinematicImage
                        src={item.src}
                        alt={item.alt}
                        fill
                        sizes={index === 0 ? "(max-width: 768px) 100vw, 58vw" : "(max-width: 768px) 50vw, 33vw"}
                        className="object-cover"
                      />
                    </div>
                    <figcaption className="font-body text-body-sm text-on-surface-variant">
                      {item.title}
                    </figcaption>
                  </figure>
                ))}
              </div>
              {!event && (
                <div className="flex flex-col items-start gap-gutter-sm border-t border-border-strong pt-gutter-lg md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      No workshops scheduled right now
                    </h3>
                    <p className="max-w-[60ch] font-body text-body-md text-on-surface-variant">
                      New build nights, hardware jams, and open lab sessions are published on the
                      Events page as soon as dates are confirmed.
                    </p>
                  </div>
                  <Link href="/events" className={textLink}>
                    See past events
                    <Icon name="arrow_forward" size={18} className="nudge-x" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Optional sections: only shown once switched on and filled in the CMS */}
        {previewProjects.length > 0 && (
          <section className="on-dark bg-blueprint text-on-blueprint">
            <div className={cn(container, "py-section-md md:py-section-lg")}>
              <div className="grid grid-cols-1 gap-x-gutter-xl gap-y-section-sm lg:grid-cols-12">
                {previewProjects.map((project, index) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.slug}`}
                    className={cn(
                      "group flex flex-col gap-gutter-md",
                      index === 0 ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-4 lg:col-start-9",
                    )}
                  >
                    {index === 0 && (
                      <h2 className="poster mb-gutter-md font-display text-display-lg-mobile text-on-blueprint md:text-display-lg">
                        Built on our benches
                      </h2>
                    )}
                    <div className="reveal aspect-[4/3] overflow-hidden">
                      <CinematicImage
                        src={project.cover_image}
                        alt=""
                        fill
                        sizes={index === 0 ? "(max-width: 1024px) 100vw, 58vw" : "(max-width: 1024px) 100vw, 33vw"}
                        className="object-cover transition-transform duration-700 ease-glide group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <h3
                        className={cn(
                          "font-headline transition-colors duration-state-change group-hover:text-white",
                          index === 0 ? "text-headline-md" : "text-headline-sm",
                        )}
                      >
                        {project.title}
                      </h3>
                      <p className="max-w-[56ch] font-body text-body-md text-on-blueprint-variant">
                        {project.tagline}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="pt-gutter-xl">
                <ButtonLink href="/projects" variant="light">
                  See all projects
                  <Icon name="arrow_forward" size={18} className="nudge-x" />
                </ButtonLink>
              </div>
            </div>
          </section>
        )}

        {announcements.length > 0 && (
          <section className="bg-surface">
            <div
              className={cn(
                container,
                "flex flex-col gap-gutter-lg section-y",
              )}
            >
              <SectionHeading
                title="Announcements"
                href="/announcements"
                linkLabel="All notices"
              />
              <ul className="border-t border-border-strong">
                {announcements.slice(0, 3).map((notice) => (
                  <li
                    key={notice.id}
                    className="flex flex-col gap-gutter-xs border-b border-soft-border py-gutter-md"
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

        <CmsSlotRenderer components={cmsComponents} slot="bottom" />

        {sections.join_banner && (
          <section className="bg-signal text-on-signal">
            <div className={cn(container, "flex flex-col items-start gap-gutter-xl py-section-md md:py-section-lg")}>
              <h2 className="poster max-w-[17ch] font-display text-[clamp(56px,9.6vw,184px)] leading-[0.86] tracking-[-0.01em]">
                The end? No, the next build starts here.
              </h2>
              <ButtonLink href="/join" size="lg">
                Join Us
                <Icon name="arrow_forward" size={18} className="nudge-x" />
              </ButtonLink>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
