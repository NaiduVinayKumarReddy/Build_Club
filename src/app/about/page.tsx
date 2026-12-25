import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { BuildCycleTimeline } from "@/components/about/BuildCycleTimeline";
import { ImageMaskReveal, Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";

import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { getVisibleCmsComponents } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About & Philosophy",
  description:
    "Philosophy, engineering build cycle, and community culture of BUILD CLUB.",
};

const CHAPTERS = [
  {
    eyebrow: "MISSION",
    title: "Put real tools into students' hands early.",
    body: "Give every engineering student—from first-year beginners to final-year leads—direct access to testing meters, soldering irons, 3D/cutting tools, and peer mentors.",
  },
  {
    eyebrow: "VISION",
    title: "Where students build real projects, not just slides.",
    body: "Bring students from different branches together. Mechanical parts, circuit boards (KiCad), robot code (ROS2), and web apps come together on one table.",
  },
  {
    eyebrow: "VALUES",
    title: "Learn by trying, testing, and sharing.",
    body: "Write down what failed along with what worked so future student teams learn faster from real hands-on work.",
  },
];

const CULTURE_PILLARS = [
  {
    eyebrow: "SKILLS",
    title: "What Students Learn",
    body: "PCB design, embedded systems, robotics, CAD, TypeScript, WebGL, and clear project documentation.",
    image: "/images/about-blueprint-sketch.webp",
  },
  {
    eyebrow: "TEAMWORK",
    title: "How We Work Together",
    body: "Cross-branch teams formed around real projects—pairing electrical, mechanical, and software students side by side.",
    image: "/images/about-cnc-laser.webp",
  },
  {
    eyebrow: "DEMO DAY",
    title: "Built for Live Demos",
    body: "Every build cycle ends with working hardware or live software tested directly on our workbenches.",
    image: "/images/about-testing-rig.webp",
  },
];

export default async function AboutPage() {
  const cmsComponents = await getVisibleCmsComponents("about");

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="ABOUT US"
          title="An engineering workshop built by students who learn by making."
          description="BUILD CLUB is a student-run engineering community where ideas turn into working hardware and software."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        {/* Editorial Storytelling Split */}
        <section className="cv-auto relative border-b border-border py-[clamp(26px,3.6vw,46px)]">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-7 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <Reveal className="flex flex-col gap-5 lg:col-span-6">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                WHY BUILD CLUB EXISTS
              </span>
              <h2 className="font-display text-[clamp(30px,4vw,48px)] font-bold leading-[1.06] tracking-tight text-soft-white [text-wrap:balance]">
                Hands-on building over slide decks. Teamwork across every branch.
              </h2>
              <p className="text-[clamp(15px,1.1vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
                Classroom theory gives you formulas; a shared workbench teaches you how
                parts behave in real life, how circuits heat up, and how to test and fix your
                wiring with lab tools when a reading surprises you.
              </p>
              <p className="text-[clamp(15px,1.1vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
                At BUILD CLUB, first-year students sit beside final-year builders across CSE,
                ECE, EEE, Mechanical, Civil, and IT—learning hardware, firmware, software
                engineering, and creative technology through real builds.
              </p>
            </Reveal>

            <ImageMaskReveal className="glass-metal hud-corners overflow-hidden rounded-lg lg:col-span-6">
              <div className="relative h-72 sm:h-[420px]">
                <CinematicImage
                  src="/images/campus-studio.webp"
                  alt="Student builders collaborating around workbenches"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface/70 via-transparent to-transparent" />
              </div>
              <div className="flex items-center justify-between border-t border-border px-5 py-3 font-mono text-xs text-titanium">
                <span>Open Workshop Table</span>
                <span>Student Lab</span>
              </div>
            </ImageMaskReveal>
          </div>
        </section>

        {/* Pinned Film-Credits Mission / Vision / Values */}
        <section className="cv-auto relative overflow-hidden py-[clamp(26px,3.6vw,46px)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <CinematicImage
              src="/images/hero-workshop.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background via-background/85 to-background" />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:h-fit">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                WHAT GUIDES US
              </span>
              <h2 className="mt-2 font-display text-[clamp(28px,3.8vw,44px)] font-bold leading-[1.06] tracking-tight text-soft-white [text-wrap:balance]">
                Mission, Vision &amp; Values.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                Every group works as an open workshop where students from different branches build and ship projects together.
              </p>
            </div>

            <div className="flex flex-col gap-5 lg:col-span-8">
              {CHAPTERS.map((ch) => (
                <Reveal key={ch.eyebrow}>
                  <TiltCard className="p-6 sm:p-8" maxTilt={3}>
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-text">
                      {ch.eyebrow}
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-bold text-soft-white sm:text-3xl">
                      {ch.title}
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-titanium [text-wrap:pretty]">
                      {ch.body}
                    </p>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Horizontal Pinned 7-Step Build Cycle Timeline (Vertical on Mobile) */}
        <BuildCycleTimeline />

        {/* Three Culture Pillars with Image Headers + Tilt */}
        <section className="cv-auto py-[clamp(26px,3.6vw,46px)]">
          <Reveal className="mx-auto flex max-w-[1360px] flex-col gap-7 px-[clamp(16px,4vw,48px)]">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {CULTURE_PILLARS.map((pillar) => (
                <TiltCard key={pillar.title} className="overflow-hidden p-0">
                  <div className="relative h-44 overflow-hidden">
                    <CinematicImage
                      src={pillar.image}
                      alt={pillar.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface/80 via-surface/15 to-transparent" />
                  </div>
                  <div className="p-6">
                    <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                      {pillar.eyebrow}
                    </span>
                    <h3 className="mt-2 font-display text-xl font-bold text-soft-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                      {pillar.body}
                    </p>
                  </div>
                </TiltCard>
              ))}
            </div>

            <div className="glass-metal hud-corners flex flex-wrap items-center justify-between gap-4 rounded-xl p-6 sm:p-8">
              <div>
                <h3 className="font-display text-2xl font-bold text-soft-white">
                  Ready to start your next project?
                </h3>
                <p className="mt-1 text-sm text-titanium">
                  Open to students from 1st through 4th year across every branch.
                </p>
              </div>
              <ButtonLink href="/join" variant="primary" size="lg">
                BECOME A MEMBER →
              </ButtonLink>
            </div>
          </Reveal>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="middle" />
        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter />
    </div>
  );
}
