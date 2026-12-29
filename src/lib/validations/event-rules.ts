import type { ClubEvent } from "@/lib/types/domain";

/**
 * Rules that compare several fields of an event. The editor and the server share them, so a problem
 * shows next to the field and can never be saved by skipping the editor.
 */
export function eventRuleErrors(event: Partial<ClubEvent>): Record<string, string> {
  const errors: Record<string, string> = {};
  const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);

  if (time(event.ends_at) < time(event.starts_at)) {
    errors.ends_at = "The event cannot end before it starts.";
  }
  if (time(event.registration_closes_at) <= time(event.registration_opens_at)) {
    errors.registration_closes_at = "Registration must close after it opens.";
  }
  if (event.team_enabled && Number(event.team_max_size) < Number(event.team_min_size)) {
    errors.team_max_size = "The largest team cannot be smaller than the smallest team.";
  }
  if (event.payment_enabled && !event.team_enabled) {
    errors.payment_enabled = "Payment collection works with team registration. Turn that on first.";
  }
  // An event can be announced while the fee is still open, but registration cannot start: nobody
  // may be asked to pay before the club has said how much and where to
  if (event.payment_enabled && event.is_published && event.registration_status !== "closed") {
    if (!event.payment_amount) errors.payment_amount = "Enter the registration fee.";
    if (!event.payment_qr) errors.payment_qr = "Upload the payment QR code.";
  }
  return errors;
}
