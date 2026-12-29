import { randomUUID } from "node:crypto";
import { Binary, type Collection } from "mongodb";
import { getMongoDb } from "@/lib/db/mongodb";
import { optimizeImage, type ImageMime } from "@/lib/data/image-file";

/**
 * Payment screenshots. Kept apart from the CMS media library, whose files are public by design:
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

const UNUSED_PROOF_MS = 24 * 60 * 60 * 1000;

export async function paymentProofs(): Promise<Collection<PaymentProof>> {
  return (await getMongoDb()).collection<PaymentProof>("payment_proofs");
}

export async function storePaymentProof(input: {
  ownerEmail: string;
  eventId: string;
  fileName: string;
  buffer: Buffer;
  mime: ImageMime;
}) {
  // Sharp enough to read the reference and amount on the screenshot
  const image = await optimizeImage(input.buffer, input.mime, { maxEdge: 2400, quality: 90 });
  if (!image) return null;
  const proofs = await paymentProofs();
  const proof: PaymentProof = {
    id: `proof-${randomUUID()}`,
    owner_email: input.ownerEmail,
    event_id: input.eventId,
    registration_id: null,
    file_name: input.fileName,
    mime_type: image.mime,
    size_bytes: image.data.length,
    data: new Binary(image.data),
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + UNUSED_PROOF_MS),
  };
  await proofs.insertOne(proof);
  // Replacing a screenshot must not leave the earlier one behind
  await proofs.deleteMany({
    owner_email: input.ownerEmail,
    event_id: input.eventId,
    registration_id: null,
    id: { $ne: proof.id },
  });
  return { id: proof.id, file_name: proof.file_name, size_bytes: proof.size_bytes };
}
