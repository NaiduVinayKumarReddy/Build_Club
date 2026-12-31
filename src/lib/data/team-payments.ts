import { randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";
import {
  checkTeam,
  storeTeam,
  teamGroupLink,
  teamPlacesTaken,
  toMemberRegistration,
  type TeamDetails,
  type TeamOwner,
  type TeamResult,
} from "@/lib/data/team-registrations";
import {
  MIN_PAISE,
  RazorpayError,
  createOrder,
  findOrderPayment,
  isPaymentSigned,
  paymentMode,
} from "@/lib/payments/razorpay";
import type { ClubEvent, EventRegistration } from "@/lib/types/domain";

/**
 * A team on its way through the payment. Its answers are stored before any money moves, so a team
 * that paid and then lost its connection still gets its place.
 */
export interface PaymentOrder {
  order_id: string;
  event_id: string;
  owner: TeamOwner;
  /** Fee in rupees, fixed when the order was made. */
  amount: number;
  currency: string;
  /** Cleared once the registration holds the answers. */
  team: TeamDetails | null;
  status: "created" | "paid";
  payment_id: string | null;
  registration_id: string | null;
  created_at: string;
  updated_at: string;
  /** Orders nobody paid are removed by the database. */
  expires_at?: Date;
}

const UNPAID_ORDER_MS = 30 * 24 * 60 * 60 * 1000;
const orders = (db: Db) => db.collection<PaymentOrder>("payment_orders");

export type StartResult =
  | Extract<TeamResult, { ok: false }>
  | { ok: true; order: { order_id: string; amount: number; currency: string } }
  | { ok: true; registration: EventRegistration; groupLink: string | null };

const paidTwice = (paymentId: string) =>
  `Your team already has a registration, so this second payment was not needed. Send the club this payment ID for a refund: ${paymentId}`;

/** Turns a paid order into the team's registration. Safe to call again and again. */
async function completeOrder(db: Db, order: PaymentOrder, paymentId: string): Promise<TeamResult> {
  const regs = db.collection<EventRegistration>("event_registrations");
  const find = () =>
    regs.findOne(
      { event_id: order.event_id, email: order.owner.email },
      { projection: { _id: 0 } }
    );
  const answer = async (reg: EventRegistration, created: boolean): Promise<TeamResult> => ({
    ok: true,
    registration: toMemberRegistration(reg),
    created,
    groupLink: await teamGroupLink(db, reg),
  });

  const existing = await find();
  if (existing?.payment?.order_id === order.order_id) return answer(existing, false);
  const replaces = existing?.status === "pending" && existing.payment?.status === "rejected";
  if (existing && !replaces) {
    await orders(db).updateOne(
      { order_id: order.order_id },
      { $set: { status: "paid", payment_id: paymentId }, $unset: { expires_at: "" } }
    );
    return { ok: false, status: 409, error: paidTwice(paymentId) };
  }

  const event = await db
    .collection<ClubEvent>("events")
    .findOne({ id: order.event_id }, { projection: { _id: 0 } });
  if (!event || !order.team) {
    return {
      ok: false,
      status: 409,
      error: `This event is no longer available. Send the club your payment ID: ${paymentId}`,
    };
  }

  const now = new Date().toISOString();
  const full =
    !existing && Boolean(event.capacity) && (await teamPlacesTaken(db, event.id)) >= event.capacity!;
  const stored = await storeTeam(db, {
    event,
    owner: order.owner,
    team: order.team,
    existing,
    status: full ? "waitlisted" : event.payment_confirms === false ? "pending" : "confirmed",
    payment: {
      provider: "razorpay",
      order_id: order.order_id,
      amount: order.amount,
      reference: paymentId,
      reference_key: paymentId,
      status: "verified",
      submitted_at: now,
      reviewed_by: null,
      reviewed_at: now,
      rejection_reason: null,
      history: [
        ...(existing?.payment?.history ?? []),
        { at: now, by: "Razorpay", action: "verified" },
      ],
    },
  });
  if (!stored.ok) {
    // The browser and the page may both have completed the same order at this very moment
    const saved = await find();
    return saved?.payment?.order_id === order.order_id ? answer(saved, false) : stored;
  }
  await orders(db).updateOne(
    { order_id: order.order_id },
    {
      $set: {
        status: "paid",
        payment_id: paymentId,
        registration_id: stored.registration.id,
        team: null,
        updated_at: now,
      },
      $unset: { expires_at: "" },
    }
  );
  return answer(stored.registration, stored.created);
}

/** Looks up with Razorpay whether an order that looks unpaid here was paid after all. */
async function completeEarlierPayment(
  db: Db,
  eventId: string,
  email: string
): Promise<{ done: TeamResult | null; open: PaymentOrder[] }> {
  const open = await orders(db)
    .find(
      { event_id: eventId, "owner.email": email, status: "created" },
      { projection: { _id: 0 } }
    )
    .sort({ created_at: -1 })
    .limit(5)
    .toArray();
  const payments = await Promise.all(open.map((order) => findOrderPayment(order.order_id)));
  const paid = payments.findIndex(Boolean);
  return {
    done: paid < 0 ? null : await completeOrder(db, open[paid] as PaymentOrder, payments[paid]!),
    open: open as PaymentOrder[],
  };
}

/** Checks the team, keeps it and opens an order for the fee the club has set. */
export async function startTeamPayment(
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<StartResult> {
  if (!isMongoConfigured()) {
    return { ok: false, status: 503, error: "Registration is unavailable right now." };
  }
  const db = await getMongoDb();
  const checked = await checkTeam(db, member, body);
  try {
    // A team that paid and came back must never be asked to pay again
    const eventId = typeof body.event_id === "string" ? body.event_id : "";
    const owner: TeamOwner = {
      id: member.id,
      email: member.email.toLowerCase(),
      roll_number: member.rollNumber,
    };
    const earlier =
      paymentMode() === "off"
        ? { done: null, open: [] }
        : await completeEarlierPayment(db, eventId, owner.email);
    if (earlier.done) {
      return earlier.done.ok
        ? {
            ok: true,
            registration: earlier.done.registration,
            groupLink: earlier.done.groupLink ?? null,
          }
        : earlier.done;
    }
    if (!checked.ok) return checked;
    const { event, existing, team } = checked;
    if (!event.payment_enabled) {
      return { ok: false, status: 400, error: "This event has no registration fee." };
    }
    const fee = event.payment_amount ?? 0;
    const paise = Math.round(fee * 100);
    if (paise < MIN_PAISE || paymentMode() === "off") {
      return {
        ok: false,
        status: 400,
        error: "Payment for this event is not set up yet. Please try again later.",
      };
    }
    // Told before the team pays, not after
    if (!existing && event.capacity && (await teamPlacesTaken(db, event.id)) >= event.capacity) {
      return { ok: false, status: 409, error: "All team places are taken." };
    }

    const now = new Date().toISOString();
    const expires_at = new Date(Date.now() + UNPAID_ORDER_MS);
    const reusable = earlier.open.find((order) => order.amount === fee);
    if (reusable) {
      const kept = await orders(db).updateOne(
        { order_id: reusable.order_id, status: "created" },
        { $set: { team, owner, updated_at: now, expires_at } }
      );
      if (kept.matchedCount === 1) {
        return {
          ok: true,
          order: { order_id: reusable.order_id, amount: paise, currency: reusable.currency },
        };
      }
    }
    const order = await createOrder({
      paise,
      receipt: `team-${randomUUID().slice(0, 18)}`,
      event: event.title.slice(0, 200),
    });
    await orders(db).insertOne({
      order_id: order.id,
      event_id: event.id,
      owner,
      amount: fee,
      currency: order.currency,
      team,
      status: "created",
      payment_id: null,
      registration_id: null,
      created_at: now,
      updated_at: now,
      expires_at,
    });
    return {
      ok: true,
      order: { order_id: order.id, amount: order.amount, currency: order.currency },
    };
  } catch (err) {
    if (err instanceof RazorpayError) return { ok: false, status: err.status, error: err.message };
    throw err;
  }
}

/** Registers the team, but only when the payment carries Razorpay's signature for its order. */
export async function confirmTeamPayment(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<TeamResult> {
  if (!isPaymentSigned(input.orderId, input.paymentId, input.signature)) {
    return {
      ok: false,
      status: 400,
      error: "This payment could not be verified, so nothing was registered. Contact the club.",
    };
  }
  const db = await getMongoDb();
  const order = await orders(db).findOne({ order_id: input.orderId }, { projection: { _id: 0 } });
  if (!order) {
    return {
      ok: false,
      status: 404,
      error: `No team belongs to this payment. Send the club your payment ID: ${input.paymentId}`,
    };
  }
  return completeOrder(db, order as PaymentOrder, input.paymentId);
}

/** For the registration page: finishes a payment whose browser never came back. */
export async function recoverTeamPayment(eventId: string, email: string): Promise<void> {
  if (paymentMode() === "off") return;
  try {
    await completeEarlierPayment(await getMongoDb(), eventId, email.toLowerCase());
  } catch (err) {
    if (!(err instanceof RazorpayError)) throw err;
  }
}
