import { unstable_rethrow } from "next/navigation";
import { safeFormError } from "@/lib/commerce/action-feedback";
import { ActionForm } from "./ActionForm";

export function FeedbackForm({
  action,
  success = "Changes saved.",
  ...props
}: {
  action: (form: FormData) => Promise<void>;
  children: React.ReactNode;
  className?: string;
  success?: string;
  resetOnSuccess?: boolean;
}) {
  async function submit(form: FormData) {
    "use server";
    try {
      await action(form);
      return { ok: true, message: success };
    } catch (error) {
      unstable_rethrow(error);
      return safeFormError(error);
    }
  }
  return <ActionForm {...props} submitAction={submit} />;
}
