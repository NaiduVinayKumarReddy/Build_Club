import { createHmac, randomBytes } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";

export interface RazorpayStub {
  port: number;
  keyId: string;
  secret: string;
  orders: Array<{ id: string; amount: number; currency: string; receipt: string }>;
  /** Makes every request fail with this status until it is null again. */
  failWith: number | null;
  /** Pays an order and returns what Razorpay hands to the browser. */
  pay: (orderId: string) => {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
  stop: () => void;
}

/** Stands in for Razorpay's order service. Signs with a secret that exists for one test run only. */
export async function startRazorpayStub(): Promise<RazorpayStub> {
  const keyId = "rzp_test_automated";
  const secret = randomBytes(18).toString("hex");
  const payments = new Map<string, Array<{ id: string; status: string }>>();
  const orders: RazorpayStub["orders"] = [];

  const server = http.createServer(async (req, res) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    const reply = (status: number, body: unknown) =>
      res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    const allowed =
      req.headers.authorization === `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}`;
    if (stub.failWith || !allowed) {
      return reply(stub.failWith ?? 401, { error: { description: "Refused by the stand-in" } });
    }
    if (req.method === "POST" && req.url === "/v1/orders") {
      const order = { ...JSON.parse(text), id: `order_${randomBytes(7).toString("hex")}` };
      orders.push(order);
      return reply(200, order);
    }
    const id = /^\/v1\/orders\/(\w+)\/payments$/.exec(req.url ?? "")?.[1];
    if (id) return reply(200, { items: payments.get(id) ?? [] });
    return reply(404, { error: { description: "Unknown address" } });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  const stub: RazorpayStub = {
    port: (server.address() as AddressInfo).port,
    keyId,
    secret,
    orders,
    failWith: null,
    pay(orderId) {
      const id = `pay_${randomBytes(7).toString("hex")}`;
      payments.set(orderId, [
        { id: `pay_failed${orderId}`, status: "failed" },
        { id, status: "captured" },
      ]);
      return {
        razorpay_order_id: orderId,
        razorpay_payment_id: id,
        razorpay_signature: createHmac("sha256", secret).update(`${orderId}|${id}`).digest("hex"),
      };
    },
    stop: () => void server.close(),
  };
  return stub;
}
