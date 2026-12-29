import type { EventRegistration, PaymentStatus } from "@/lib/types/domain";

type Variant = "success" | "warning" | "error" | "neutral";

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; variant: Variant }> = {
  pending: { label: "Pending verification", variant: "warning" },
  verified: { label: "Verified", variant: "success" },
  rejected: { label: "Rejected", variant: "error" },
};

export const REGISTRATION_STATUS: Record<
  EventRegistration["status"],
  { label: string; variant: Variant }
> = {
  pending: { label: "Submitted", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "success" },
  waitlisted: { label: "Waitlisted", variant: "warning" },
  cancelled: { label: "Cancelled", variant: "error" },
};

/** One status that sums up both the registration and its payment. */
export function overallStatus(reg: Pick<EventRegistration, "status" | "payment">): {
  label: string;
  variant: Variant;
} {
  if (reg.status !== "pending" || !reg.payment) return REGISTRATION_STATUS[reg.status];
  return {
    pending: { label: "Payment pending verification", variant: "warning" as const },
    verified: { label: "Payment verified", variant: "success" as const },
    rejected: { label: "Payment rejected", variant: "error" as const },
  }[reg.payment.status];
}

export const formatRupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
