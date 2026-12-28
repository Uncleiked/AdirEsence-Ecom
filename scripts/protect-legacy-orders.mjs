// Read-only by default. Review the backup and the dry run before opting in.
// Never log source documents, IDs or mutation bodies.
import { createClient } from "@sanity/client";
import { createHash } from "node:crypto";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const scope =
  '_type in ["order","customer"] && count(string::split(_id,"."))==1';
const legacyId = (id) =>
  "legacy." + createHash("sha256").update(id).digest("hex");
function relink(value, ids) {
  if (Array.isArray(value)) return value.map((v) => relink(v, ids));
  if (!value || typeof value !== "object") return value;
  const result = Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, relink(v, ids)]),
  );
  if (ids.has(result._ref)) result._ref = legacyId(result._ref);
  return result;
}
async function run() {
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET;
  const apply = process.argv.includes("--apply");
  const token = process.env.SANITY_API_WRITE_TOKEN;
  if (!token || !dataset) throw Error("configuration");
  const db = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset,
    apiVersion: "2025-02-19",
    useCdn: false,
    token,
    perspective: "raw",
  });
  const rows = await db.fetch("*[" + scope + "]{_id,_rev}");
  if (!rows.length) {
    console.log("No root-level customer or order documents.");
    return;
  }
  const original = rows.map((r) => r._id);
  const ids = new Set(original);
  const related = await db.fetch(
    `{
 "collisions":count(*[_id in $existing]),
 "dependencies":count(*[!(_id in $ids)&&references($ids)]),
 "linkedOrders":*[_type=="order"&& !(_id in $ids)&& customer._ref in $ids && !(_id in path("drafts.**"))]{_id,_rev,"customerId":customer._ref}
 }`,
    {
      ids: original,
      existing: original.flatMap((id) => [legacyId(id), "drafts." + id]),
    },
  );
  const blockers =
    related.collisions + related.dependencies - related.linkedOrders.length;
  console.log({
    records: rows.length,
    linkedOrders: related.linkedOrders.length,
    blockers,
    apply,
  });
  if (!apply) return;
  if (
    blockers ||
    rows.length > 100 ||
    !process.argv.includes("--dataset=" + dataset)
  )
    throw Error("preflight");
  const docs = await db.getDocuments(original);
  const tx = db.transaction();
  for (const [i, doc] of docs.entries()) {
    if (!doc || doc._id !== rows[i]._id || doc._rev !== rows[i]._rev)
      throw Error("changed");
    const { _id, _rev, _createdAt, _updatedAt, ...other } = doc;
    const body = relink(other, ids);
    tx.create({
      ...body,
      _id: legacyId(_id),
      createdAt: body.createdAt || _createdAt,
      legacyCreatedAt: _createdAt,
      legacyUpdatedAt: _updatedAt,
    });
    tx.patch(_id, (p) =>
      p.ifRevisionId(_rev).set({ movingToPrivatePath: true }),
    );
  }
  for (const order of related.linkedOrders) {
    tx.patch(order._id, (p) =>
      p
        .ifRevisionId(order._rev)
        .set({ "customer._ref": legacyId(order.customerId) }),
    );
  }
  for (const id of original) tx.delete(id);
  await tx.commit({ visibility: "sync", returnDocuments: false });
  console.log({
    moved: rows.length,
    remaining: await db.fetch("count(*[" + scope + "])"),
  });
}
run().catch((e) => {
  console.error(
    "No automatic retry. Check dataset, conflicts, references and backup.",
    e.statusCode || e.name,
  );
  process.exitCode = 1;
});
