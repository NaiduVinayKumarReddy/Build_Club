import type { Metadata } from "next";
import { StatusScreen } from "@/components/errors/StatusScreen";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusScreen
      label="Error 404"
      title="This page is not connected."
      actions={
        <>
          <ButtonLink href="/">Go to the home page</ButtonLink>
          <ButtonLink href="/events" variant="secondary">
            See events
          </ButtonLink>
        </>
      }
    >
      <p>The address may be mistyped, or the page was taken down.</p>
    </StatusScreen>
  );
}
