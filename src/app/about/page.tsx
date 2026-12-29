import React from "react";
import Image from "next/image";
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
    className: "border-b md:border-b-0 md:border-r md:pr-gutter-lg",
  },
  {
    eyebrow: "Vision",
    title: "Build real projects, not just slides.",
    body: "Bring students from different branches together—mechanical parts, KiCad PCBs, ROS2 code, and web apps on one table.",
    className: "border-b md:border-b-0 md:border-r md:px-gutter-lg",
  },
  {
    eyebrow: "Values",
    title: "Learn by trying, testing, and sharing.",
    body: "Document what failed alongside what worked so future student teams learn faster from real hands-on work.",
    className: "md:pl-gutter-lg",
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

const container =
  "mx-auto max-w-[1200px] px-gutter-md py-section-sm md:px-gutter-lg md:py-section-md";

export default async function AboutPage() {
  const cmsComponents = await getVisibleCmsComponents("about");

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <section className="border-b border-soft-border bg-mist-mint">
          <div className={container}>
            <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-md lg:col-span-6">
                <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
                  About Us · BUILD CLUB
                </span>
                <h1 className="text-balance font-display text-display-md-mobile text-on-mist-mint md:text-display-lg">
                  An engineering workshop built by students who learn by making.
                </h1>
                <p className="text-pretty font-body text-body-md text-on-surface-variant">
                  Classroom theory gives you formulas; a shared workbench teaches you how parts
                  behave in real life. First-year students sit beside final-year builders across
                  CSE, ECE, EEE, Mechanical, Civil, and IT—turning ideas into working hardware and
                  software.
                </p>
              </div>
              <div className="lg:col-span-6">
                <figure className="overflow-hidden rounded-md border border-soft-border bg-surface">
                  <Image
                    src={EDITORIAL_PHOTOS.tables.media_url}
                    alt="Open engineering workshop tables with laptops, breadboards, and hardware prototypes"
                    width={1376}
                    height={768}
                    priority
                    sizes="(max-width: 1024px) 100vw, 560px"
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <figcaption className="flex items-center justify-between border-t border-soft-border bg-clean-off-white px-gutter-md py-gutter-sm">
                    <span className="font-mono text-mono-sm text-outline">OPEN WORKSHOP TABLE</span>
                    <span className="font-mono text-mono-sm text-secondary">
                      CSE · ECE · EEE · MECH · CIVIL · IT
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="border-b border-soft-border bg-clean-off-white">
          <div className={cn(container, "flex flex-col gap-gutter-xl")}>
            <div className="grid grid-cols-1 border-t border-soft-border md:grid-cols-3">
              {PRINCIPLES.map((item) => (
                <div
                  key={item.eyebrow}
                  className={cn(
                    "flex flex-col gap-gutter-sm border-soft-border py-gutter-lg",
                    item.className,
                  )}
                >
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    {item.eyebrow}
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">{item.title}</h2>
                  <p className="text-pretty font-body text-body-md text-on-surface-variant">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>

            <div
              id="how-we-build"
              className="flex scroll-mt-[72px] flex-col gap-gutter-lg border-t border-soft-border pt-gutter-lg"
            >
              <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm uppercase text-outline">
                    How We Build
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                    From first idea to finished project in seven steps.
                  </h2>
                </div>
                <span className="font-mono text-mono-sm text-secondary">
                  7-STAGE WORKSHOP PROCESS
                </span>
              </div>

              <ol className="grid grid-cols-1 border-l-2 border-primary pl-gutter-md lg:grid-cols-7 lg:border-l-0 lg:border-t-2 lg:pl-0">
                {STEPS.map(([title, detail], index) => {
                  const first = index === 0;
                  const last = index === STEPS.length - 1;
                  return (
                    <li
                      key={title}
                      className={cn(
                        "flex flex-col gap-gutter-xs border-soft-border py-gutter-md lg:border-b-0 lg:pt-gutter-lg",
                        !last && "border-b",
                        first ? "lg:pr-gutter-sm" : last ? "lg:pl-gutter-sm" : "lg:px-gutter-sm",
                      )}
                    >
                      <span
                        className={cn(
                          "font-mono text-mono-sm",
                          first
                            ? "w-fit rounded-sm bg-workshop-amber p-gutter-xs text-on-workshop-amber"
                            : last
                              ? "text-secondary"
                              : "text-outline",
                        )}
                      >
                        {`0${index + 1}`}
                      </span>
                      <h3 className="font-headline text-title-md text-on-surface">{title}</h3>
                      <p
                        className={cn(
                          "font-body text-body-sm text-on-surface-variant",
                          !last && "text-balance",
                        )}
                      >
                        {detail}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="middle" />

        <section className="border-b border-soft-border bg-surface">
          <div className={container}>
            <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-md lg:col-span-6">
                <span className="font-mono text-mono-sm uppercase text-outline">
                  What Students Learn
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Practical disciplines practiced on the bench
                </h2>
                <ul className="grid grid-cols-1 gap-gutter-sm pt-gutter-xs sm:grid-cols-2">
                  {DISCIPLINES.map((item) => (
                    <li
                      key={item}
                      className="border-b border-soft-border py-gutter-sm font-body text-body-md text-on-surface"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col justify-between gap-gutter-lg rounded-md border border-soft-border bg-mist-mint p-gutter-xl lg:col-span-6">
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-mono text-mono-sm uppercase text-on-mist-mint">
                    Demo Day &amp; Outcomes
                  </span>
                  <h2 className="font-headline text-headline-md text-on-mist-mint">
                    Show working hardware, not slide decks.
                  </h2>
                  <p className="text-pretty font-body text-body-md text-on-surface-variant">
                    Every semester culminates in open demonstrations where student teams present
                    live prototypes, explain what broke along the way, and hand off documented
                    builds to the next cohort.
                  </p>
                </div>
                <div className="flex flex-wrap gap-gutter-md">
                  <ButtonLink href="/join">Join the Community</ButtonLink>
                  <ButtonLink href="/gallery" variant="outline">
                    Explore Gallery
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter divider={false} />
    </div>
  );
}
