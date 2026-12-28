// Node 22.15+ supports resolve hooks. Only the test process uses these in-memory
// adapters. All shop logic, payment validation, webhook signing checks and
// access decisions come from the application modules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
const base = new URL("../", import.meta.url);
const adapters = new Map(
  Object.entries({
    "server-only": "",
    "next-sanity": "export const defineQuery=q=>q;",
    "@/sanity/lib/admin-queries":
      "export const getAllProducts=async()=>[{name:'Cargo',category:'Trousers',price:60000,stock:5}];",
    "@clerk/nextjs/server":
      "export const auth=async()=>({userId:globalThis.shopFixture.user?.id}),currentUser=async()=>globalThis.shopFixture.user;",
    "@/sanity/lib/client":
      "export const client=globalThis.shopFixture.db,writeClient=client;",
    "@/lib/sanity/queries/products":
      "export const PRODUCTS_BY_IDS_QUERY='pieces';",
    "@/lib/sanity/queries/fabrics":
      "export const FABRIC_MATERIALS_QUERY='fabric';",
    "next/cache": "export const revalidatePath=()=>{};",
    "next/headers":
      "export const headers=async()=>new Headers({origin:'https://store.example.com'});",
    "next/server": "export const NextResponse=Response;",
  }),
);
const docs = new Map();
let initialized;
const db = {
  async getDocument(id) {
    return docs.get(id);
  },
  async create(doc) {
    assert(!docs.has(doc._id));
    docs.set(doc._id, { ...doc, _rev: "initial" });
  },
  async createOrReplace(doc) {
    docs.set(doc._id, { ...doc, _rev: "rev1" });
  },
  async delete(id) {
    docs.delete(id);
  },
  patch(id) {
    const doc = docs.get(id);
    let values;
    return {
      ifRevisionId(rev) {
        assert.equal(rev, doc._rev);
        return this;
      },
      unset(paths) {
        if (paths.includes("address.dropoff") && doc.address)
          delete doc.address.dropoff;
        return this;
      },
      set(value) {
        values = value;
        return this;
      },
      async commit() {
        docs.set(id, { ...doc, ...values, _rev: doc._rev + "a" });
      },
    };
  },
  async createIfNotExists(doc) {
    if (!docs.has(doc._id)) docs.set(doc._id, doc);
  },
  async fetch(query, params) {
    if (query.includes("slug.current in $slugs"))
      return [{ id: "cargo", slug: "forest-cargo" }];
    if (query.includes('"interest":*')) {
      const rows = [...docs.values()];
      return {
        interest: rows.filter((r) => r._type === "pieceTraffic"),
        visits: rows.filter((r) => r._type === "storeVisit"),
        catalogue: [
          { key: "cargo", name: "Forest cargo", stock: 12, price: 60000 },
        ],
        orders: [],
      };
    }
    if (query === "fabric")
      return [
        {
          colorName: "Indigo",
          stockMeters: 1.75,
          enabled: true,
          pattern: { name: "Cotton", _id: "c", enabled: true },
        },
      ];
    if (query.includes("enabled desc,name"))
      return [{ _id: "c", enabled: true, name: "Cotton" }];
    if (query === "pieces" || params.productIds)
      return (params.ids || params.productIds)
        .map((id) => docs.get(id))
        .filter(Boolean);
    if (query.includes("siteSettings"))
      return { shippingRestOfNigeria: 1000, shippingAfrica: 2000 };
    if (query.includes("clerkUserId==$clerkUserId")) {
      assert.ok(params.clerkUserId);
      return docs.get(params.id)?.clerkUserId === params.clerkUserId
        ? docs.get(params.id)
        : null;
    }
    if (["fabricPattern", "fabricMaterial"].includes(params.type)) {
      const row = docs.get(params.id);
      return row?._rev === params.rev && row._type === params.type
        ? row._id
        : null;
    }
    if (params.type === "order") {
      if (!query.includes('status=="paid"'))
        return docs.get(params.id)?._rev === params.rev
          ? docs.get(params.id)
          : null;
      assert.match(query, /status=="paid"/);
      assert.match(query, /fulfilment=="custom"/);
      const order = docs.get(params.id);
      return order?._rev === params.rev &&
        order.status === "paid" &&
        !order.packageStage &&
        order.items.some((i) => i.fulfilment === "custom")
        ? order
        : null;
    }
    throw Error("Unexpected query");
  },
  transaction() {
    const staged = new Map(docs);
    return {
      createIfNotExists(doc) {
        if (!staged.has(doc._id)) staged.set(doc._id, doc);
        return this;
      },
      create(doc) {
        assert(!staged.has(doc._id));
        staged.set(doc._id, doc);
        return this;
      },
      delete(id) {
        staged.delete(id);
        return this;
      },
      patch(id, apply) {
        const original = staged.get(id);
        apply({
          inc(deltas) {
            const updated = { ...original };
            for (const key of Object.keys(deltas)) updated[key] += deltas[key];
            staged.set(id, updated);
            return this;
          },
          ifRevisionId(rev) {
            assert.equal(rev, original._rev);
            return this;
          },
          set(fields) {
            staged.set(id, { ...original, ...fields });
            return this;
          },
        });
        return this;
      },
      async commit() {
        docs.clear();
        for (const [id, doc] of staged) docs.set(id, doc);
      },
    };
  },
};
function user(email, verified = true) {
  return {
    id: "user_example",
    primaryEmailAddressId: "primary",
    emailAddresses: [
      {
        id: "primary",
        emailAddress: email,
        verification: { status: verified ? "verified" : "unverified" },
      },
    ],
  };
}
const email = "shopper@example.com";
const fx = (globalThis.shopFixture = { db, user: user(email) });
process.env.PAYSTACK_SECRET_KEY = "sk_test_offline";
process.env.NEXT_PUBLIC_BASE_URL = "https://store.example.com";
delete process.env.GOOGLE_ROUTES_API_KEY;
delete process.env.SANITY_API_WRITE_TOKEN;
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://api.paystack.co/transaction/initialize");
  initialized = JSON.parse(options.body);
  return Response.json({
    status: true,
    data: {
      authorization_url: "https://checkout.paystack.com/offline",
      access_code: "offline",
      reference: initialized.reference,
    },
  });
};
registerHooks({
  resolve(specifier, context, next) {
    if (adapters.has(specifier))
      return {
        url:
          "data:text/javascript," + encodeURIComponent(adapters.get(specifier)),
        shortCircuit: true,
      };
    if (
      specifier.startsWith("@/") ||
      (specifier.startsWith(".") &&
        context.parentURL?.startsWith(base.href) &&
        !context.parentURL.includes("/node_modules/"))
    ) {
      const url = specifier.startsWith("@/")
        ? new URL(specifier.slice(2), base)
        : new URL(specifier, context.parentURL);
      if (!url.pathname.endsWith(".ts")) url.pathname += ".ts";
      if (existsSync(url)) return { url: url.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { createCheckoutSession } = await import("../lib/actions/checkout.ts");
const { createCartLineId } = await import("../lib/sizing/garment-sizing.ts");
const { POST } = await import("../app/webhook/paystack/route.ts");
const { tailorAccess } = await import("../lib/commerce/workshop.ts");
const { getAdminAccess, OWNER } = await import("../sanity/lib/auth.ts");
const { tailoring, changeTeam } = await import("../lib/actions/operations.ts");
const address = {
  name: "Test",
  phone: "+2348000000000",
  country: "NG",
  city: "Gbagada",
  state: "Lagos",
  postcode: "",
  line1: "Test street",
  email,
};
const product = {
  _id: "custom",
  _rev: "a",
  name: "Custom",
  category: { slug: "trousers" },
  price: 60000,
  customOnly: true,
  stock: 2,
  sizeStock: { sizeL: 2 },
};
const line = {
  lineId: createCartLineId("custom", undefined, "L", undefined, 166),
  heightCm: 166,
  productId: "custom",
  name: "Custom",
  price: 60000,
  alphaSize: "L",
  quantity: 1,
};
test("checkout recalculates the quote, price, height and quantity before opening the gateway", async () => {
  docs.set(product._id, product);
  for (const [item, fee, ship] of [
    [line, 1, address],
    [{ ...line, price: 1 }, 2200, address],
    [{ ...line, quantity: 3 }, 2200, address],
    [
      {
        ...line,
        heightCm: undefined,
        lineId: createCartLineId("custom", undefined, "L"),
      },
      2200,
      address,
    ],
    [line, 2200, { ...address, country: "US" }],
  ]) {
    assert.equal(
      (await createCheckoutSession([item], ship, fee)).success,
      false,
    );
  }
  assert.equal(initialized, undefined);
});
test("authenticated checkout and a signed Paystack event create one private order and debit the selected size once", async () => {
  docs.set(product._id, product);
  const checkout = await createCheckoutSession([line], address, 2200);
  assert.ok(checkout.success, checkout.error);
  assert.equal(initialized.amount, 6220000);
  assert.equal(initialized.metadata.address, undefined);
  assert.equal(initialized.metadata.items, undefined);
  const payload = JSON.stringify({
    event: "charge.success",
    data: { ...initialized, status: "success", customer: { email } },
  });
  const webhook = (signature) =>
    POST(
      new Request("https://store.example.com/webhook/paystack", {
        method: "POST",
        body: payload,
        headers: { "x-paystack-signature": signature },
      }),
    );
  const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(payload)
    .digest("hex");
  assert.equal((await webhook("0".repeat(128))).status, 401);
  assert.equal(docs.get("custom").stock, 2);
  assert.equal((await webhook(signature)).status, 200);
  assert.equal((await webhook(signature)).status, 200);
  assert.equal(docs.get("custom").sizeStock.sizeL, 1);
  const orders = [...docs.values()].filter((d) => d._type === "order");
  assert.equal(orders.length, 1);
  assert.match(orders[0]._id, /^order\.paystack\./);
  assert.equal(orders[0].tailoringStage, "queued");
  assert.equal(orders[0].items[0].heightCm, 166);
  assert.equal(orders[0].shippingFee, 2200);
  assert.match(orders[0].deliveryCalculation, /Gbagada area estimate/);
  assert.equal(orders[0].readyDays, 3);
  assert.equal(
    [...docs.values()].some((d) => d._type === "pendingCheckout"),
    false,
  );
});
test("a verified owner can grant and revoke access, while unverified and unlisted tailors cannot update work", async () => {
  const form = new FormData();
  form.set("email", email);
  fx.user = user(OWNER, false);
  assert.equal((await getAdminAccess()).authorized, false);
  await assert.rejects(() => changeTeam(form));
  fx.user = user(OWNER);
  assert.equal((await getAdminAccess()).authorized, true);
  assert.equal(await tailorAccess(), true);
  await changeTeam(form);
  fx.user = user(email, false);
  assert.equal(await tailorAccess(), false);
  await assert.rejects(() => tailoring(form), /Access denied/);
  fx.user = user(email);
  assert.equal(await tailorAccess(), true);
  const task = new FormData();
  task.set("id", "order.current");
  task.set("rev", "start");
  task.set("stage", "sewing");
  docs.set("order.current", {
    _id: "order.current",
    _rev: "start",
    status: "paid",
    items: [{ fulfilment: "ready" }],
  });
  await assert.rejects(() => tailoring(task), /Record changed/);
  docs.get("order.current").items[0].fulfilment = "custom";
  await tailoring(task);
  assert.equal(docs.get("order.current").tailoringStage, "sewing");
  await assert.rejects(() => tailoring(task), /Record changed/);
  fx.user = user(OWNER);
  form.set("action", "remove");
  await changeTeam(form);
  fx.user = user(email);
  assert.equal(await tailorAccess(), false);
  await assert.rejects(() => tailoring(form), /Access denied/);
});

test("customer detail reads use the signed-in ID and deny other shoppers", async () => {
  const { getCustomerOrderById } =
    await import("../lib/orders/customer-orders.ts");
  docs.set("order.test", { _id: "order.test", clerkUserId: "a" });
  assert.equal(
    (await getCustomerOrderById("order.test", "a"))?._id,
    "order.test",
  );
  assert.equal(await getCustomerOrderById("order.test", "b"), null);
  assert.equal(await getCustomerOrderById("order.test", ""), null);
});
test("tailored order moves to dispatch, rider shares coarse proximity, replacement and completion close access", async () => {
  const { setTracking } = await import("../lib/actions/operations.ts");
  const { riderLink, sendRiderUpdate } =
    await import("../lib/actions/rider.ts");
  const { riderFor, dispatchId } = await import("../lib/commerce/dispatch.ts");
  const id = "order.dispatch",
    form = new FormData();
  form.set("id", id);
  docs.set(id, {
    _id: id,
    _type: "order",
    _rev: "fresh",
    status: "paid",
    tailoringStage: "sewing",
    items: [{ fulfilment: "custom" }],
    address: { dropoff: { lat: 6.55, lng: 3.4 } },
  });
  const act = (stage) => {
    form.set("stage", stage);
    form.set("rev", docs.get(id)._rev);
    return setTracking(form);
  };
  fx.user = user(email);
  await assert.rejects(() => act("shipped"));
  fx.user = user(OWNER);
  await assert.rejects(() => act("shipped"));
  form.set("stage", "ready");
  await tailoring(form);
  await act("packing");
  assert.equal(docs.get(id).packageStage, "packing");
  await assert.rejects(() => riderLink(id, false));
  form.set("trackingUrl", "javascript:alert(1)");
  await assert.rejects(() => act("shipped"));
  form.set("trackingUrl", "https://example.org/tracking");
  form.set("trackingCode", "T-7");
  await act("shipped");
  assert.equal(docs.get(id).trackingCode, "T-7");
  const first = await riderLink(id, false),
    second = await riderLink(id, false);
  fx.user = user(email);
  await assert.rejects(() => riderLink(id, false));
  const gps = { mode: "gps", lat: 6.552, lng: 3.4, accuracy: 15 };
  assert.equal((await sendRiderUpdate(first, gps)).ok, false);
  assert.equal((await sendRiderUpdate(second, gps)).ok, true);
  const stored = docs.get(dispatchId(id));
  assert.equal(stored.update.metres, 200);
  assert.equal(stored.update.lat, undefined);
  assert.ok(!JSON.stringify(stored).includes(second.split(".")[1]));
  assert.equal((await riderFor(docs.get(id))).update.nearby, true);
  assert.equal(
    (
      await sendRiderUpdate(second, {
        mode: "manual",
        minutes: 10,
        nearby: false,
      })
    ).ok,
    true,
  );
  assert.equal((await riderFor(docs.get(id))).update.minutes, 10);
  assert.equal((await sendRiderUpdate(second, { mode: "stop" })).ok, true);
  assert.equal((await riderFor(docs.get(id))).update, null);
  fx.user = user(OWNER);
  await riderLink(id, true);
  assert.equal((await sendRiderUpdate(second, gps)).ok, false);
  const third = await riderLink(id, false);
  await assert.rejects(() => act("delivered"));
  form.set("confirmed", "yes");
  await act("delivered");
  assert.equal(docs.get(id).address.dropoff, undefined);
  assert.equal((await sendRiderUpdate(third, gps)).ok, false);
  assert.deepEqual(
    docs.get(id).trackingEvents.map((e) => e.stage),
    ["ready", "packing", "shipped", "delivered"],
  );
});
test("fabric and colour removal preserve balances and reject stale or unauthorized changes", async () => {
  const { setClothVisibility } = await import("../lib/actions/operations.ts");
  for (const kind of ["fabricPattern", "fabricMaterial"]) {
    const form = new FormData();
    form.set("kind", kind);
    form.set("id", kind);
    form.set("rev", "v1");
    form.set("intent", "remove");
    docs.set(kind, {
      _id: kind,
      _type: kind,
      _rev: "v1",
      stockMeters: 12.5,
      enabled: true,
    });
    fx.user = user(email);
    await assert.rejects(() => setClothVisibility(form));
    fx.user = user(OWNER);
    await setClothVisibility(form);
    assert.equal(docs.get(kind).enabled, false);
    assert.equal(docs.get(kind).stockMeters, 12.5);
    form.set("intent", "restore");
    await assert.rejects(() => setClothVisibility(form));
    form.set("rev", docs.get(kind)._rev);
    await setClothVisibility(form);
    assert.equal(docs.get(kind).enabled, true);
  }
});
test("Excel endpoint requires admin identity and only serves allowlisted reports", async () => {
  const { GET } = await import("../app/api/admin/export/route.ts");
  const call = (report) =>
    GET(
      new Request(
        "https://store.example.com/api/admin/export?report=" + report,
      ),
    );
  fx.user = null;
  assert.equal((await call("inventory")).status, 401);
  fx.user = user(email);
  assert.equal((await call("insights")).status, 403);
  fx.user = user(OWNER);
  assert.equal((await call("unknown")).status, 400);
  const response = await call("inventory");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Disposition"), /\.xlsx/);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  assert.equal(new Uint8Array(await response.arrayBuffer())[0], 80);
});

test("first-party product interest, deduplication and admin workbooks use the same day totals", async () => {
  const { POST: record } = await import("../app/api/visits/route.ts");
  const { GET: download } = await import("../app/api/admin/export/route.ts");
  const { storeReport } = await import("../lib/commerce/report.ts");
  const { unzipSync, strFromU8 } = await import("fflate");
  const send = (data, origin = "https://store.example.com") =>
    record(
      new Request("https://store.example.com/api/visits", {
        method: "POST",
        headers: { "content-type": "application/json", origin },
        body: JSON.stringify(data),
      }),
    );
  const visitor = crypto.randomUUID();
  const add = {
    visitor,
    views: 1,
    clicks: 2,
    pieces: [{ slug: "forest-cargo", views: 1, clicks: 1, adds: 1 }],
  };
  assert.equal((await send(add, "https://example.net")).status, 403);
  assert.equal(
    (await send({ ...add, pieces: [...add.pieces, ...add.pieces] })).status,
    400,
  );
  assert.equal((await send(add)).status, 204);
  assert.equal(
    (
      await send({
        ...add,
        pieces: [{ slug: "wrong", views: 1, clicks: 2, adds: 1 }],
      })
    ).status,
    204,
  );
  fx.user = user(OWNER);
  const report = await storeReport(7);
  assert.equal(report.daily[0].visitors, 1);
  assert.equal(report.daily[0].views, 2);
  assert.equal(report.totals.clicks, 4);
  assert.equal(report.pieces.length, 1);
  assert.equal(report.pieces[0].adds, 1);
  assert.equal(report.pieces[0].views, 1);
  assert.equal(report.pieces[0].clicks, 1);
  for (const [name, num, needle] of [
    ["insights", 3, "Forest cargo"],
    ["fabrics", 2, "Indigo"],
    ["inventory", 1, "Cargo"],
  ]) {
    const result = await download(
      new Request(
        "https://store.example.com/api/admin/export?report=" + name + "&days=7",
      ),
    );
    assert.equal(result.status, 200);
    const files = unzipSync(new Uint8Array(await result.arrayBuffer()));
    const content = strFromU8(files["xl/worksheets/sheet" + num + ".xml"]);
    assert.ok(content.includes(needle));
    assert.equal(content.includes(visitor), false);
  }
});
test("rider updates expire and cannot use GPS without an opted-in drop-off", async () => {
  const { riderLink, sendRiderUpdate } =
    await import("../lib/actions/rider.ts");
  const { dispatchId } = await import("../lib/commerce/dispatch.ts");
  fx.user = user(OWNER);
  const id = "order.noPin";
  docs.set(id, { _id: id, _type: "order", status: "shipped" });
  const token = await riderLink(id, false);
  assert.equal(
    (
      await sendRiderUpdate(token, {
        mode: "gps",
        lng: 3,
        lat: 6,
        accuracy: 50,
      })
    ).ok,
    false,
  );
  const manual = { mode: "manual", minutes: 7, nearby: false };
  assert.equal((await sendRiderUpdate(token, manual)).ok, true);
  docs.get(dispatchId(id)).expires = Date.now() - 1;
  assert.equal((await sendRiderUpdate(token, manual)).ok, false);
});
