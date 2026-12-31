/** Opens Razorpay's payment window in the browser. Card and UPI details never touch this site. */
export interface PaymentProof {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface CheckoutWindow {
  open: () => void;
  on: (event: "payment.failed", run: (reply: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => CheckoutWindow;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<void> | null = null;

export function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      // The next attempt starts afresh
      script.remove();
      loading = null;
      reject(new Error("checkout.js could not be loaded"));
    };
    document.head.append(script);
  });
  return loading;
}

export type CheckoutResult =
  | { paid: true; proof: PaymentProof }
  /** Closed by the student. `reason` is the last thing that went wrong inside the window, if any. */
  | { paid: false; reason: string | null };

export async function payWithRazorpay(options: {
  order: { order_id: string; amount: number; currency: string; key_id: string };
  description: string;
  prefill: { name: string; email: string; contact: string };
}): Promise<CheckoutResult> {
  await loadCheckout();
  const { order } = options;
  return new Promise((resolve) => {
    let reason: string | null = null;
    const checkout = new window.Razorpay!({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: "Build Club",
      description: options.description,
      prefill: options.prefill,
      theme: { color: "#123837" },
      handler: (proof: PaymentProof) => resolve({ paid: true, proof }),
      modal: { ondismiss: () => resolve({ paid: false, reason }) },
    });
    // The window stays open after a failure, so another card or app can be tried right there
    checkout.on("payment.failed", (reply) => {
      reason = reply.error?.description ?? "The payment failed.";
    });
    checkout.open();
  });
}
