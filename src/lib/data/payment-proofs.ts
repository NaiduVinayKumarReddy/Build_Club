import type { Binary, Collection } from "mongodb";
import { getMongoDb } from "@/lib/db/mongodb";

/**
 * Payment screenshots that teams sent before the site took payments itself. Kept apart from the CMS media library, whose files are public by design:
 * these are only ever served by a route that checks who is asking.
 */
export interface PaymentProof {
  id: string;
  owner_email: string;
  event_id: string;
  /** Null until the registration is submitted. */
  registration_id: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  data: Binary;
  created_at: string;
  /** Screenshots that were never submitted are removed by the database after a day. */
  expires_at?: Date;
}

export async function paymentProofs(): Promise<Collection<PaymentProof>> {
  return (await getMongoDb()).collection<PaymentProof>("payment_proofs");
}
