"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import type { FormResult } from "@/lib/commerce/action-feedback";

export function ActionForm({
  submitAction,
  children,
  className,
  resetOnSuccess = false,
}: {
  submitAction: (form: FormData) => Promise<FormResult>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<FormResult | null>(null);
  const Icon = pending ? Loader2 : notice?.ok ? CheckCircle2 : AlertCircle;
  return (
    <form
      method="post"
      className={className}
      aria-busy={pending}
      inert={pending || undefined}
      onChange={() => {
        if (notice) setNotice(null);
      }}
      onInvalidCapture={() =>
        setNotice({
          ok: false,
          message: "Check the highlighted field before saving.",
        })
      }
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy.current) return;
        const form = event.currentTarget;
        const fields = new FormData(
          form,
          (event.nativeEvent as SubmitEvent).submitter,
        );
        busy.current = true;
        setPending(true);
        setNotice(null);
        const id = toast.loading("Saving changes…");
        let result: FormResult;
        try {
          result = await submitAction(fields);
        } catch (error) {
          // A completed redirect navigates away from this form.
          if (
            String((error as { digest?: string })?.digest).startsWith(
              "NEXT_REDIRECT",
            )
          ) {
            toast.success("Changes saved.", { id });
            return;
          }
          result = {
            ok: false,
            message:
              "Save could not be confirmed. Check your connection and reload before trying again.",
          };
        } finally {
          busy.current = false;
          setPending(false);
        }
        if (result.ok) {
          if (resetOnSuccess) form.reset();
          toast.success(result.message, { id });
        } else toast.error(result.message, { id, duration: 7000 });
        setNotice(result);
      }}
    >
      {children}
      {(pending || notice) && (
        <p
          role={pending || notice?.ok ? "status" : "alert"}
          aria-live="polite"
          className={
            "basis-full min-w-0 flex items-start gap-2 rounded-md p-2 text-sm " +
            (pending
              ? "bg-muted text-foreground"
              : notice?.ok
                ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
                : "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-100")
          }
        >
          <Icon
            aria-hidden
            className={
              "mt-0.5 size-4 shrink-0 " + (pending ? "animate-spin" : "")
            }
          />
          {pending ? "Saving changes…" : notice?.message}
        </p>
      )}
    </form>
  );
}
