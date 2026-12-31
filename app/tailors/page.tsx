import { FeedbackForm } from "@/components/admin/FeedbackForm";
import { Toaster } from "@/components/ui/sonner";
import { garmentPolicy } from "@/lib/commerce/garment-policy";
import { OrderRefresh } from "@/components/app/OrderRefresh";
import { getAdminAccess } from "@/sanity/lib/auth";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { tailorAccess, pendingWork, customLine } from "@/lib/commerce/workshop";
import {
  estimate,
  stageName,
  stages,
  type Timeline,
} from "@/lib/commerce/tracking";
import { writeClient } from "@/sanity/lib/client";
import { tailoring } from "@/lib/actions/operations";
import {
  Ops,
  panel,
  Revision,
  primary,
  field,
} from "@/components/admin/Operations";
export const metadata = {
  title: "Tailoring queue",
  robots: { index: false, follow: false },
};
type Job = Omit<Timeline, "items"> & {
  _id: string;
  _rev: string;
  orderNumber: string;
  items: {
    _key: string;
    name: string;
    alphaSize?: string;
    heightCm?: number;
    categorySlug?: string;
    quantity: number;
    colour?: string;
    pattern?: string;
    slug?: string;
    meters?: number;
    yards?: number;
  }[];
};
export default async function Tailors() {
  if (!(await tailorAccess())) notFound();
  const admin = (await getAdminAccess()).authorized;
  const jobs = await writeClient.fetch<Job[]>(
    `*[${pendingWork}]|order(createdAt asc){_id,_rev,orderNumber,createdAt,workingDays,customMin,customMax,deliveryDays,estimatedDate,"tailoringStage":coalesce(tailoringStage,"queued"),"items":items[${customLine}]{_key,"name":coalesce(productName,product->name),"slug":product->slug.current,"categorySlug":product->category->slug.current,quantity,heightCm,alphaSize,"colour":coalesce(customization.colorName,colour,product->color),"pattern":customization.patternName,"yards":customization.fabricUsageYards,"meters":customization.fabricUsageCm/100}}`,
    {},
    { cache: "no-store" },
  );
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <Toaster position="bottom-center" richColors />
      <div className="mb-6 flex flex-wrap justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={admin ? "/admin" : "/"}
            className="inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4"
          >
            <ArrowLeft size={16} />
            {admin ? "Back to admin dashboard" : "Back to store"}
          </Link>
          {admin && (
            <Link className="text-sm underline" href="/admin/team">
              Tailor access
            </Link>
          )}
        </div>
        <span>{jobs.length} open orders</span>
      </div>
      <OrderRefresh seconds={25} />
      <Ops
        title="Tailoring queue"
        copy="Paid custom work, oldest first. Update the stage when all pieces in an order reach it. The customer sees the new stage under My orders."
      >
        {!jobs.length && (
          <p className={panel}>No custom pieces are awaiting dispatch.</p>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          {jobs.map((job) => (
            <article key={job._rev} className={panel}>
              <header>
                <p className="text-xs uppercase tracking-wider">
                  {job.orderNumber}
                </p>
                <h2 className="text-xl font-semibold">
                  Due {estimate({ ...job, items: undefined })}
                </h2>
              </header>
              {job.items.map((item) => (
                <div className="space-y-1 border-t pt-3" key={item._key}>
                  <p className="font-semibold">
                    {item.quantity} ×{" "}
                    {item.slug ? (
                      <Link
                        className="underline"
                        href={"/shop/products/" + item.slug}
                      >
                        {item.name}
                      </Link>
                    ) : (
                      item.name
                    )}
                  </p>
                  <p>
                    {[
                      item.alphaSize && "Size " + item.alphaSize,
                      !garmentPolicy({ slug: item.categorySlug }).top &&
                        (item.heightCm
                          ? item.heightCm + " cm tall"
                          : "Check height with the store"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p>
                    {item.pattern || "Original fabric"} ·{" "}
                    {item.colour || "Check colour"}{" "}
                    {item.meters
                      ? " · " +
                        (item.yards ??
                          Number((item.meters / 0.9144).toFixed(2))) +
                        " yd each · " +
                        Number(
                          (
                            (item.yards ? item.yards * 0.9144 : item.meters) *
                            item.quantity
                          ).toFixed(2),
                        ) +
                        " m total"
                      : ""}
                  </p>
                </div>
              ))}
              <FeedbackForm
                success="Tailoring stage updated."
                action={tailoring}
                className="flex flex-wrap items-end gap-3"
              >
                <Revision row={job} />
                <label className="grow">
                  Stage
                  <select
                    name="stage"
                    className={field}
                    defaultValue={job.tailoringStage || "queued"}
                  >
                    {stages.map((s) => (
                      <option value={s} key={s}>
                        {stageName[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <button className={primary}>Update stage</button>
              </FeedbackForm>
            </article>
          ))}
        </div>
      </Ops>
    </main>
  );
}
