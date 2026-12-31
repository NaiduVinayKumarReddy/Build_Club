import { createHmac } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isPaymentSigned, paymentMode, publicKeyId } from "@/lib/payments/razorpay";

const sign = (text: string, secret = "s3cret") => createHmac("sha256", secret).update(text).digest("hex");

beforeEach(() => {
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_abc");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "s3cret");
});
afterEach(() => vi.unstubAllEnvs());

it("accepts only the signature of exactly this order and payment", () => {
  const good = sign("order_1|pay_1");
  expect(isPaymentSigned("order_1", "pay_1", good)).toBe(true);
  expect(isPaymentSigned("order_2", "pay_1", good)).toBe(false);
  expect(isPaymentSigned("order_1", "pay_2", good)).toBe(false);
  expect(isPaymentSigned("order_1", "pay_1", sign("order_1|pay_1", "other"))).toBe(false);
  for (const bad of ["", "x", good.slice(1), `${good}00`]) expect(isPaymentSigned("order_1", "pay_1", bad), bad).toBe(false);
});

it("never verifies anything without the club's keys", () => {
  vi.stubEnv("RAZORPAY_KEY_SECRET", "");
  expect(paymentMode()).toBe("off");
  expect(isPaymentSigned("order_1", "pay_1", sign("order_1|pay_1", ""))).toBe(false);
});

it("tells test keys from live keys", () => {
  expect(paymentMode()).toBe("test");
  expect(publicKeyId()).toBe("rzp_test_abc");
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_live_abc");
  expect(paymentMode()).toBe("live");
});
