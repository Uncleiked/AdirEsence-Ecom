// Aggregate counts only. This read-only check deliberately does not send a Sanity token.
import { readFileSync, existsSync } from "node:fs";
import nextEnv from "@next/env";
import { createClient } from "@sanity/client";
nextEnv.loadEnvConfig(process.cwd());
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2025-02-19",
  useCdn: false,
  perspective: "published",
});
const fixtures = ["data.ndjson", "sample-data.ndjson"]
  .filter((f) => existsSync(f))
  .flatMap((f) =>
    readFileSync(f, "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line)),
  )
  .filter((d) => d._type === "order" || d._type === "customer")
  .map((d) => d._id)
  .filter(Boolean);
client
  .fetch(
    `{
 "publicOrders":count(*[_type=="order"]),
 "publicCustomers":count(*[_type=="customer"]),
 "nonFixtureOrders":count(*[_type=="order" && !(_id in $fixtures)]),
 "nonFixtureCustomers":count(*[_type=="customer" && !(_id in $fixtures)]),
 "publicPaystackOrders":count(*[_type=="order" && paymentProvider=="paystack"]),
 "publicOperationalRecords":count(*[_type in ["pendingCheckout","storeOperations","pieceRequest","storeVisit"]])
}`,
    { fixtures },
  )
  .then((x) => console.log(x))
  .catch((e) => {
    console.error("Read-only check failed", e.statusCode || e.code);
    process.exitCode = 1;
  });
