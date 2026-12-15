import React from "react";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ImageMaskReveal, Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";

export const metadata = {
  title: "About & Philosophy",
  description:
    "Philosophy, engineering build cycle, and community culture of BUILD CLUB at Vishnu Institute of Technology.",
};

const BUILD_CYCLE = [
  { step: "01", label: "IDEA", note: "Spot a real friction point or wild hypothesis on campus." },
  { step: "02", label: "DESIGN", note: "Draft schematics, CAD tolerances, and system boundaries." },
  { step: "03", label: "PROTOTYPE", note: "Solder, machine, code, and wire the first physical loop." },
  { step: "04", label: "TEST", note: "Run benchtop telemetry, load checks, and user feedback." },
  { step: "05", label: "BREAK", note: "Discover where assumptions fail under real-world physics." },
  { step: "06", label: "IMPROVE", note: "Iterate PCB revisions, firmware safety, and mechanics." },
  { step: "07", label: "BUILD", note: "Ship working artifacts and document every lesson openly." },
];

const CHAPTERS = [
  {
    chapter: "CHAPTER 01 // MISSION",
    title: "Put real tools into curious hands early.",
    body: "Give every Vishnu Institute of Technology student—from week-one freshmen to final-year leads—direct access to oscilloscopes, soldering stations, 3D fabrication rigs, and senior peer mentors.",
  },
  {
    chapter: "CHAPTER 02 // VISION",
    title: "A campus culture where prototypes outnumber slide decks.",
    body: "Dissolve the artificial boundary between branches. Mechanical brackets, custom KiCad boards, ROS2 navigation stacks, and WebGL telemetry interfaces evolve together on one workbench.",
  },
  {
    chapter: "CHAPTER 03 // VALUES",
    title: "Honest engineering logs & fearless experimentation.",
    body: "Document every blown trace, thermal drift, and kinematic stall alongside every working demo so subsequent cohorts accelerate from proven blueprints.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="01 // PHILOSOPHY & IDENTITY"
          serial="DOC // ATELIER-01"
          title="An engineering atelier built by students who prefer making over memorizing."
          description="BUILD CLUB is an independent student technical community affiliated with Vishnu Institute of Technology, Bhimavaram—created so imagination turns into working artifacts."
        />

        {/* Editorial Storytelling Split */}
        <section className="relative border-b border-border py-14 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <Reveal className="flex flex-col gap-5 lg:col-span-6">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                WHY BUILD CLUB EXISTS
              </span>
              <h2 className="font-display text-3xl font-bold tracking-tight text-soft-white sm:text-4xl">
                Process over slide decks. Working benches over rigid silos.
              </h2>
              <p className="text-base leading-relaxed text-titanium">
                Classroom theory gives you equations; a shared workshop bench teaches you
                tolerance stack-up, thermal limits, messy state machines, and how to debug when
                an oscilloscope trace disagrees with your assumptions.
              </p>
              <p className="text-base leading-relaxed text-titanium">
                At BUILD CLUB, first-year students sit beside final-year builders across CSE,
                ECE, EEE, Mechanical, Civil, and IT—learning hardware, firmware, software
                architecture, and creative technology through real builds.
              </p>

              <div className="border-t border-border pt-5 font-mono text-xs tracking-wider text-titanium">
                Affiliated institution: Vishnu Institute of Technology, Bhimavaram
              </div>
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
                <span>VISHNU INSTITUTE OF TECHNOLOGY // BHIMAVARAM</span>
                <span>ATELIER // STUDIO LAB</span>
              </div>
            </ImageMaskReveal>
          </div>
        </section>

        {/* Pinned-Feel Film Credits Chapters over Ambient Workshop Frame */}
        <section className="relative overflow-hidden border-b border-border py-16 lg:py-24">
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

          <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:h-fit">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                CREDITS // STUDIO CHARTER
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-soft-white sm:text-4xl">
                Mission, Vision &amp; Atelier Code.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-titanium">
                Every cohort operates as an open multidisciplinary workshop inside VIT Bhimavaram.
              </p>
            </div>

            <div className="flex flex-col gap-5 lg:col-span-8">
              {CHAPTERS.map((ch) => (
                <Reveal key={ch.chapter}>
                  <TiltCard className="p-6 sm:p-8" maxTilt={3}>
                    <span className="font-mono text-xs uppercase tracking-widest text-accent">
                      {ch.chapter}
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-bold text-soft-white sm:text-3xl">
                      {ch.title}
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-titanium">{ch.body}</p>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Warm Concrete Contrast Section — THE BUILD CYCLE */}
        <section className="border-b border-concrete-ink/15 bg-concrete py-14 text-concrete-ink lg:py-20">
          <Reveal className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-concrete-muted">
                  02 // THE KINETIC BUILD CYCLE
                </span>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-5xl">
                  IDEA → DESIGN → PROTOTYPE → TEST → BREAK → IMPROVE → BUILD
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-7">
              {BUILD_CYCLE.map((stage, idx) => (
                <div
                  key={stage.step}
                  className="flex flex-col justify-between gap-4 rounded border border-concrete-ink/20 bg-soft-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-accent">
                        {stage.step}
                      </span>
                      {idx < BUILD_CYCLE.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 text-concrete-muted" aria-hidden="true" />
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-concrete-ink">
                      {stage.label}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-concrete-muted">{stage.note}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* Three Pillars & Institutional Reference */}
        <section className="py-14 lg:py-20">
          <Reveal className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
            <TiltCard className="p-6">
              <span className="font-mono text-xs text-accent">CULTURE // 01</span>
              <h3 className="mt-2 font-display text-xl font-bold text-soft-white">
                What Students Learn
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-titanium">
                PCB schematic capture, embedded systems, robotics kinematics, industrial CAD,
                modern TypeScript &amp; WebGL, and disciplined engineering documentation.
              </p>
            </TiltCard>

            <TiltCard className="p-6">
              <span className="font-mono text-xs text-accent-secondary">CULTURE // 02</span>
              <h3 className="mt-2 font-display text-xl font-bold text-soft-white">
                How We Collaborate
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-titanium">
                Cross-branch squads formed around tangible prototypes—pairing electrical,
                mechanical, and software builders with zero rigid hierarchy.
              </p>
            </TiltCard>

            <TiltCard className="flex flex-col justify-between gap-4 p-6">
              <div>
                <span className="font-mono text-xs text-accent-secondary">JOIN STUDIO</span>
                <h3 className="mt-2 font-display text-xl font-bold text-soft-white">
                  Ready for the next sprint?
                </h3>
                <p className="mt-2 text-sm text-titanium">
                  Open to learners from 1st through 4th year across every branch at VIT Bhimavaram.
                </p>
              </div>
              <ButtonLink href="/join" variant="primary" size="md">
                BECOME A BUILDER →
              </ButtonLink>
            </TiltCard>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
