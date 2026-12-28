import Link from "next/link";
import { requests } from "@/lib/commerce/workshop";
import { reply } from "@/lib/actions/operations";
import {
  field,
  Ops,
  panel,
  primary,
  Revision,
} from "@/components/admin/Operations";
export default async function Requests() {
  const rows = await requests();
  return (
    <Ops
      title="Availability requests"
      copy="Respond within seven days. Update stock and pricing before confirming. The shopper can see your reply under My orders. No payment or reservation is taken here."
    >
      {!rows.length && <p className={panel}>No requests yet.</p>}
      {rows.map((r) => (
        <form key={r._id} action={reply} className={panel}>
          <Revision row={r} />
          <p className="capitalize">
            {r.state} · {r.createdAt.slice(0, 10)} · {r._id.slice(-6)}
          </p>
          <h2 className="text-lg font-semibold">{r.productName}</h2>
          <p>
            {r.fabric} {r.alphaSize} {r.heightCm && " · " + r.heightCm + " cm"}
          </p>
          <Link href={"/admin/inventory/" + r.productId} className="underline">
            Check stock and price
          </Link>
          <label className="block">
            Decision
            <select
              className={field}
              name="state"
              defaultValue={r.state === "pending" ? "checking" : r.state}
            >
              <option value="checking">Checking with tailor</option>
              <option value="available">Available to order</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </label>
          <label className="block">
            Reply
            <textarea
              name="reply"
              className={field}
              defaultValue={r.reply || ""}
              maxLength={400}
            />
          </label>
          <button className={primary}>Update request</button>
        </form>
      ))}
    </Ops>
  );
}
