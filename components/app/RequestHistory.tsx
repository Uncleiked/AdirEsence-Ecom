import Link from "next/link";
import { requests } from "@/lib/commerce/workshop";
import { auth } from "@clerk/nextjs/server";
export async function RequestHistory() {
  const { userId } = await auth();
  if (!userId) return null;
  const rows = await requests(userId);
  if (!rows.length) return null;
  return (
    <section className="my-8">
      <h2 className="mb-3 text-xl font-semibold">Availability requests</h2>
      <p className="mb-4 text-sm">
        Allow up to 7 days for a reply. A request does not take payment or
        reserve stock.
      </p>
      {rows.map((r) => (
        <div
          key={r._id}
          className="mb-4 space-y-2 rounded-xl border p-4 text-sm"
        >
          <p className="capitalize">
            {r.createdAt.slice(0, 10)} · {r.state}
          </p>
          <h3 className="font-bold">
            {r.productName} {r.alphaSize}{" "}
            {r.heightCm && " · " + r.heightCm + " cm"}
          </h3>
          <p>{r.fabric}</p>
          {r.reply && <p className="break-words">{r.reply}</p>}
          {r.slug && (
            <Link
              className="inline-block underline"
              href={"/shop/products/" + r.slug}
            >
              {r.state === "available"
                ? "Select this piece and checkout"
                : "View piece"}
            </Link>
          )}
        </div>
      ))}
    </section>
  );
}
