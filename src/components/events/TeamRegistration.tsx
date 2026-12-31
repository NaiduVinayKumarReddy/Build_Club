"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { CustomQuestionFields, type CustomResponses } from "@/components/forms/CustomQuestionFields";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import type { EventCustomField, EventRegistration, EventTeamMember } from "@/lib/types/domain";
import { loadCheckout, payWithRazorpay } from "@/lib/payments/checkout";
import { cn } from "@/lib/utilities/cn";
import { TeamPassCard } from "@/components/events/TeamPassCard";
import { formatRupees, overallStatus } from "@/lib/utilities/registration-status";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import {
  BRANCHES,
  YEARS,
  emptyTeamMember,
  normalizePhone,
  normalizeRoll,
  teamRegistrationSchema,
  type TeamRules,
} from "@/lib/validations/team-registration";

export interface TeamEventInfo {
  id: string;
  slug: string;
  title: string;
  rules: TeamRules;
  questions: EventCustomField[];
  payment: { amount: number; instructions: string } | null;
}

interface Answers {
  submissionKey: string;
  teamName: string;
  size: number;
  /** Always the largest team, so choosing a smaller size and back loses nothing. */
  members: EventTeamMember[];
  responses: CustomResponses;
}

type StepId = "team" | "members" | "review";
const STEPS: StepId[] = ["team", "members", "review"];
const STEP_LABELS: Record<StepId, string> = {
  team: "Team details",
  members: "Team members",
  review: "Review",
};

/** A registration with a fee ends with paying it. */
const stepLabel = (id: StepId, paid: boolean) =>
  id === "review" && paid ? "Review and pay" : STEP_LABELS[id];

const stepOfError = (path: string): StepId =>
  path.startsWith("members") ? "members" : "team";

interface ServerReply {
  registration?: EventRegistration;
  groupLink?: string | null;
  order_id?: string;
  amount?: number;
  currency?: string;
  key_id?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Only set when the server refused. */
  status?: number;
}

const subheading = "font-headline text-title-md text-on-surface";
const muted = "font-body text-body-md text-on-surface-variant";

function newAnswers(event: TeamEventInfo, leader: Partial<EventTeamMember>): Answers {
  const members = Array.from({ length: event.rules.max }, emptyTeamMember);
  members[0] = { ...members[0], ...leader };
  return {
    submissionKey: crypto.randomUUID(),
    teamName: "",
    size: event.rules.min,
    members,
    responses: {},
  };
}

function answersFrom(event: TeamEventInfo, reg: EventRegistration): Answers {
  const base = newAnswers(event, {});
  const saved = reg.team_members ?? [];
  return {
    ...base,
    teamName: reg.team_name ?? "",
    size: Math.min(event.rules.max, Math.max(event.rules.min, saved.length)),
    members: base.members.map((empty, i) => saved[i] ?? empty),
    responses: reg.custom_responses ?? {},
  };
}

/** Answers survive a reload or a lost session, but only in this browser tab. */
function restore(key: string, event: TeamEventInfo): Answers | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null") as Answers | null;
    const { min, max } = event.rules;
    if (!saved || !Array.isArray(saved.members) || saved.size < min || saved.size > max) return null;
    return {
      ...saved,
      members: Array.from({ length: max }, (_, i) => saved.members[i] ?? emptyTeamMember()),
    };
  } catch {
    return null;
  }
}

function Progress({ current, paid }: { current: number; paid: boolean }) {
  const steps = STEPS;
  return (
    <div>
      <p className="font-mono text-mono-sm uppercase text-on-surface-variant sm:hidden">
        Step {current + 1} of {steps.length}
      </p>
      <ol
        aria-label="Registration steps"
        className="mt-gutter-sm grid gap-gutter-xs sm:mt-0 sm:gap-gutter-md"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((id, index) => (
          <li
            key={id}
            aria-current={index === current ? "step" : undefined}
            className="flex flex-col gap-gutter-sm"
          >
            <span className="block h-1 overflow-hidden rounded-full bg-soft-border">
              <span
                className={cn(
                  "block h-full origin-left transition-transform duration-surface-enter ease-surface-enter",
                  index === current ? "bg-signal" : "bg-secondary",
                  index > current && "scale-x-0"
                )}
              />
            </span>
            <span
              className={cn(
                "sr-only items-center gap-gutter-xs font-label text-label-lg sm:not-sr-only sm:flex",
                index === current ? "text-on-surface" : "text-on-surface-variant"
              )}
            >
              <span className="font-mono text-mono-sm" aria-hidden="true">
                {index < current ? <Check className="h-4 w-4" /> : `0${index + 1}`}
              </span>
              {stepLabel(id, paid)}
              {index < current && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MemberFields({
  index,
  member,
  rules,
  errors,
  onChange,
}: {
  index: number;
  member: EventTeamMember;
  rules: TeamRules;
  errors: Record<string, string>;
  onChange: (patch: Partial<EventTeamMember>) => void;
}) {
  const field = (key: keyof EventTeamMember) => ({
    htmlFor: `member-${index}-${key}`,
    required: rules.fields.includes(key),
    optional: !rules.fields.includes(key),
    error: errors[`members.${index}.${key}`],
  });
  const control = (key: keyof EventTeamMember) => ({
    id: `member-${index}-${key}`,
    value: member[key] ?? "",
    required: rules.fields.includes(key),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onChange({ [key]: e.target.value }),
    className: inputBaseClass,
  });
  const choices = (values: readonly string[]) => (
    <>
      <option value="">Choose one</option>
      {values.map((value) => (
        <option key={value} value={value}>
          {value}
        </option>
      ))}
    </>
  );

  return (
    <fieldset className="border-t border-border-strong pt-gutter-lg first:border-t-0 first:pt-0">
      <legend className="float-left w-full font-mono text-mono-md uppercase text-secondary">
        Team member {String(index + 1).padStart(2, "0")}
        {index === 0 && <span className="text-on-surface-variant"> · Team leader</span>}
      </legend>
      <div className="clear-both grid grid-cols-1 gap-gutter-md pt-gutter-md sm:grid-cols-2">
        <FieldWrapper label="Full name" {...field("full_name")}>
          <input
            {...control("full_name")}
            maxLength={100}
            autoComplete={index === 0 ? "name" : "off"}
          />
        </FieldWrapper>
        <FieldWrapper label="Mobile number" hint="Only the club sees this." {...field("phone")}>
          <input
            {...control("phone")}
            type="tel"
            inputMode="tel"
            maxLength={18}
            autoComplete={index === 0 ? "tel-national" : "off"}
          />
        </FieldWrapper>
        <FieldWrapper label="Roll number" {...field("roll_number")}>
          <input
            {...control("roll_number")}
            maxLength={24}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </FieldWrapper>
        <FieldWrapper label="Year of study" {...field("year_of_study")}>
          <select {...control("year_of_study")}>{choices(YEARS)}</select>
        </FieldWrapper>
        <FieldWrapper label="Branch" {...field("branch")}>
          <select {...control("branch")}>{choices(BRANCHES)}</select>
        </FieldWrapper>
      </div>
    </fieldset>
  );
}

function Roster({ members }: { members: EventTeamMember[] }) {
  return (
    <ol className="flex flex-col">
      {members.map((member, index) => (
        <li
          key={index}
          className="grid grid-cols-[32px_1fr] gap-x-gutter-sm border-t border-soft-border py-gutter-md last:border-b"
        >
          <span className="pt-0.5 font-mono text-mono-md text-secondary">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0">
            <span className="block break-words font-body text-body-md font-semibold text-on-surface">
              {member.full_name}
              {index === 0 && (
                <span className="font-normal text-on-surface-variant"> (team leader)</span>
              )}
            </span>
            <span className="block break-words font-body text-body-sm text-on-surface-variant">
              {[normalizeRoll(member.roll_number), member.year_of_study, member.branch]
                .filter(Boolean)
                .join(" · ")}
            </span>
            {member.phone && (
              <span className="block font-mono text-mono-md text-on-surface-variant">
                {normalizePhone(member.phone)}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Facts({ rows }: { rows: Array<[string, React.ReactNode]> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-gutter-lg sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="border-t border-soft-border py-gutter-sm">
          <dt className="font-mono text-mono-sm uppercase text-outline">{label}</dt>
          <dd className="mt-gutter-xs break-words font-body text-body-md text-on-surface">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function statusText(reg: EventRegistration): string {
  if (reg.status === "cancelled") {
    return "This registration was cancelled. Contact the club if you did not expect this.";
  }
  if (reg.status === "waitlisted") {
    return `The last place was taken just before you submitted, so your team is on the waiting list.${
      reg.payment ? " Your payment details are saved. The club will contact you about them." : ""
    }`;
  }
  if (reg.payment?.status === "rejected") {
    return "The club could not accept your payment details. If the money left your account, contact the club first. Otherwise you can pay online now.";
  }
  if (reg.status === "confirmed") {
    return reg.payment
      ? "Your payment went through and your team has its place."
      : "Your team has its place.";
  }
  if (reg.payment?.status === "verified") {
    return "Your payment went through. The club will confirm your team next.";
  }
  return reg.payment
    ? "Your team registration has been submitted successfully. Your payment details are pending verification by the Build Club team."
    : "Your team registration has been submitted successfully. The Build Club team will review it.";
}

function WhatsAppGroup({ href }: { href: string }) {
  return (
    <section
      aria-label="WhatsApp group"
      data-testid="whatsapp-group"
      className="flex flex-col items-start gap-gutter-md rounded-md border border-border-strong bg-mist-mint p-gutter-lg sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 flex-col gap-gutter-xs">
        <h3 className={subheading}>Join the WhatsApp group</h3>
        <p className={muted}>
          The club posts updates for registered teams there. Send the link to your team members only.
        </p>
      </div>
      <ButtonLink href={href} external className="shrink-0">
        Open WhatsApp group
      </ButtonLink>
    </section>
  );
}

function RegistrationStatus({
  event,
  registration: reg,
  groupLink,
  justSubmitted,
  headingRef,
  onCorrect,
}: {
  event: TeamEventInfo;
  registration: EventRegistration;
  groupLink: string | null;
  justSubmitted: boolean;
  headingRef: React.Ref<HTMLHeadingElement>;
  onCorrect: () => void;
}) {
  const status = overallStatus(reg);
  const members = reg.team_members ?? [];
  const rejected = reg.status === "pending" && reg.payment?.status === "rejected";
  return (
    <section data-testid="team-status" className="step-enter flex flex-col gap-gutter-xl">
      <div className="flex flex-col items-start gap-gutter-md">
        <Badge variant={status.variant}>{status.label}</Badge>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-headline text-headline-lg-mobile text-on-surface outline-none md:text-headline-lg"
        >
          {justSubmitted
            ? reg.status === "confirmed"
              ? "Your team is registered"
              : "Registration submitted" : `Your ${event.title} registration`}
        </h2>
        <p className="max-w-[60ch] font-body text-body-lg text-on-surface-variant">
          {statusText(reg)}
        </p>
        {rejected && (
          <>
            {reg.payment?.rejection_reason && (
              <p className="border-l-4 border-error bg-error-container px-gutter-md py-gutter-md font-body text-body-md text-on-error-container">
                {reg.payment.rejection_reason}
              </p>
            )}
            <Button type="button" onClick={onCorrect}>
              Pay online
            </Button>
          </>
        )}
      </div>
      {reg.status === "confirmed" && reg.pass && (
        <TeamPassCard pass={reg.pass} teamName={reg.team_name ?? ""} />
      )}
      {groupLink && <WhatsAppGroup href={groupLink} />}
      <Facts
        rows={[
          ["Registration reference", <strong key="code">{reg.code ?? reg.id}</strong>],
          ["Event", event.title],
          ["Team", reg.team_name],
          ["Team size", `${members.length} members`],
          ...(reg.payment
            ? ([
                ["Payment", overallStatus({ status: "pending", payment: reg.payment }).label],
                ["Amount", formatRupees(reg.payment.amount)],
                [
                  reg.payment.provider ? "Payment ID" : "Transaction reference",
                  reg.payment.reference,
                ],
              ] as Array<[string, React.ReactNode]>)
            : []),
        ]}
      />
      <div className="flex flex-col gap-gutter-md">
        <h3 className={subheading}>Team members</h3>
        <Roster members={members} />
      </div>
      <div className="flex flex-col items-start gap-gutter-md">
        <p className={muted}>
          Keep the reference. You can come back to this page or open your profile to see the current
          status.
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <ButtonLink href={`/events/${event.slug}`} variant="secondary">
            Back to the event
          </ButtonLink>
          <ButtonLink href="/profile" variant="ghost">
            Open my profile
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function TeamWizard({
  event,
  existing,
  groupLink,
  leader,
  closedReason,
}: {
  event: TeamEventInfo;
  existing: EventRegistration | null;
  /** WhatsApp invitation, only sent along for a registered team. */
  groupLink: string | null;
  leader: { full_name: string; roll_number: string; email: string };
  /** Why no new team can register, or null while registration is open. */
  closedReason: string | null;
}) {
  const router = useRouter();
  const storageKey = `buildclub:team:${event.id}:${leader.email}`;
  const steps = STEPS;

  const [answers, setAnswers] = useState<Answers>(
    () =>
      (!existing && restore(storageKey, event)) ||
      newAnswers(event, { full_name: leader.full_name, roll_number: leader.roll_number })
  );
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  /** What the button is busy with, or null. */
  const [busy, setBusy] = useState<string | null>(null);
  const submitting = busy !== null;
  const inFlight = useRef(false);
  const [submitted, setSubmitted] = useState<EventRegistration | null>(null);
  const [submittedLink, setSubmittedLink] = useState<string | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // After the club decides on the payment, the page brings a newer record than the one sent here
  const current =
    submitted && (!existing || existing.updated_at! < submitted.updated_at!) ? submitted : existing;

  // Fetched while the team reads its answers, so the payment window opens at once
  const readyToPay = Boolean(event.payment) && steps[step] === "review";
  useEffect(() => {
    if (readyToPay) loadCheckout().catch(() => {});
  }, [readyToPay]);

  const showTop = () =>
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: "start" });
    });

  function update(patch: Partial<Answers>, cleared: string[]) {
    const next = { ...answers, ...patch };
    setAnswers(next);
    setErrors((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([path]) => !cleared.some((c) => path.startsWith(c)))
      )
    );
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Private browsing: the answers simply do not survive a reload
    }
  }

  const payload = {
    event_id: event.id,
    submission_key: answers.submissionKey,
    team_name: answers.teamName,
    members: answers.members.slice(0, answers.size),
    custom_responses: answers.responses,
  };

  function findErrors(): Record<string, string> {
    const found = fieldErrorsFrom(
      teamRegistrationSchema(event.rules).safeParse(payload).error
        ?.issues ?? []
    );
    for (const question of event.questions) {
      const value = answers.responses[question.id];
      if (question.required && !(typeof value === "string" ? value.trim() : value)) {
        found[`custom_responses.${question.id}`] =
          question.type === "checkbox" ? "Please tick this box." : `${question.label} is required.`;
      }
    }
    return found;
  }

  function showErrors(found: Record<string, string>, message: string) {
    setErrors(found);
    setFormError(message);
    const first = steps.findIndex((id) => Object.keys(found).some((p) => stepOfError(p) === id));
    if (first >= 0) setStep(first);
    requestAnimationFrame(() => {
      const target = root.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (target) target.focus();
      else root.current?.querySelector<HTMLElement>("[data-form-error]")?.focus();
    });
  }

  function goTo(index: number) {
    setFormError(null);
    setStep(index);
    showTop();
  }

  function next() {
    const found = Object.fromEntries(
      Object.entries(findErrors()).filter(([path]) => steps.indexOf(stepOfError(path)) <= step)
    );
    const count = Object.keys(found).length;
    if (count > 0) {
      showErrors(found, count === 1 ? "One field needs attention." : `${count} fields need attention.`);
      return;
    }
    setErrors({});
    goTo(step + 1);
  }

  async function submit() {
    // The ref also stops a second click before the disabled state has been drawn
    if (inFlight.current) return;
    const found = findErrors();
    if (Object.keys(found).length > 0) {
      showErrors(found, "Some details still need attention.");
      return;
    }
    inFlight.current = true;
    setFormError(null);
    setBusy(event.payment ? "Opening payment" : "Submitting");
    try {
      const reply = await send(event.payment ? "/api/create-order" : "/api/registrations/team", payload);
      if (reply.registration) finish(reply);
      else if (reply.order_id) await pay(reply);
      else {
        showErrors(
          reply.fieldErrors ?? {},
          reply.error ?? "Your registration could not be sent. Try again."
        );
      }
    } catch {
      showErrors(
        {},
        "Could not reach the server. Your answers are still here, so try again. You will not be registered twice."
      );
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  async function send(address: string, body: unknown): Promise<ServerReply> {
    const res = await fetch(address, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as ServerReply;
    return res.ok ? json : { error: json.error, fieldErrors: json.fieldErrors, status: res.status };
  }

  function finish(reply: ServerReply) {
    sessionStorage.removeItem(storageKey);
    setSubmitted(reply.registration!);
    setSubmittedLink(reply.groupLink ?? null);
    setCorrecting(false);
    showTop();
    // Pages kept by the browser still show the state from before
    router.refresh();
  }

  async function pay(order: ServerReply) {
    const result = await payWithRazorpay({
      order: {
        order_id: order.order_id!,
        amount: order.amount!,
        currency: order.currency!,
        key_id: order.key_id!,
      },
      description: `${event.title}, team ${answers.teamName.trim()}`,
      prefill: {
        name: answers.members[0].full_name.trim(),
        email: leader.email,
        contact: normalizePhone(answers.members[0].phone ?? ""),
      },
    }).catch(() => null);
    if (!result) {
      showErrors({}, "The payment window could not be opened. Check your connection and try again.");
      return;
    }
    if (!result.paid) {
      showErrors(
        {},
        `${result.reason ? `${result.reason} ` : ""}Your team is not registered yet, because the payment was not completed. Press Pay to try again. If money has already left your account, press it too: earlier payments are checked first, so you never pay twice.`
      );
      return;
    }
    setBusy("Confirming payment");
    for (let attempt = 1; ; attempt += 1) {
      const reply = await send("/api/verify-payment", result.proof).catch(
        (): ServerReply => ({ status: 503 })
      );
      if (reply.registration) return finish(reply);
      if ((reply.status ?? 500) < 500 || attempt === 3) {
        showErrors(
          {},
          reply.error && (reply.status ?? 500) < 500
            ? reply.error
            : `Your payment went through, but this page could not reach the club's server. Reload the page to finish. You will not pay again. Payment ID: ${result.proof.razorpay_payment_id}`
        );
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    }
  }

  if (current && !correcting) {
    return (
      <div ref={root} className="scroll-mt-24">
        <RegistrationStatus
          event={event}
          registration={current}
          groupLink={current === submitted ? submittedLink : groupLink}
          // The refreshed page may already have brought the same record from the server
          justSubmitted={current.updated_at === submitted?.updated_at}
          headingRef={heading}
          onCorrect={() => {
            setAnswers(answersFrom(event, current));
            setErrors({});
            setFormError(null);
            setCorrecting(true);
            setStep(steps.indexOf("review"));
            showTop();
          }}
        />
      </div>
    );
  }

  if (closedReason && !correcting) {
    return <p className={muted}>{closedReason} No team is registered with your account.</p>;
  }

  const id = steps[step];
  const title = (text: string, intro: React.ReactNode) => (
    <div className="flex flex-col gap-gutter-xs">
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-headline text-headline-md text-on-surface outline-none"
      >
        {text}
      </h2>
      <p className={cn(muted, "max-w-[60ch]")}>{intro}</p>
    </div>
  );
  const { min, max } = event.rules;
  const sizes = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const editButton = (target: StepId, label: string) => (
    <button
      type="button"
      onClick={() => goTo(steps.indexOf(target))}
      className="min-h-[44px] shrink-0 font-label text-label-lg text-secondary underline underline-offset-4"
    >
      Edit<span className="sr-only"> {label}</span>
    </button>
  );

  return (
    <div ref={root} className="flex scroll-mt-24 flex-col gap-gutter-xl">
      <Progress current={step} paid={Boolean(event.payment)} />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (id === "review") void submit();
          else next();
        }}
        className="flex flex-col gap-gutter-xl"
      >
        <div key={id} className="step-enter flex flex-col gap-gutter-xl">
          {id === "team" && (
            <>
              {title("Team details", "Choose a name and say how many of you are taking part.")}
              <FieldWrapper label="Team name" htmlFor="team-name" required error={errors.team_name}>
                <input
                  id="team-name"
                  value={answers.teamName}
                  required
                  maxLength={60}
                  autoComplete="off"
                  onChange={(e) => update({ teamName: e.target.value }, ["team_name"])}
                  className={cn(inputBaseClass, "sm:max-w-md")}
                />
              </FieldWrapper>
              <fieldset>
                <legend className="font-label text-label-lg text-on-surface">
                  Number of team members
                </legend>
                <div className="mt-gutter-sm flex flex-wrap gap-gutter-sm">
                  {sizes.map((size) => (
                    <label
                      key={size}
                      className={cn(
                        "relative inline-flex min-h-[48px] min-w-[112px] cursor-pointer items-center justify-center rounded border px-gutter-md font-label text-label-lg transition-colors duration-state-change has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2",
                        answers.size === size
                          ? "border-primary bg-primary text-on-primary"
                          : "border-border-strong bg-surface text-on-surface hover:bg-mist-mint"
                      )}
                    >
                      <input
                        type="radio"
                        name="team-size"
                        value={size}
                        checked={answers.size === size}
                        onChange={() => update({ size }, ["members"])}
                        className="absolute inset-0 cursor-pointer opacity-0"
                      />
                      {size} {size === 1 ? "member" : "members"}
                    </label>
                  ))}
                </div>
                <p className="mt-gutter-sm font-body text-body-sm text-outline">
                  Including you.
                  {sizes.length > 1 && " If you change this later, the details you entered are kept."}
                </p>
              </fieldset>
              <CustomQuestionFields
                fields={event.questions}
                values={answers.responses}
                errors={Object.fromEntries(
                  event.questions.map((q) => [q.id, errors[`custom_responses.${q.id}`]])
                )}
                onChange={(question, value) =>
                  update({ responses: { ...answers.responses, [question]: value } }, [
                    `custom_responses.${question}`,
                  ])
                }
              />
            </>
          )}

          {id === "members" && (
            <>
              {title(
                "Team members",
                "Use each person’s name and roll number as the college has them, and a mobile number the club can reach. Member 01 is the team leader: you."
              )}
              {errors.members && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {errors.members}
                </p>
              )}
              <div className="flex flex-col gap-gutter-xl">
                {answers.members.slice(0, answers.size).map((member, index) => (
                  <MemberFields
                    key={index}
                    index={index}
                    member={member}
                    rules={event.rules}
                    errors={errors}
                    onChange={(patch) =>
                      update(
                        {
                          members: answers.members.map((m, i) =>
                            i === index ? { ...m, ...patch } : m
                          ),
                        },
                        Object.keys(patch).map((key) => `members.${index}.${key}`)
                      )
                    }
                  />
                ))}
              </div>
            </>
          )}

          {id === "review" && (
            <>
              {title(
                event.payment ? "Review and pay" : "Review and submit",
                "Check everything once more. You can still change it."
              )}
              <section className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-md">
                  <h3 className={subheading}>Team</h3>
                  {editButton("team", "team details")}
                </div>
                <Facts
                  rows={[
                    ["Event", event.title],
                    ["Team name", answers.teamName.trim()],
                    ["Team size", `${answers.size} members`],
                    ...event.questions
                      .filter((q) => answers.responses[q.id])
                      .map((q): [string, string] => [
                        q.label,
                        answers.responses[q.id] === true ? "Yes" : String(answers.responses[q.id]),
                      ]),
                  ]}
                />
              </section>
              <section className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-md">
                  <h3 className={subheading}>Team members</h3>
                  {editButton("members", "team members")}
                </div>
                <Roster members={answers.members.slice(0, answers.size)} />
              </section>
              {event.payment && (
                <section className="flex flex-col gap-gutter-md bg-mist-mint p-gutter-lg">
                  <div className="flex flex-wrap items-end justify-between gap-gutter-md">
                    <div>
                      <h3 className={subheading}>Registration fee</h3>
                      <p className={muted}>One payment for the whole team</p>
                    </div>
                    <p
                      data-testid="payment-amount"
                      className="poster font-display text-display-md-mobile tabular-nums text-on-surface"
                    >
                      {formatRupees(event.payment.amount)}
                    </p>
                  </div>
                  {event.payment.instructions && (
                    <p className={cn(muted, "whitespace-pre-line")}>{event.payment.instructions}</p>
                  )}
                  <p className={cn(muted, "max-w-[60ch]")}>
                    You pay in a secure Razorpay window. Build Club never sees your card or UPI
                    details, and never asks you for a PIN, an OTP or a password.
                  </p>
                </section>
              )}
            </>
          )}
        </div>

        {formError && (
          <p
            role="alert"
            data-form-error
            tabIndex={-1}
            className="flex items-start gap-gutter-sm font-body text-body-md font-semibold text-error outline-none"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-gutter-sm border-t border-soft-border pt-gutter-lg sm:flex-row sm:justify-between">
          {step > 0 ? (
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => goTo(step - 1)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
          ) : (
            <span className="hidden sm:block" />
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {busy}
              </>
            ) : id === "review" ? (
              event.payment ? `Pay ${formatRupees(event.payment.amount)}` : "Submit registration"
            ) : (
              <>
                Continue to {stepLabel(steps[step + 1], Boolean(event.payment)).toLowerCase()}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

const nothing = () => () => {};

/** Waits for the browser, because the saved answers only exist there. */
export function TeamRegistration(props: React.ComponentProps<typeof TeamWizard>) {
  const ready = useSyncExternalStore(
    nothing,
    () => true,
    () => false
  );
  if (!ready) return <p className={muted}>Loading the registration form…</p>;
  return <TeamWizard {...props} />;
}
