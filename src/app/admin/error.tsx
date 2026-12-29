"use client";

import { ErrorScreen } from "@/components/errors/ErrorScreen";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} site={false} />;
}
