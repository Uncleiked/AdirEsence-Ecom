"use server";
import { FormInputError } from "@/lib/commerce/action-feedback";
import { measuredStock } from "@/lib/commerce/yardage";
import { bundleSchema } from "@/lib/commerce/pricing";
import { costDocument } from "@/lib/commerce/costs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { OWNER, requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import {
  team,
  teamId,
  tailorAccess,
  pendingWork,
} from "@/lib/commerce/workshop";
import { rateId } from "@/lib/commerce/quotes";
import { rateSchema } from "@/lib/commerce/delivery";
import {
  stages,
  currentStep,
  dispatchUpdate,
  type Step,
  type Timeline,
} from "@/lib/commerce/tracking";

const text = (form: FormData, key: string) =>
  String(form.get(key) || "").trim();
const docId = z.string().regex(/^[a-zA-Z0-9_.-]{1,128}$/);
async function change(
  type: string,
  form: FormData,
  data: Record<string, unknown>,
  guard = "true",
) {
  const id = docId.parse(text(form, "id"));
  const rev = docId.parse(text(form, "rev"));
  const target = await writeClient.fetch<string | null>(
    `*[_type==$type&&_id==$id&&_rev==$rev&&(${guard})][0]._id`,
    { id, type, rev },
    { cache: "no-store" },
  );
  if (!target)
    throw new FormInputError("Record changed. Reload before editing.");
  await writeClient
    .patch(id)
    .ifRevisionId(rev)
    .set(data)
    .commit({ visibility: "sync" });
}
async function singleton(
  id: string,
  rev: string,
  data: Record<string, unknown>,
) {
  if (rev)
    await writeClient
      .patch(id)
      .ifRevisionId(rev)
      .set(data)
      .commit({ visibility: "sync" });
  else await writeClient.create({ _id: id, _type: "storeOperations", ...data });
}
export async function changeTeam(form: FormData) {
  await requireAdminAccess();
  const email = z
    .string()
    .email()
    .max(254)
    .parse(text(form, "email").toLowerCase());
  if (email === OWNER) return;
  const { rev, emails } = await team();
  const list = new Set(emails);
  if (text(form, "action") === "remove") list.delete(email);
  else list.add(email);
  await singleton(teamId, rev, { emails: [...list] });
  revalidatePath("/admin/team");
  revalidatePath("/tailors");
}
async function loadOrder(form: FormData, guard = "true") {
  const id = docId.parse(text(form, "id")),
    rev = docId.parse(text(form, "rev"));
  const order = await writeClient.fetch<
    (Timeline & { pickupCode?: string }) | null
  >(
    `*[_type==$type&&_id==$id&&_rev==$rev&&(${guard})][0]{status,deliveryAtDispatch,deliveryChoice,riderPickup{reference,carrier},pickupCode,deliveryBill{source,paidAt},deliveryPaymentId,courierBooking,terminalShipmentId,terminalService,tailoringStage,packageStage,trackingEvents,items[]{fulfilment,customization{materialId}}}`,
    { id, type: "order", rev },
    { cache: "no-store" },
  );
  if (!order)
    throw new FormInputError("Record changed. Reload before editing.");
  return { id, rev, order };
}
async function record(
  { id, rev, order }: Awaited<ReturnType<typeof loadOrder>>,
  stage: Step,
  fields: Record<string, unknown>,
) {
  const at = new Date().toISOString();
  const events = order.trackingEvents || [];
  const history =
    events.at(-1)?.stage === stage
      ? events
      : [...events.slice(-99), { _key: crypto.randomUUID(), stage, at }];
  const patch = writeClient
    .patch(id)
    .ifRevisionId(rev)
    .set({ ...fields, trackingUpdatedAt: at, trackingEvents: history });
  if (stage === "cancelled" || stage === "delivered")
    patch.unset(["address.dropoff"]);
  await patch.commit({ visibility: "sync" });
  revalidatePath("/tailors");
  revalidatePath("/admin/orders", "layout");
  revalidatePath("/shop/orders", "layout");
}
export async function tailoring(form: FormData) {
  if (!(await tailorAccess())) throw new FormInputError("Access denied");
  const stage = z.enum(stages).parse(text(form, "stage"));
  const target = await loadOrder(form, pendingWork);
  await record(target, stage, { tailoringStage: stage });
}
export async function setTracking(form: FormData) {
  await requireAdminAccess();
  const target = await loadOrder(form);
  const stage = text(form, "stage") as Step;
  const patch = dispatchUpdate(target.order, stage);
  const handover =
    target.order.deliveryChoice === "rider" &&
    target.order.status === "paid" &&
    stage === "shipped";
  if (
    handover &&
    (!target.order.pickupCode ||
      text(form, "pickupCode") !== target.order.pickupCode)
  )
    throw new FormInputError(
      "Check the collection code before handing over the parcel.",
    );
  if (
    (stage === "cancelled" ||
      stage === "delivered" ||
      currentStep(target.order) === "inventory_issue") &&
    stage !== currentStep(target.order) &&
    !form.has("confirmed")
  )
    throw new FormInputError("Confirm the change.");
  const url = z
    .union([
      z.literal(""),
      z
        .string()
        .max(600)
        .url()
        .refine((v) => {
          const u = new URL(v);
          return u.protocol === "https:" && !u.username && !u.password;
        }),
    ])
    .parse(text(form, "trackingUrl"));
  await record(target, stage, {
    ...patch,
    ...(target.order.deliveryChoice === "rider" &&
    (handover || stage === "cancelled")
      ? { pickupCode: null, riderPickup: null }
      : {}),
    ...(target.order.terminalShipmentId && stage === "delivered"
      ? { carrierStatus: "Delivery confirmed by the store." }
      : {}),
    trackingCode: z.string().max(100).parse(text(form, "trackingCode")) || null,
    courierName: handover
      ? target.order.riderPickup?.carrier
      : z.string().max(80).parse(text(form, "courierName")) || null,
    trackingUrl: url || null,
    publicNote: z.string().max(260).parse(text(form, "publicNote")) || null,
    estimatedDate:
      z.union([z.iso.date(), z.literal("")]).parse(text(form, "date")) || null,
  });
}
export async function updateRates(form: FormData) {
  await requireAdminAccess();
  const config = rateSchema.parse(
    JSON.parse(z.string().max(24000).parse(form.get("config"))),
  );
  if (
    new Set(config.rates.map((r) => r.zone)).size !== config.rates.length ||
    new Set(config.areas.map((a) => a.area.toLowerCase())).size !==
      config.areas.length
  )
    throw new FormInputError("A zone was repeated");
  await singleton(rateId, text(form, "rev"), {
    config: {
      ...config,
      areas: config.areas.map((a, i) => ({ ...a, _key: "a" + i })),
      rates: config.rates.map((a, i) => ({ ...a, _key: "r" + i })),
    },
  });
  revalidatePath("/admin/delivery");
  revalidatePath("/shop/products/[slug]", "page");
  revalidatePath("/shop/checkout");
}
function refreshCloth() {
  revalidatePath("/admin/fabrics");
  revalidatePath("/shop/products/[slug]", "page");
}
export async function setClothVisibility(form: FormData) {
  await requireAdminAccess();
  const kind = z
    .enum(["fabricPattern", "fabricMaterial"])
    .parse(text(form, "kind"));
  const enabled =
    z.enum(["restore", "remove"]).parse(text(form, "intent")) === "restore";
  await change(kind, form, { enabled });
  refreshCloth();
}
export async function renameFabric(form: FormData) {
  await requireAdminAccess();
  const name = z.string().min(2).max(100).parse(text(form, "name"));
  const id = docId.parse(text(form, "id"));
  if (
    await writeClient.fetch(
      'count(*[_type=="fabricPattern" && _id!=$id && lower(name)==lower($name)])',
      { id, name },
    )
  )
    throw new FormInputError("This fabric already exists.");
  await change("fabricPattern", form, { name });
  refreshCloth();
}
export async function updateCloth(form: FormData) {
  await requireAdminAccess();
  const unit = z.enum(["yd", "m"]).parse(form.get("stockUnit") ?? "m");
  const raw = text(form, "balance") || text(form, "meters");
  if (!raw) throw new FormInputError("Enter the remaining length.");
  const amount = z.coerce
    .number()
    .min(0)
    .max(100000)
    .multipleOf(0.01)
    .parse(raw);
  const balance: { stockYards: number | null; stockMeters: number } =
    unit === "yd"
      ? measuredStock(amount)
      : { stockMeters: amount, stockYards: null };
  const patternId = docId.parse(text(form, "patternId"));
  const colorName = z.string().min(2).max(60).parse(text(form, "colorName"));
  const colorHex = z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .parse(text(form, "colorHex"));
  const id = form.has("id") ? docId.parse(text(form, "id")) : "";
  const pattern = await writeClient.fetch<string | null>(
    '*[_type=="fabricPattern"&&_id==$id&&enabled][0].name',
    { id: patternId },
  );
  if (!pattern) throw new FormInputError("Select a fabric.");
  const exists = await writeClient.fetch<number>(
    'count(*[_type=="fabricMaterial"&&_id!=$id&&pattern._ref==$patternId&&lower(colorName)==lower($colorName)])',
    { patternId, colorName, id },
  );
  if (exists)
    throw new FormInputError("Update or restore the existing colour instead.");
  const data = {
    name: pattern + " / " + colorName,
    colorName,
    colorHex,
    ...balance,
  };
  const key = id || crypto.randomUUID();
  const cost = costDocument(
    key,
    bundleSchema.parse({
      bundleYards: Number(text(form, "bundleYards")),
      bundlePrice: Number(text(form, "bundlePrice")),
    }),
  );
  const tx = writeClient.transaction();
  if (id) {
    const doc = await writeClient.getDocument<{
      pattern?: { _ref: string };
      enabled: boolean;
    }>(id);
    if (
      doc?._type !== "fabricMaterial" ||
      !doc.enabled ||
      doc.pattern?._ref !== patternId
    )
      throw new FormInputError("Material changed");
    tx.patch(id, (p) =>
      p.ifRevisionId(docId.parse(text(form, "rev"))).set(data),
    );
  } else
    tx.create({
      _id: key,
      _type: "fabricMaterial",
      ...data,
      enabled: true,
      pattern: { _type: "reference", _ref: patternId },
    });
  await tx.createOrReplace(cost).commit({ visibility: "sync" });
  refreshCloth();
}
export async function addFabric(form: FormData) {
  await requireAdminAccess();
  const technique = z
    .enum(["Batik", "Oniko", "Alabere", "Eleko", "Adire"])
    .parse(text(form, "technique"));
  const name =
    technique + " · " + z.string().min(2).max(70).parse(text(form, "fabric"));
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
  if (
    await writeClient.fetch(
      'count(*[_type=="fabricPattern" && slug.current==$slug])',
      { slug },
    )
  )
    throw new FormInputError("This fabric already exists.");
  await writeClient.create({
    _type: "fabricPattern",
    name,
    slug: { _type: "slug", current: slug },
    enabled: true,
  });
  refreshCloth();
}
