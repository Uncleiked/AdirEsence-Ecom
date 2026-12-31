import { FeedbackForm } from "@/components/admin/FeedbackForm";
import Link from "next/link";
import { OWNER, requireAdminAccess } from "@/sanity/lib/auth";
import { team } from "@/lib/commerce/workshop";
import { changeTeam } from "@/lib/actions/operations";
import { field, Ops, panel, primary } from "@/components/admin/Operations";
export default async function Team() {
  await requireAdminAccess();
  const { emails } = await team();
  return (
    <>
      <nav className="mx-auto mb-6 flex max-w-5xl flex-wrap gap-5 text-sm font-medium underline underline-offset-4">
        <Link href="/admin">← Back to admin dashboard</Link>
        <Link href="/tailors">Tailor queue</Link>
      </nav>
      <Ops
        title="Tailor access"
        copy="Only approved, verified email addresses can open the tailoring queue. Removing access takes effect on the next request."
      >
        <FeedbackForm
          success="Tailor access updated."
          resetOnSuccess
          action={changeTeam}
          className={panel}
        >
          <label className="block">
            Tailor email
            <input
              className={field}
              type="email"
              autoComplete="off"
              required
              name="email"
              placeholder="tailor@example.com"
            />
          </label>
          <button className={primary}>Grant access</button>
        </FeedbackForm>
        <div className={panel}>
          <p className="break-all font-semibold">{OWNER} · Owner</p>
          {emails.map((email) => (
            <FeedbackForm
              success="Tailor access updated."
              key={email}
              action={changeTeam}
              className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
            >
              <span className="break-all">{email}</span>
              <input type="hidden" name="email" value={email} />
              <button
                name="action"
                value="remove"
                className="text-red-600 underline"
              >
                Remove access
              </button>
            </FeedbackForm>
          ))}
        </div>
      </Ops>
    </>
  );
}
