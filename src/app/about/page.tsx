import React from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { EDITORIAL_PHOTOS } from "@/lib/data/editorial-photos";
import { getVisibleCmsComponents } from "@/lib/data/repository";
import { cn } from "@/lib/utilities/cn";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About",
  description:
    "Mission, values and the seven-step build process of BUILD CLUB, the student engineering workshop at Vishnu Institute of Technology.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  {
    eyebrow: "Mission",
    title: "Put real tools into students' hands early.",
    body: "Give every student direct access to testing meters, soldering irons, 3D fabrication tools, and peer mentors.",
  },
  {
    eyebrow: "Vision",
    title: "Build real projects, not just slides.",
    body: "Bring students from different branches together—mechanical parts, KiCad PCBs, ROS2 code, and web apps on one table.",
  },
  {
    eyebrow: "Values",
    title: "Learn by trying, testing, and sharing.",
    body: "Document what failed alongside what worked so future student teams learn faster from real hands-on work.",
  },
];

const STEPS = [
  ["IDEA", "Spot a real problem worth exploring."],
  ["DESIGN", "Sketch PCBs (KiCad) and 3D models."],
  ["PROTOTYPE", "Cut parts, solder, and wire v1."],
  ["TEST", "Check signals and live sensor data."],
  ["BREAK", "Push hardware to see what fails."],
  ["IMPROVE", "Fix wiring, prints, and firmware."],
  ["BUILD", "Ship working systems and share."],
];

const DISCIPLINES = [
  "PCB Design (KiCad)",
  "Embedded Systems & Firmware",
  "Robotics & ROS2",
  "CAD & 3D Fabrication",
  "Software & Web Systems",
  "Project Documentation",
];

export default async function AboutPage() {
  const cmsComponents = await getVisibleCmsComponents("about");

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <section className="bg-mist-mint">
          <div className="page-container pt-section-sm pb-gutter-xl md:pt-section-md">
            <h1 className="poster max-w-[19ch] text-balance font-display text-display-lg-mobile text-on-mist-mint md:text-[clamp(72px,8.6vw,164px)] md:leading-[0.87]">
              An engineering workshop built by students who learn by making.
            </h1>
          </div>
          {/* The photo straddles the mint and the page */}
          <div className="bg-[linear-gradient(to_bottom,transparent_55%,var(--color-surface)_55%)] md:pl-[16.6%]">
            <div className="drift aspect-[4/3] overflow-hidden md:aspect-[21/10]">
              <CinematicImage
                src={EDITORIAL_PHOTOS.tables.media_url}
                alt="Open engineering workshop tables with laptops, breadboards, and hardware prototypes"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 84vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <section className="bg-surface">
          <div className="page-container grid grid-cols-1 gap-gutter-xl pt-section-sm pb-section-md md:grid-cols-12 md:pt-section-md">
            <p className="text-pretty font-headline text-headline-md font-normal text-on-surface md:col-span-8 md:col-start-3 md:text-[clamp(26px,2.3vw,40px)] md:leading-[1.3]">
              Classroom theory gives you formulas; a shared workbench teaches you how parts behave
              in real life. First-year students sit beside final-year builders across CSE, ECE, EEE,
              Mechanical, Civil, and IT, turning ideas into working hardware and software.
            </p>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="on-dark bg-blueprint text-on-blueprint">
          <dl className="page-container py-section-sm md:py-section-md">
            {PRINCIPLES.map((item) => (
              <div
                key={item.eyebrow}
                className="grid grid-cols-1 gap-x-gutter-xl gap-y-gutter-sm border-t border-blueprint-line py-gutter-lg first:border-t-0 md:grid-cols-12 md:py-gutter-xl"
              >
                <dt className="poster font-display text-display-md-mobile md:col-span-5 md:text-display-md">
                  {item.eyebrow}
                </dt>
                <dd className="flex flex-col gap-gutter-sm md:col-span-7">
                  <h2 className="font-headline text-headline-md">{item.title}</h2>
                  <p className="max-w-[58ch] text-pretty font-body text-body-lg text-on-blueprint-variant">
                    {item.body}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="how-we-build" className="scroll-mt-[72px] overflow-hidden bg-surface">
          <div className="page-container py-section-md md:py-section-lg">
            <h2 className="poster max-w-[18ch] font-display text-display-md-mobile text-on-surface md:text-display-md">
              From first idea to finished project in seven steps.
            </h2>
            {/* Each step starts a little further along than the one before it */}
            <ol className="mt-gutter-xl md:mt-section-sm">
              {STEPS.map(([title, detail], index) => (
                <li
                  key={title}
                  style={{ "--step": index } as React.CSSProperties}
                  className="step-row grid grid-cols-[2.5ch_1fr] items-baseline gap-x-gutter-md border-t border-border-strong py-gutter-md md:grid-cols-[2.5ch_minmax(0,1fr)_minmax(0,1fr)]"
                >
                  <span className="font-mono text-mono-md text-on-surface-variant">{index + 1}</span>
                  <h3
                    className={cn(
                      "poster font-display text-[clamp(40px,5vw,88px)] leading-[0.95]",
                      title === "BREAK" ? "text-[#b8430b]" : "text-on-surface",
                    )}
                  >
                    {title}
                  </h3>
                  <p className="col-start-2 font-body text-body-lg text-on-surface-variant md:col-start-3">
                    {detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="middle" />

        <section className="bg-mist-mint">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="flex flex-col gap-gutter-lg px-gutter-md py-section-sm md:px-gutter-lg md:py-section-md lg:col-span-7 lg:pr-section-md xl:pl-section-sm 2xl:pl-section-md">
              <h2 className="poster font-display text-display-md-mobile text-on-mist-mint md:text-display-md">
                Show working hardware, not slide decks.
              </h2>
              <p className="max-w-[60ch] text-pretty font-body text-body-lg text-on-surface-variant">
                Every semester culminates in open demonstrations where student teams present live
                prototypes, explain what broke along the way, and hand off documented builds to the
                next cohort.
              </p>
              <div>
                <h3 className="font-headline text-headline-sm text-on-mist-mint">
                  What you practise on the bench
                </h3>
                <ul className="mt-gutter-md grid grid-cols-1 gap-x-gutter-xl sm:grid-cols-2">
                  {DISCIPLINES.map((item) => (
                    <li
                      key={item}
                      className="border-t border-muted-teal py-gutter-sm font-body text-body-lg text-on-mist-mint"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-gutter-md">
                <ButtonLink href="/join">Join the Community</ButtonLink>
                <ButtonLink href="/gallery" variant="outline">
                  Explore Gallery
                </ButtonLink>
              </div>
            </div>
            <div className="drift aspect-[4/3] overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-[600px]">
              <CinematicImage
                src={EDITORIAL_PHOTOS.rover.media_url}
                alt={EDITORIAL_PHOTOS.rover.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter />
    </div>
  );
}
