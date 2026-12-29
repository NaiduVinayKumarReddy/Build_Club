import { StatusScreen } from "@/components/errors/StatusScreen";
import { ButtonLink } from "@/components/ui/Button";

export default function ForbiddenPage() {
  return (
    <StatusScreen
      label="403 · Access denied"
      title="Admin access required"
      actions={
        <>
          <ButtonLink href="/">Return home</ButtonLink>
          <ButtonLink href="/contact" variant="secondary">
            Contact coordinators
          </ButtonLink>
        </>
      }
    >
      <p>
        Your signed-in @vishnu.edu.in account does not have administrator permissions for this page.
      </p>
    </StatusScreen>
  );
}
