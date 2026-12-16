import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { BuildCycleTimeline } from "@/components/about/BuildCycleTimeline";
import { ImageMaskReveal, Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = {
  title: "About & Philosophy",
  description:
    "Philosophy, engineering build cycle, and community culture of BUILD CLUB.",
};

const CHAPTERS = [
  {
    eyebrow: "MISSION",
    title: "Put real tools into curious hands early.",
    body: "Give every engineering student—from week-one freshmen to final-year leads—direct access to oscilloscopes, soldering stations, fabrication rigs, and senior peer mentors.",
  },
  {
    eyebrow: "VISION",
    title: "A campus culture where prototypes outnumber slide decks.",
    body: "Dissolve artificial boundaries between branches. Mechanical brackets, custom KiCad boards, ROS2 navigation stacks, and interactive telemetry evolve together on one workbench.",
  },
  {
    eyebrow: "VALUES",
    title: "Honest engineering logs & fearless experimentation.",
    body: "Document every blown trace, thermal drift, and kinematic stall alongside every working demo so subsequent cohorts accelerate from proven blueprints.",
  },
];

const CULTURE_PILLARS = [
  {
    eyebrow: "DISCIPLINE",
    title: "What Students Learn",
    body: "PCB schematic capture, embedded systems, robotics kinematics, industrial CAD, TypeScript, WebGL, and disciplined engineering documentation.",
    image: "/images/about-blueprint-sketch.webp",
  },
  {
    eyebrow: "SYNERGY",
    title: "How We Collaborate",
    body: "Cross-branch squads formed around tangible prototypes—pairing electrical, mechanical, and software builders with zero rigid hierarchy.",
    image: "/images/about-cnc-laser.webp",
  },
  {
    eyebrow: "VERIFICATION",
    title: "Built for Live Demos",
    body: "Every sprint concludes on the floor with working hardware or deployed software inspected directly on benches and scopes.",
    image: "/images/about-testing-rig.webp",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="PHILOSOPHY & IDENTITY"
          title="An engineering atelier built by students who prefer making over memorizing."
          description="BUILD CLUB is an independent student technical community created so imagination turns directly into working artifacts."
        />

        {/* Editorial Storytelling Split */}
        <section className="cv-auto relative border-b border-border py-[clamp(56px,9vw,120px)]">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <Reveal className="flex flex-col gap-5 lg:col-span-6">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                WHY BUILD CLUB EXISTS
              </span>
              <h2 className="font-display text-[clamp(30px,4vw,48px)] font-bold leading-[1.06] tracking-tight text-soft-white [text-wrap:balance]">
                Process over slide decks. Working benches over rigid silos.
              </h2>
              <p className="text-[clamp(15px,1.1vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
                Classroom theory gives you equations; a shared workshop bench teaches you
                tolerance stack-up, thermal limits, messy state machines, and how to debug when
                an oscilloscope trace disagrees with your assumptions.
              </p>
              <p className="text-[clamp(15px,1.1vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
                At BUILD CLUB, first-year students sit beside final-year builders across CSE,
                ECE, EEE, Mechanical, Civil, and IT—learning hardware, firmware, software
                architecture, and creative technology through real builds.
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
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />
              </div>
              <div className="flex items-center justify-between border-t border-border px-5 py-3 font-mono text-[11px] text-titanium">
                <span>BUILD CLUB // OPEN FABRICATION BENCH</span>
                <span>ATELIER LAB</span>
              </div>
            </ImageMaskReveal>
          </div>
        </section>

        {/* Pinned Film-Credits Mission / Vision / Values */}
        <section className="cv-auto relative overflow-hidden py-[clamp(56px,9vw,120px)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <CinematicImage
              src="/images/hero-workshop.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-20"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-obsidian via-obsidian/85 to-obsidian" />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-1 gap-8 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:h-fit">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                STUDIO CHARTER
              </span>
              <h2 className="mt-2 font-display text-[clamp(30px,4vw,48px)] font-bold leading-[1.06] tracking-tight text-soft-white [text-wrap:balance]">
                Mission, Vision &amp; Atelier Code.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                Every cohort operates as an open multidisciplinary workshop where builders ship together.
              </p>
            </div>

            <div className="flex flex-col gap-5 lg:col-span-8">
              {CHAPTERS.map((ch) => (
                <Reveal key={ch.eyebrow}>
                  <TiltCard className="p-6 sm:p-8" maxTilt={3}>
                    <span className="font-mono text-xs uppercase tracking-widest text-accent">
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
        <section className="cv-auto py-[clamp(56px,9vw,120px)]">
          <Reveal className="mx-auto flex max-w-[1360px] flex-col gap-10 px-[clamp(16px,4vw,48px)]">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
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
                  Ready for the next studio build cycle?
                </h3>
                <p className="mt-1 text-sm text-titanium">
                  Open to learners from 1st through 4th year across every branch.
                </p>
              </div>
              <ButtonLink href="/join" variant="primary" size="lg">
                BECOME A MEMBER →
              </ButtonLink>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
