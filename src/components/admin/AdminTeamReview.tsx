"use client";

import React, { useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import type { SaveResult } from "@/components/admin/AdminEventEditor";
import { TeamPassCard } from "@/components/events/TeamPassCard";
import { Field } from "@/components/admin/EditorFields";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClass } from "@/components/ui/Button";
import type { ClubEvent, EventRegistration, RegistrationApprovalStatus } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import { formatIst } from "@/lib/utilities/event-time";
import {
  PAYMENT_STATUS,
  REGISTRATION_STATUS,
  formatRupees,
} from "@/lib/utilities/registration-status";

const HISTORY = {
  submitted: "Payment details submitted",
  pending: "Set back to pending",
  verified: "Payment verified",
  rejected: "Payment rejected",
} as const;

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 border-t border-border py-2">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="break-words text-sm font-semibold text-text-primary">{children}</dd>
    </div>
  );
}

/** One team registration: the team, its payment, the decision and the staff notes. */
export function AdminTeamReview({
  registration: reg,
  event,
  busy,
  canUpdate,
  onUpdate,
  onClose,
}: {
  registration: EventRegistration;
  event: ClubEvent | undefined;
  busy: boolean;
  canUpdate: boolean;
  onUpdate: (payload: Record<string, unknown>, message: string) => Promise<SaveResult>;
  onClose: () => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState(reg.internal_notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string>();
  const payment = reg.payment;
  const members = reg.team_members ?? [];
  const questions = new Map((event?.custom_fields ?? []).map((q) => [q.id, q.label]));
  const answers = Object.entries(reg.custom_responses ?? {}).filter(([, value]) => value !== "");
  const cancelled = reg.status === "cancelled";

  async function update(payload: Record<string, unknown>, message: string) {
    setError(null);
    const result = await onUpdate(payload, message);
    if (!result.ok) setError(result.error ?? "The change could not be saved.");
    return result.ok;
  }

  async function reject(e: React.FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setFieldError("Tell the team what to correct, in a few words.");
      return;
    }
    if (
      await update({ payment_decision: "rejected", rejection_reason: reason }, "Payment rejected.")
    ) {
      setRejecting(false);
      setReason("");
    }
  }

  return (
    <AdminDialog label={`Registration of ${reg.team_name}`} onClose={onClose}>
      <div className="flex max-h-full w-full max-w-3xl flex-col rounded-md border border-border bg-surface">
        <div className="flex items-start justify-between gap-4 border-b border-border p-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="break-words font-display text-xl font-semibold">{reg.team_name}</h3>
            <p className="break-words font-mono text-xs text-text-muted">{reg.code ?? reg.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-border hover:bg-surface-secondary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          tabIndex={0}
          role="group"
          aria-label="Registration details"
          className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain p-4 sm:p-6"
        >
          {error && (
            <p role="alert" className="text-sm font-semibold text-status-error">
              {error}
            </p>
          )}

          <dl className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            <Fact label="Event">{event?.title ?? reg.event_title}</Fact>
            <Fact label="Registration status">
              <Badge variant={REGISTRATION_STATUS[reg.status].variant}>
                {REGISTRATION_STATUS[reg.status].label}
              </Badge>
            </Fact>
            <Fact label="Submitted">{formatIst(reg.created_at)}</Fact>
            <Fact label="Registered by">{reg.email}</Fact>
            {answers.map(([id, value]) => (
              <Fact key={id} label={questions.get(id) ?? id}>
                {typeof value === "boolean" ? (value ? "Yes" : "No") : value}
              </Fact>
            ))}
          </dl>

          <section>
            <h4 className="font-display text-lg font-semibold">
              {members.length} team {members.length === 1 ? "member" : "members"}
            </h4>
            <ol className="mt-2">
              {members.map((member, index) => (
                <li
                  key={index}
                  className="grid grid-cols-[32px_1fr] gap-x-2 border-t border-border py-2 text-sm"
                >
                  <span className="font-mono text-text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 break-words">
                    <span className="font-semibold">{member.full_name}</span>
                    {index === 0 && " (team leader)"}
                    <span className="block text-text-secondary">
                      {[member.roll_number, member.year_of_study, member.branch]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {member.phone && (
                      <a
                        href={`tel:+91${member.phone}`}
                        className="inline-flex min-h-[28px] items-center font-mono text-accent-text underline underline-offset-4"
                      >
                        {member.phone}
                      </a>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {reg.status === "confirmed" && reg.pass && (
            <TeamPassCard pass={reg.pass} teamName={reg.team_name ?? ""} />
          )}

          {payment && (
            <section aria-label="Payment" className="border-t border-border-strong pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-lg font-semibold">Payment</h4>
                <Badge variant={PAYMENT_STATUS[payment.status].variant}>
                  {PAYMENT_STATUS[payment.status].label}
                </Badge>
              </div>
              <div
                className={cn(
                  "mt-3 grid grid-cols-1 gap-5",
                  payment.proof_id && "sm:grid-cols-[220px_1fr]"
                )}
              >
                {payment.proof_id && (
                <a
                  href={`/api/registrations/payment-proof/${payment.proof_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col gap-2 text-sm font-semibold text-accent-text underline underline-offset-4"
                >
                  {/* Private file: it must not pass through the public image optimizer */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/registrations/payment-proof/${payment.proof_id}`}
                    alt={`Payment screenshot of ${reg.team_name}`}
                    className="h-64 w-full rounded border border-border bg-surface-secondary object-contain"
                  />
                  <span className="inline-flex items-center gap-1">
                    Open full size <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
                )}
                <div className="flex min-w-0 flex-col gap-4">
                  <dl>
                    <Fact label={payment.provider ? "Paid with Razorpay" : "Fee at submission"}>
                      {formatRupees(payment.amount)}
                    </Fact>
                    {payment.order_id && (
                      <Fact label="Order ID">
                        <span className="font-mono">{payment.order_id}</span>
                      </Fact>
                    )}
                    <Fact label={payment.provider ? "Payment ID" : "Transaction reference"}>
                      <span className="font-mono">{payment.reference}</span>
                    </Fact>
                    {payment.rejection_reason && (
                      <Fact label="Reason for rejection">{payment.rejection_reason}</Fact>
                    )}
                  </dl>
                  {payment.provider && (
                    <p className="text-sm text-text-secondary">
                      Razorpay confirmed this payment. To return the money, refund it in the Razorpay
                      dashboard, then cancel the registration here.
                    </p>
                  )}
                  {canUpdate && !cancelled && !rejecting && !payment.provider && (
                    <>
                      {payment.status === "pending" && (
                        <p className="text-sm text-text-secondary">
                          Check that this reference and amount arrived in the club’s account. A
                          screenshot alone is not proof.
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {payment.status !== "verified" && (
                          <Button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void update({ payment_decision: "verified" }, "Payment verified.")
                            }
                          >
                            Verify payment
                          </Button>
                        )}
                        {payment.status !== "rejected" && (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => {
                              setFieldError(undefined);
                              setRejecting(true);
                            }}
                          >
                            Reject payment
                          </Button>
                        )}
                        {payment.status !== "pending" && (
                          <Button
                            type="button"
                            variant="tertiary"
                            disabled={busy}
                            onClick={() =>
                              void update(
                                { payment_decision: "pending" },
                                "Payment is pending verification again."
                              )
                            }
                          >
                            Set back to pending
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                  {rejecting && (
                    <form noValidate onSubmit={(e) => void reject(e)} className="flex flex-col gap-3">
                      <Field
                        label="Reason for rejection"
                        hint="The team sees this and can then pay online."
                        rows={3}
                        required
                        maxLength={500}
                        value={reason}
                        error={fieldError}
                        onChange={(value) => {
                          setReason(value);
                          setFieldError(undefined);
                        }}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" variant="danger" disabled={busy}>
                          Reject payment
                        </Button>
                        <Button type="button" variant="tertiary" onClick={() => setRejecting(false)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
              <h5 className="mt-5 text-sm font-semibold">Payment history</h5>
              <ol className="mt-1 text-sm text-text-secondary">
                {(payment.history ?? []).map((entry, index) => (
                  <li key={index} className="break-words border-t border-border py-2">
                    {HISTORY[entry.action]}, {formatIst(entry.at)}, {entry.by}
                    {entry.reason && <span className="block">“{entry.reason}”</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="flex flex-col gap-4 border-t border-border-strong pt-5">
            <Field
              className="sm:max-w-xs"
              label="Registration status"
              hint={
                payment && payment.status !== "verified"
                  ? "A team can be confirmed once its payment is verified."
                  : undefined
              }
              value={reg.status}
              options={(Object.keys(REGISTRATION_STATUS) as RegistrationApprovalStatus[]).map(
                (value) => ({ value, label: REGISTRATION_STATUS[value].label })
              )}
              onChange={(status) => {
                if (canUpdate && !busy) void update({ status }, "Registration status updated.");
              }}
            />
            <Field
              label="Internal notes"
              hint="Only club staff can see these."
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={setNotes}
            />
            {canUpdate && (
              <button
                type="button"
                disabled={busy || notes.trim() === (reg.internal_notes ?? "")}
                onClick={() => void update({ internal_notes: notes.trim() || null }, "Notes saved.")}
                className={buttonClass("secondary", "md", "w-fit")}
              >
                Save notes
              </button>
            )}
          </section>
        </div>
      </div>
    </AdminDialog>
  );
}
