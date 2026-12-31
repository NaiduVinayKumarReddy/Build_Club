import { createHmac, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";

/** Razorpay takes no payment below one rupee. */
export const MIN_PAISE = 100;
const TIMEOUT_MS = 12_000;

export class RazorpayError extends Error {
  constructor(
    message: string,
    /** 401 when Razorpay does not accept the club's keys, otherwise 500. */
    readonly status: 401 | 500
  ) {
    super(message);
  }
}

function keys(): { id: string; secret: string } | null {
  const id = process.env.RAZORPAY_KEY_ID?.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

/** "test" moves no real money: the club has to see that before it opens registration. */
export function paymentMode(): "off" | "test" | "live" {
  const pair = keys();
  if (!pair) return "off";
  return pair.id.startsWith("rzp_live_") ? "live" : "test";
}

/** The key id is public. The secret never leaves this file. */
export const publicKeyId = () => keys()?.id ?? "";

async function call<T>(run: (client: Razorpay) => Promise<T>): Promise<T> {
  const pair = keys();
  if (!pair) throw new RazorpayError("Online payment is not set up yet.", 500);
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      run(new Razorpay({ key_id: pair.id, key_secret: pair.secret })),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Razorpay did not answer in time.")), TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    const reply = err as { statusCode?: number; error?: { description?: string }; message?: string };
    console.error("[payment] Razorpay:", reply.statusCode ?? "", reply.error?.description ?? reply.message);
    throw reply.statusCode === 401
      ? new RazorpayError("Razorpay did not accept the club's payment keys. Tell the club.", 401)
      : new RazorpayError("The payment service could not be reached. Try again in a minute.", 500);
  } finally {
    clearTimeout(timer);
  }
}

export async function createOrder(input: { paise: number; receipt: string; event: string }) {
  const order = await call((client) =>
    client.orders.create({
      amount: input.paise,
      currency: "INR",
      receipt: input.receipt,
      // Money that is only reserved would go back to the student after a few days
      payment_capture: true,
      notes: { event: input.event },
    })
  );
  return { id: order.id, amount: Number(order.amount), currency: order.currency };
}

/** The payment that paid an order, or null while nobody has. */
export async function findOrderPayment(orderId: string): Promise<string | null> {
  const list = await call((client) => client.orders.fetchPayments(orderId));
  return list.items.find((payment) => payment.status === "captured")?.id ?? null;
}

/** Only Razorpay and this server know the secret, so nobody else can sign a payment. */
export function isPaymentSigned(orderId: string, paymentId: string, signature: string): boolean {
  const pair = keys();
  if (!pair) return false;
  const expected = createHmac("sha256", pair.secret).update(`${orderId}|${paymentId}`).digest();
  const given = Buffer.from(/^[0-9a-f]{64}$/i.test(signature) ? signature : "", "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
