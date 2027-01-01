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
    "next/constants":
      "export const PHASE_PRODUCTION_BUILD='phase-production-build';",
    "next-sanity/live":
      "export const defineLive=()=>({sanityFetch: options => globalThis.shopFixture.live(options)});",
    "@/lib/sanity/queries/products":
      "export const PRODUCTS_BY_IDS_QUERY='pieces';",
    "@/lib/sanity/queries/fabrics":
      "export const FABRIC_MATERIALS_QUERY='fabric';",
    "next/cache": "export const revalidatePath=()=>{};",
    "next/navigation": "export const redirect=()=>{},unstable_rethrow=()=>{};",
    "next/headers":
      "export const headers=async()=>new Headers({origin:'https://store.example.com'});",
    "next/server": "export const NextResponse=Response,connection=async()=>{};",
  }),
);
const docs = new Map();
let initialized;
const db = {
  withConfig() {
    return this;
  },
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
  assets: {
    async upload() {
      return { _id: "image-red" };
    },
  },
  async fetch(query, params) {
    if (
      query.includes(
        '"colours":*[_type=="product" && shirtOriginal._ref==^._id]',
      )
    )
      return docs.get(params.id);
    if (query.includes("$photo in")) return false;
    if (query.includes("_id==$categoryId")) return { slug: params.categoryId };
    if (query.includes("pattern._ref==$patternId"))
      return params.ids.filter(
        (id) =>
          docs.get(id)?.pattern?._id === params.patternId &&
          docs.get(id)?.enabled,
      ).length;
    if (query.includes("_id==$source&&enabled&&pattern->enabled")) {
      const fabric = docs.get(params.source);
      return fabric?.enabled && fabric.pattern?.enabled
        ? {
            patternId: fabric.pattern._id,
            colorName: fabric.colorName,
            colorHex: fabric.colorHex,
          }
        : null;
    }
    if (query.includes("source in $ids"))
      return [...docs.values()].filter(
        (r) => r._type === "pieceCost" && params.ids.includes(r.source),
      );
    if (query.includes("terminalShipmentId==$id"))
      return [...docs.values()].find(
        (r) =>
          r.terminalShipmentId === params.id && r.terminalMode === params.mode,
      );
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
    if (query === "fabric" && docs.has("twill")) return [docs.get("twill")];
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
    if (query.includes("clerkUserId==$user && status==")) {
      assert.match(query, /deliveryAtDispatch==true/);
      return [...docs.values()]
        .filter(
          (d) =>
            d.clerkUserId === params.user &&
            d.deliveryAtDispatch &&
            d.status === "paid" &&
            d.packageStage === "packed" &&
            !d.deliveryPaymentId &&
            !d.deliveryBill?.paidAt &&
            (!d.deliveryChoice ||
              d.deliveryBill?.id ||
              (d.deliveryChoice === "rider" &&
                d.riderPickup?.instructions &&
                !d.riderPickup?.reference)),
        )
        .map((d) => ({
          _id: d._id,
          expires: d.deliveryBill?.expiresAt,
          pickup: d.deliveryChoice === "rider",
        }));
    }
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
      createOrReplace(doc) {
        staged.set(doc._id, doc);
        return this;
      },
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
// Original checkout tests explicitly exercise the legacy store and Terminal paths.
process.env.DELIVERY_PROVIDER = "legacy";
delete process.env.TERMINAL_MODE;
delete process.env.TERMINAL_SECRET_KEY;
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
    if (
      specifier === "./client" &&
      (context.parentURL?.endsWith("/sanity/lib/admin-actions.ts") ||
        context.parentURL?.endsWith("/sanity/lib/live.ts"))
    )
      specifier = "@/sanity/lib/client";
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
  category: { slug: "shorts" },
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
test("the public catalogue retries once, distinguishes a missing piece from an outage and recovers", async (t) => {
  const { optionalContent } = await import("../sanity/lib/live.ts");
  const options = { query: "piece", params: { slug: "cargo" } };
  const failure = async () => {
    throw new TypeError("fetch failed");
  };
  fx.live = failure;
  const direct = t.mock.method(db, "fetch", failure);
  assert.deepEqual(await optionalContent(options), {
    data: null,
    unavailable: true,
  });
  assert.equal(direct.mock.callCount(), 1);
  const [query, params, read] = direct.mock.calls[0].arguments;
  assert.equal(query, options.query);
  assert.deepEqual(params, options.params);
  assert.equal(read.perspective, "published");
  assert.equal(read.useCdn, false);
  assert.ok(read.signal instanceof AbortSignal);
  direct.mock.mockImplementation(async () => null);
  assert.deepEqual(await optionalContent(options), {
    data: null,
    unavailable: false,
  });
  direct.mock.mockImplementation(async () => product);
  assert.deepEqual(await optionalContent(options), {
    data: product,
    unavailable: false,
  });
  fx.live = async () => ({ data: product });
  assert.deepEqual(await optionalContent(options), {
    data: product,
    unavailable: false,
  });
  assert.equal(direct.mock.callCount(), 3);
  delete fx.live;
});

test("a stock read timeout is different from invalid lines or verified unavailability", async (t) => {
  const { fetchCartAvailability } = await import("../lib/actions/stock.ts");
  const check = t.mock.method(db, "fetch", async () => {
    throw new TypeError("fetch failed");
  });
  assert.deepEqual(await fetchCartAvailability([]), { status: "invalid" });
  assert.equal(check.mock.callCount(), 0);
  assert.deepEqual(await fetchCartAvailability([line]), {
    status: "unavailable",
  });
  assert.equal(check.mock.callCount(), 1);
  const options = check.mock.calls[0].arguments[2];
  assert.equal(options.cache, "no-store");
  assert.ok(options.signal instanceof AbortSignal);
  check.mock.restore();
  const missing = await fetchCartAvailability([line]);
  assert.equal(missing.status, "verified");
  assert.equal(missing.lines[0].isOutOfStock, true);
  docs.set(product._id, product);
  const recovered = await fetchCartAvailability([line]);
  assert.equal(recovered.status, "verified");
  assert.equal(recovered.lines[0].isOutOfStock, false);
  docs.delete(product._id);
});

test("visit tracking handles connection failures without replaying uncertain writes", async (t) => {
  const { POST: record } = await import("../app/api/visits/route.ts");
  const attempts = [];
  const commit = t.mock.method(db, "transaction", () => ({
    createIfNotExists() {
      return this;
    },
    patch() {
      return this;
    },
    async commit(options) {
      attempts.push(options);
      throw new Error("timeout");
    },
  }));
  const response = await record(
    new Request("https://store.example.com/api/visits", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://store.example.com",
      },
      body: JSON.stringify({
        visitor: crypto.randomUUID(),
        views: 1,
        clicks: 0,
      }),
    }),
  );
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.equal(attempts.length, 1);
  assert.ok(attempts[0].signal instanceof AbortSignal);
  commit.mock.restore();
});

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
    previousDay: null,
    audience: "guest",
    channel: "ChatGPT",
    views: 1,
    clicks: 2,
    pieces: [{ slug: "forest-cargo", views: 1, clicks: 1, adds: 1 }],
  };
  assert.equal((await send(add, "https://example.net")).status, 403);
  assert.equal(
    (await send({ ...add, pieces: [...add.pieces, ...add.pieces] })).status,
    400,
  );
  assert.equal((await send({ ...add, previousDay: "2999-01-01" })).status, 400);
  assert.equal((await send(add)).status, 204);
  assert.equal(
    (
      await send({
        ...add,
        audience: "signedIn",
        pieces: [{ slug: "wrong", views: 1, clicks: 2, adds: 1 }],
      })
    ).status,
    204,
  );
  fx.user = user(OWNER);
  const report = await storeReport(7);
  assert.equal(report.audience.current.unique, 1);
  assert.equal(report.audience.current.signedIn, 1);
  assert.equal(report.audience.current.guests, 0);
  assert.deepEqual(report.audience.channels, [
    { name: "ChatGPT", visitors: 1 },
  ]);
  const extended = await storeReport("15m");
  assert.equal(extended.range.key, "15m");
  assert.equal(extended.audience.current.unique, 1);
  assert.equal(extended.audience.trend[0].unique, 1);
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
    if (name === "insights") {
      for (const [index, title] of [
        [4, "Previous period"],
        [5, "Target margin %"],
        [6, "Product"],
        [7, "Size"],
        [8, "ChatGPT"],
        [9, "Distinct browsers"],
      ]) {
        const sheet = strFromU8(files["xl/worksheets/sheet" + index + ".xml"]);
        assert.ok(sheet.includes(title));
        assert.equal(sheet.includes(visitor), false);
        if (index === 6 || index === 7)
          assert.ok(sheet.includes("Gross profit NGN"));
      }
    }
  }
});
test("long-range Insights folds each page of visitor records once and exports the same dates", async (t) => {
  const { storeReport } = await import("../lib/commerce/report.ts");
  const { GET: download } = await import("../app/api/admin/export/route.ts");
  const { unzipSync, strFromU8 } = await import("fflate");
  fx.user = user(OWNER);
  const original = db.fetch.bind(db);
  const cursors = [];
  const page = (first, length, date) =>
    Array.from({ length }, (_, index) => ({
      _id: "visits." + String(first + index).padStart(4, "0"),
      day: date,
      views: 1,
      clicks: 0,
      measured: true,
      guest: true,
      channel: "Google",
    }));
  t.mock.method(db, "fetch", async (query, params, ...rest) => {
    if (query.includes('"interest":*')) {
      assert.equal(params.after, "");
      return {
        visits: page(0, 1000, params.until),
        catalogue: [],
        orders: [],
        interest: [],
      };
    }
    if (query.includes('_type=="storeVisit"')) {
      assert.ok(
        query.includes("_id > $after") && query.includes("order(_id asc)"),
      );
      cursors.push(params.after);
      if (params.after === "visits.0999") return page(1000, 1000, params.until);
      assert.equal(params.after, "visits.1999");
      return page(2000, 3, params.until);
    }
    return original(query, params, ...rest);
  });
  const report = await storeReport("240m", false);
  assert.equal(report.range.days, 7305);
  assert.deepEqual(cursors, ["visits.0999", "visits.1999"]);
  assert.equal(report.audience.current.unique, 2003);
  assert.equal(report.audience.channels[0].visitors, 2003);
  assert.equal(report.totals.views, 2003);
  assert.equal(report.audience.trend[0].guests, 2003);
  const res = await download(
    new Request(
      "https://store.example.com/api/admin/export?report=insights&days=240m",
    ),
  );
  assert.equal(res.status, 200);
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
  const xml = (n) => strFromU8(files["xl/worksheets/sheet" + n + ".xml"]);
  assert.ok(xml(1).includes("Last 20 years"));
  assert.ok(xml(2).includes(report.range.start));
  assert.ok(xml(9).includes(report.range.end));
  assert.ok(xml(8).includes("2003"));
  assert.ok(!xml(8).includes("visits."));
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

test("courier city directory checks sign-in and state, returning only city names", async (t) => {
  const { GET } = await import("../app/api/delivery/cities/route.ts");
  const save = globalThis.fetch;
  const originalUser = fx.user;
  t.after(() => {
    globalThis.fetch = save;
    fx.user = originalUser;
    delete process.env.TERMINAL_MODE;
    delete process.env.TERMINAL_SECRET_KEY;
  });
  process.env.TERMINAL_MODE = "sandbox";
  process.env.TERMINAL_SECRET_KEY = "fake-test-only";
  let calls = 0;
  globalThis.fetch = async (url, req) => {
    calls++;
    assert.equal(req.method, "GET");
    assert.equal(req.headers.Authorization, "Bearer fake-test-only");
    assert.equal(
      url,
      "https://sandbox.terminal.africa/v1/cities?country_code=NG&state_code=LA",
    );
    return Response.json({
      status: true,
      data: [
        { name: "Ikeja", countryCode: "NG", stateCode: "LA", id: "hidden" },
        { name: "Gbagada", countryCode: "NG", stateCode: "LA" },
        { name: "Gbagada" },
      ],
    });
  };
  const lookup = (state) =>
    GET(
      new Request(
        "https://store.example.com/api/delivery/cities?state=" +
          encodeURIComponent(state),
      ),
    );
  fx.user = null;
  assert.equal((await lookup("Lagos")).status, 401);
  fx.user = user(email);
  assert.equal((await lookup("Lagos&state_code=OG")).status, 400);
  assert.equal(calls, 0);
  assert.deepEqual(await (await lookup("Lagos")).json(), ["Gbagada", "Ikeja"]);
  assert.equal(calls, 1);
  globalThis.fetch = async () =>
    Response.json({ status: false, message: "private" }, { status: 403 });
  const failure = await lookup("Lagos");
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), "");
});

test("priced custom order travels from a server quote to signed Paystack and Terminal events with one wallet debit", async (t) => {
  const { deliveryQuote } = await import("../lib/actions/delivery.ts");
  const {
    saveShippingProfile,
    connectShippingUpdates,
    arrangeCourier,
    setCourierCheckout,
  } = await import("../lib/actions/terminal.ts");
  const { POST: webhook } = await import("../app/webhook/terminal/route.ts");
  const { setTracking } = await import("../lib/actions/operations.ts");
  const { describeFabric } = await import("../lib/customization/fabrics.ts");
  const { pricedOptions } = await import("../lib/commerce/costs.ts");
  const { profileId, courierCheckout } =
    await import("../lib/commerce/terminal.ts");
  const save = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = save;
    delete process.env.TERMINAL_MODE;
    delete process.env.TERMINAL_SECRET_KEY;
    docs.delete("twill");
  });
  process.env.TERMINAL_MODE = "sandbox";
  process.env.TERMINAL_SECRET_KEY = "fake-test-only";
  let previewOnly = false;
  let rejectedAddress;
  let charge = 0,
    price = 7200,
    state = "confirmed",
    last,
    profileCalls = 0,
    calls = 0;
  const service = {
    carrier_name: "Test Express",
    carrier_slug: "express",
    currency: "NGN",
    delivery_eta: 2880,
    pickup_options: [{ type: "pickup" }],
  };
  globalThis.fetch = async (url, req) => {
    if (url.startsWith("https://api.paystack.co/")) return save(url, req);
    assert.ok(url.startsWith("https://sandbox.terminal.africa/v1/"));
    assert.equal(req.headers.Authorization, "Bearer fake-test-only");
    const body = req.body && JSON.parse(req.body);
    const ok = (data) => Response.json({ status: true, data });
    if (url.endsWith("/cities?country_code=NG&state_code=LA"))
      return ok([
        { name: "Ikeja", countryCode: "NG", stateCode: "LA", id: "hidden" },
        { name: "Gbagada", countryCode: "NG", stateCode: "LA" },
        { name: "Gbagada" },
      ]);
    if (url.endsWith("/packaging")) {
      profileCalls++;
      return ok({ packaging_id: "PA-1" });
    }
    if (url.endsWith("/webhooks")) {
      assert.equal(body.live, false);
      return ok({ webhook_id: "WA-1" });
    }
    if (url.endsWith("/rates/shipment/quotes")) {
      last = body;
      calls++;
      if (rejectedAddress)
        return Response.json(
          {
            status: false,
            message:
              rejectedAddress + " Address - Invalid city, private details",
          },
          { status: 400 },
        );
      const ids =
        body.persist_data && !previewOnly
          ? {
              rate_id: "RT-A",
              pickup_address: "AD-A",
              delivery_address: "AD-B",
              parcel: "PC-1",
            }
          : { id: "rate_preview" };
      return ok(price ? [{ ...service, ...ids, amount: price }] : []);
    }
    if (url.endsWith("/shipments")) {
      assert.equal(body.shipment_purpose, "commercial");
      return ok({ shipment_id: "SH-A" });
    }
    if (url.endsWith("/shipments/pickup")) {
      assert.equal(body.shipment_id, "SH-A");
      assert.equal(body.rate_id, "RT-A");
      charge++;
    } else assert.ok(url.endsWith("/shipments/SH-A"));
    return ok({
      shipment_id: "SH-A",
      status: state,
      extras: {
        tracking_number: "WAY-1",
        tracking_url: "https://track.terminal.africa/SH-A",
      },
    });
  };
  const form = new FormData();
  for (const [k, v] of Object.entries({
    name: "Mail bag",
    type: "box",
    height: 4,
    width: 23,
    length: 35,
    weight: 0.05,
    maxGrams: 3000,
    rev: "",
    line1: "12 Example Street",
    city: "Gbagada",
    first_name: "Demo",
    last_name: "Name",
    zip: "100001",
    phone: "+2348123456789",
    email,
  }))
    form.set(k, String(v));
  fx.user = user(email);
  await assert.rejects(() => saveShippingProfile(form));
  fx.user = user(OWNER);
  form.set("city", "Unlisted pickup");
  assert.equal((await saveShippingProfile(form)).ok, false);
  assert.equal(profileCalls, 0);
  form.set("city", "Ifako-Gbagada");
  assert.equal((await saveShippingProfile(form)).ok, true);
  assert.equal(docs.get(profileId()).config.sender.city, "Gbagada");
  // Simulate a collection profile saved before the directory was added.
  docs.get(profileId()).config.sender.city = "Ifako-Gbagada";
  assert.equal(
    (await connectShippingUpdates(docs.get(profileId())._rev)).ok,
    true,
  );
  assert.equal(await courierCheckout(), false);
  const revBefore = docs.get(profileId())._rev;
  fx.user = user(email);
  await assert.rejects(() => setCourierCheckout(revBefore, true));
  fx.user = user(OWNER);
  assert.equal((await setCourierCheckout(revBefore, true)).ok, true);
  assert.equal(await courierCheckout(), true);
  assert.equal(profileCalls, 1);
  const cloth = {
    _id: "twill",
    _rev: "clothv",
    _type: "fabricMaterial",
    stockMeters: 5.49,
    colorHex: "#120909",
    colorName: "Brown",
    enabled: true,
    pattern: { _id: "batik", name: "Cotton", enabled: true },
  };
  const skirt = {
    ...product,
    _id: "cut",
    name: "Skirt",
    price: 0,
    category: { slug: "skirts" },
    previewPatternId: "batik",
    customOnly: false,
    stock: 0,
    customizationEnabled: true,
    fabricRequiredMeters: 2.74,
    shippingGrams: 360,
  };
  docs.set("cut", skirt);
  docs.set("twill", cloth);
  docs.set("style", {
    _type: "pieceCost",
    source: "cut",
    yards: 3,
    tailoring: 5000,
    packaging: 1000,
    profit: 7000,
  });
  docs.set("cost", {
    _type: "pieceCost",
    source: "twill",
    bundleYards: 6,
    bundlePrice: 24000,
  });
  const options = await pricedOptions(skirt, [cloth]);
  assert.equal(options[0].customPrice, 25000);
  assert.ok(
    !/"profit"|"tailoring"|"bundlePrice"/.test(JSON.stringify(options)),
  );
  assert.deepEqual(options[0].cuts["4XL"], {
    price: 33000,
    usageCm: 457,
    usageYards: 5,
  });
  const { unitPricing } = await import("../lib/commerce/parcel.ts");
  const ready = {
    ...skirt,
    originalMaterialId: "twill",
    sizeStock: null,
    stock: 2,
    price: 60000,
  };
  const readyLine = { ...line, productId: skirt._id, alphaSize: "4XL" };
  const priceReady = await unitPricing([readyLine], [ready]);
  assert.deepEqual(priceReady(ready, readyLine), { price: 68000 });
  assert.deepEqual(priceReady(ready, { ...readyLine, alphaSize: "L" }), {
    price: 60000,
  });
  const customization = { ...describeFabric(cloth, skirt), fabricUsageCm: 1 };
  const piece = {
    ...line,
    name: "Skirt",
    price: 33000,
    alphaSize: "4XL",
    productId: "cut",
    customization,
    lineId: createCartLineId("cut", undefined, "4XL", customization, 166),
  };
  const ship = {
    ...address,
    name: "Test Order",
    postcode: "00233",
    country: "GH",
    state: "Greater Accra",
    city: "Accra",
  };
  fx.user = user(email);
  const destination = {
    line1: ship.line1,
    state: ship.state,
    city: ship.city,
    country: ship.country,
    postcode: ship.postcode,
  };
  const smaller = {
    ...piece,
    price: 25000,
    alphaSize: "L",
    lineId: createCartLineId("cut", undefined, "L", customization, 166),
  };
  const local = {
    line1: address.line1,
    country: "NG",
    state: "Lagos",
    city: "Lagos Gbagada",
    postcode: "100234",
  };
  assert.match(
    (await deliveryQuote({ ...local, postcode: "100" }, [piece])).error,
    /six-digit/,
  );
  assert.equal(calls, 0);
  assert.equal((await deliveryQuote(local, [piece])).quote?.fee, 7200);
  assert.equal(last.pickup_address.city, "Gbagada");
  assert.equal(last.pickup_address.line1, "12 Example Street, Ifako-Gbagada");
  assert.equal(last.delivery_address.city, "Gbagada");
  assert.equal(last.delivery_address.line1, address.line1);
  assert.equal(last.persist_data, false);
  rejectedAddress = "Pickup";
  const pickupError = (await deliveryQuote(local, [piece])).error;
  assert.match(pickupError, /store’s pickup address/);
  assert.doesNotMatch(pickupError, /private details/);
  rejectedAddress = "Delivery";
  const cityError = (await deliveryQuote(local, [piece])).error;
  assert.match(cityError, /delivery city/);
  assert.doesNotMatch(cityError, /private details/);
  rejectedAddress = undefined;
  assert.ok((await deliveryQuote(destination, [smaller])).quote);
  assert.ok((await deliveryQuote(destination, [piece, smaller])).error);
  const quoted = await deliveryQuote(destination, [piece]);
  assert.ok(quoted.quote, quoted.error);
  assert.equal(quoted.quote.fee, 7200);
  assert.equal(quoted.quote.tailored, true);
  assert.equal(last.parcel.items[0].weight, 0.36);
  assert.equal(last.delivery_address.country, "GH");
  assert.equal(last.delivery_address.email, undefined);
  assert.equal(last.persist_data, false);
  const ref = quoted.quote.service;
  assert.equal(
    (await createCheckoutSession([{ ...piece, price: 25000 }], ship, 7200, ref))
      .success,
    false,
  );
  assert.equal(
    (await createCheckoutSession([piece], ship, 7200, "other")).success,
    false,
  );
  price = 0;
  assert.ok((await deliveryQuote(destination, [piece])).error);
  price = 7900;
  assert.equal(
    (await createCheckoutSession([piece], ship, 7200, ref)).success,
    false,
  );
  assert.equal(
    (await createCheckoutSession([piece], ship, 7900, ref)).success,
    true,
  );
  assert.equal(initialized.amount, 4090000);
  assert.equal(charge, 0);
  const body = JSON.stringify({
    event: "charge.success",
    data: { ...initialized, status: "success", customer: { email } },
  });
  const sig = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(body)
    .digest("hex");
  assert.equal(
    (
      await POST(
        new Request("https://store.example.com/webhook/paystack", {
          method: "POST",
          body,
          headers: { "x-paystack-signature": sig },
        }),
      )
    ).status,
    200,
  );
  const order = [...docs.values()].find((o) => o.terminalService === ref);
  const id = order._id;
  assert.equal(order.tailoringStage, "queued");
  assert.equal(order.workingDays, true);
  assert.equal(docs.get("twill").stockMeters, 0.92);
  assert.equal(order.items[0].customization.fabricUsageCm, 457);
  assert.equal(order.items[0].alphaSize, "4XL");
  await assert.rejects(() => arrangeCourier(id, "rev"));
  fx.user = user(OWNER);
  order._rev = "rev";
  assert.equal((await arrangeCourier(id, "rev")).ok, false);
  const task = new FormData();
  task.set("id", id);
  async function step(stage, update = setTracking) {
    task.set("rev", docs.get(id)._rev);
    task.set("stage", stage);
    await update(task);
  }
  await step("ready", tailoring);
  await step("packing");
  await step("packed");
  const rev = docs.get(id)._rev;
  const review = await arrangeCourier(id, rev);
  assert.equal(review.preview.fee, 7900);
  const approve = { approved: true, fee: 7900, service: ref };
  previewOnly = true;
  assert.equal((await arrangeCourier(id, rev, approve)).ok, false);
  assert.equal(charge, 0);
  previewOnly = false;
  price = 8500;
  const delta = await arrangeCourier(id, rev, approve);
  assert.equal(delta.preview.fee, 8500);
  assert.equal(charge, 0);
  assert.equal(
    (await arrangeCourier(id, rev, { ...approve, fee: 8500 })).ok,
    true,
  );
  assert.equal(last.persist_data, true);
  assert.equal(last.delivery_address.email, email);
  assert.equal((await arrangeCourier(id, rev, approve)).ok, false);
  assert.equal(charge, 1);
  assert.equal(docs.get(id).trackingCode, "WAY-1");
  assert.equal(docs.get(id).status, "paid");
  assert.equal(docs.get(id).shippingFee, 7900);
  assert.equal(docs.get(id).terminalAmount, 8500);
  const json = JSON.stringify({
    event: "shipment.updated",
    data: { shipment_id: "SH-A", status: "delivered" },
  });
  const valid = createHmac("sha512", process.env.TERMINAL_SECRET_KEY)
    .update(json)
    .digest("hex");
  const event = (signature) =>
    webhook(
      new Request("https://store.example.com/webhook/terminal", {
        method: "POST",
        body: json,
        headers: { "x-terminal-signature": signature },
      }),
    );
  assert.equal((await event("0".repeat(128))).status, 401);
  assert.equal(
    (await setCourierCheckout(docs.get(profileId())._rev, false)).ok,
    true,
  );
  assert.equal(await courierCheckout(), false);
  state = "in-transit";
  assert.equal((await event(valid)).status, 200);
  assert.equal(docs.get(id).status, "shipped");
  state = "delivered";
  assert.equal((await event(valid)).status, 200);
  assert.equal((await event(valid)).status, 200);
  assert.equal(docs.get(id).status, "delivered");
  assert.equal(
    docs.get(id).trackingEvents.filter((e) => e.stage === "delivered").length,
    1,
  );
  assert.ok(calls >= 5);
});

test("saving an inventory style links the photograph, stores private cuts and produces the same selection prices", async () => {
  const { saveProductFromForm } =
    await import("../sanity/lib/admin-actions.ts");
  const { costDocument, pricedOptions } =
    await import("../lib/commerce/costs.ts");
  const { purchaseOptions } = await import("../lib/customization/purchase.ts");
  const roll = {
    _id: "oak",
    enabled: true,
    _type: "fabricMaterial",
    colorName: "Green",
    colorHex: "#28634a",
    stockMeters: 4.14,
    pattern: { enabled: true, _id: "stone", name: "Stone resist" },
  };
  docs.set(roll._id, roll);
  await db.createOrReplace(
    costDocument(roll._id, { bundleYards: 6, bundlePrice: 24000 }),
  );
  const id = "oak-cargo";
  docs.set(id, { _id: id, _type: "product", _rev: "o1" });
  const form = new FormData();
  for (const [key, value] of Object.entries({
    revision: "o1",
    categoryId: "trousers",
    colourMode: "options",
    fitProfile: "unisex",
    sampleSize: "XL",
    name: "Cargo",
    price: 60000,
    perSize: "on",
    offerL: "on",
    sizeL: 2,
    offer4XL: "on",
    size4XL: 1,
    customizationEnabled: "on",
    catalogVisible: "on",
    originalMaterial: roll._id,
    yards: 3,
    tailoring: 5000,
    packaging: 1000,
    profit: 7000,
    cut2XL: "4.5",
    cutM: "0",
  }))
    form.set(key, String(value));
  fx.user = user(email);
  await assert.rejects(() => saveProductFromForm(id, form), /Forbidden/);
  fx.user = user(OWNER);
  await saveProductFromForm(id, form);
  const product = docs.get(id);
  assert.equal(product.sampleSize, "XL");
  assert.equal(product.originalMaterial._ref, "oak");
  assert.equal(product.color, "green");
  assert.equal(product.previewPattern._ref, "stone");
  assert.equal(product.stock, 0);
  assert.equal(product.customOnly, true);
  assert.equal(product.fitProfile, "unisex");
  assert.equal(product.colourMode, "options");
  assert.equal(product.sizeStock, null);
  assert.equal(product.fabricRequiredMeters, 2.74);
  assert.equal(product.cuts, undefined);
  assert.equal(product.profit, undefined);
  const priced = await pricedOptions(
    {
      ...product,
      category: { slug: "trousers" },
      previewPatternId: product.previewPattern._ref,
    },
    [roll],
  );
  assert.equal(priced[0].cuts.M, null);
  assert.equal(priced[0].cuts["2XL"].usageCm, 411);
  const shop = {
    ...product,
    category: { slug: "trousers" },
    originalMaterialId: product.originalMaterial._ref,
    previewPatternId: product.previewPattern._ref,
  };
  const options = purchaseOptions(shop, priced, [], true, true);
  assert.equal(options.options.find((o) => o.size === "M").kind, "unavailable");
  assert.equal(options.options.find((o) => o.size === "2XL").price, 31000);
  assert.equal(options.options.find((o) => o.size === "4XL").price, 0);
  assert.equal(
    options.options.find((o) => o.size === "4XL").kind,
    "unavailable",
  );
  assert.equal(options.options.find((o) => o.size === "L").price, 25000);
  assert.equal(options.options.find((o) => o.size === "L").kind, "tailored");
  form.delete("profit");
  form.set("readyUnitCost", "");
  form.set("marginPercent", "");
  await saveProductFromForm(id, form);
  assert.equal((await pricedOptions(shop, [roll]))[0].cuts.L.price, 25000);
  form.set("marginPercent", "20");
  await saveProductFromForm(id, form);
  const updated = (await pricedOptions(shop, [roll]))[0];
  assert.equal(updated.cuts.L.price, 22500);
  assert.equal(updated.cuts["2XL"].price, 30000);
  assert.equal(docs.get(id).marginPercent, undefined);
  assert.equal(JSON.stringify(updated).includes("unitCost"), false);
  form.set("revision", "superseded");
  await assert.rejects(() => saveProductFromForm(id, form), /product changed/);
  form.set("revision", "o1");
  form.set("marginPercent", "100");
  await assert.rejects(() => saveProductFromForm(id, form), /marginPercent/);
  form.set("marginPercent", "20");
  roll.enabled = false;
  await assert.rejects(() => saveProductFromForm(id, form), /active fabric/);
});

test("publishing a dress verifies the sample and image tags and preserves photo details", async () => {
  const { saveProductFromForm } =
    await import("../sanity/lib/admin-actions.ts");
  fx.user = user(OWNER);
  const id = "test-dress";
  const photo = {
    _key: "front",
    asset: { _ref: "front1" },
    crop: { top: 0.1 },
    alt: "Front",
  };
  docs.set(id, {
    _id: id,
    _rev: "d1",
    _type: "product",
    catalogVisible: false,
    images: [photo, { _key: "second", asset: { _ref: "back1" } }],
  });
  const original = {
    _id: "dye",
    colorName: "Moss",
    colorHex: "#007755",
    enabled: true,
    pattern: { _id: "star", enabled: true },
  };
  docs.set("dye", original);
  docs.set("sky", {
    ...original,
    _id: "sky",
    colorName: "Blue",
    colorHex: "#0000ff",
  });
  docs.set("wrong", {
    ...original,
    _id: "wrong",
    pattern: { _id: "different", enabled: true },
  });
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "Dress",
    categoryId: "gowns",
    colourMode: "options",
    revision: "d1",
    catalogVisible: "on",
    offerL: "on",
    sizeL: "1",
    price: "50000",
    "photoMaterial.front": "",
    "photoMaterial.second": "wrong",
    "photoSize.second": "XL",
  }))
    form.set(key, value);
  await assert.rejects(
    () => saveProductFromForm(id, form),
    /fabric and colour/,
  );
  form.set("originalMaterial", "dye");
  await assert.rejects(
    () => saveProductFromForm(id, form),
    /size in the main photo/,
  );
  form.set("sampleSize", "6XL");
  await assert.rejects(() => saveProductFromForm(id, form), /photo size/);
  form.set("sampleSize", "L");
  await assert.rejects(() => saveProductFromForm(id, form), /photo colours/);
  assert.equal(docs.get(id).catalogVisible, false);
  form.set("photoMaterial.second", "sky");
  await saveProductFromForm(id, form);
  const saved = docs.get(id);
  assert.equal(saved.catalogVisible, true);
  assert.equal(saved.sampleSize, "L");
  assert.equal(saved.images[1].photoSize, "XL");
  assert.equal(saved.images[1].photoMaterial._ref, "sky");
  assert.deepEqual(saved.images[0].crop, photo.crop);
  assert.equal(saved.images[0].alt, "Front");
  assert.deepEqual(saved.images[0].asset, photo.asset);
});

test("checkout refuses forged shirts, requires gown height and queues only real tailoring after payment", async () => {
  const { pricedOptions, costDocument } =
    await import("../lib/commerce/costs.ts");
  const { parcelForCart } = await import("../lib/commerce/parcel.ts");
  const { describeFabric } = await import("../lib/customization/fabrics.ts");
  fx.user = { ...user(email), id: "user_top" };
  const cloth = {
    _id: "twill",
    _type: "fabricMaterial",
    _rev: "testrev",
    stockMeters: 6,
    colorHex: "#0000ff",
    colorName: "Blue",
    enabled: true,
    pattern: { _id: "star", name: "Star lattice", enabled: true },
  };
  const p = {
    _id: "top",
    _type: "product",
    _rev: "s1",
    name: "Cotton shirt",
    hasPhoto: true,
    color: "green",
    material: "cotton",
    previewPatternId: "star",
    originalMaterialId: "dye",
    category: { slug: "shirts" },
    price: 20000,
    stock: 4,
    shippingGrams: 350,
    customizationEnabled: true,
    fabricRequiredMeters: 2.74,
  };
  docs.set("top", p);
  docs.set("twill", cloth);
  await db.createOrReplace(
    costDocument("top", {
      yards: 3,
      tailoring: 5000,
      packaging: 1000,
      profit: 7000,
    }),
  );
  await db.createOrReplace(
    costDocument("twill", { bundleYards: 6, bundlePrice: 24000 }),
  );
  const customization = describeFabric(cloth, p);
  const item = {
    name: p.name,
    productId: p._id,
    quantity: 1,
    price: 29000,
    alphaSize: "2XL",
    customization,
    lineId: createCartLineId("top", undefined, "2XL", customization),
  };
  const other = { ...p, previewPatternId: "other" };
  assert.deepEqual(await pricedOptions(other, [cloth]), []);
  docs.set("top", other);
  await assert.rejects(() => parcelForCart([item]), /unavailable/);
  assert.equal(
    (await createCheckoutSession([item], address, 2200)).success,
    false,
  );
  docs.set("top", p);
  assert.deepEqual(await pricedOptions(p, [cloth]), []);
  assert.equal(
    (await createCheckoutSession([item], address, 2200)).success,
    false,
  );
  const ready = {
    ...item,
    price: 20000,
    customization: undefined,
    lineId: createCartLineId("top", undefined, "2XL"),
  };
  assert.equal(
    (await createCheckoutSession([ready], address, 2200)).success,
    false,
  );
  docs.set("top", { ...p, availableSizes: ["L"] });
  assert.equal(
    (await createCheckoutSession([ready], address, 2200)).success,
    false,
  );
  docs.set("top", { ...p, category: { slug: "short-gowns" } });
  const refused = await createCheckoutSession([item], address, 2200);
  assert.equal(refused.success, false);
  assert.match(refused.error, /height/i);
  item.heightCm = 173;
  item.lineId = createCartLineId("top", undefined, "2XL", customization, 173);
  const [parcel] = await parcelForCart([item]);
  assert.equal(parcel.fulfilment, "custom");
  const checkout = await createCheckoutSession([item], address, 2200);
  assert.ok(checkout.success, checkout.error);
  const body = JSON.stringify({
    event: "charge.success",
    data: { ...initialized, status: "success", customer: { email } },
  });
  const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(body)
    .digest("hex");
  const response = await POST(
    new Request("https://store.example.com/webhook/paystack", {
      method: "POST",
      body,
      headers: { "x-paystack-signature": signature },
    }),
  );
  assert.equal(response.status, 200);
  const order = [...docs.values()].find(
    (d) => d._type === "order" && d.clerkUserId === "user_top",
  );
  assert.equal(order.tailoringStage, "queued");
  assert.equal(order.items[0].heightCm, 173);
  assert.equal(order.items[0].unitCostAtPurchase, 22000);
  assert.equal(parcel.unitCost, undefined);
  assert.equal(order.items[0].fulfilment, "custom");
  assert.equal(order.items[0].colour, "Blue");
  assert.equal(order.items[0].customization.fabricUsageCm, 366);
  assert.equal(docs.get("twill").stockMeters, 2.34);
  assert.equal(docs.get("top").stock, 4);
});

test("a paid tie in another dye debits the correct roll once and stays out of tailoring", async () => {
  const { describeFabric } = await import("../lib/customization/fabrics.ts");
  const { parcelForCart } = await import("../lib/commerce/parcel.ts");
  const { pricedOptions } = await import("../lib/commerce/costs.ts");
  const cloth = {
    _id: "twill",
    _type: "fabricMaterial",
    _rev: "testrev",
    stockYards: 6,
    stockMeters: 5.49,
    colorHex: "#0000ff",
    colorName: "Blue",
    enabled: true,
    pattern: { _id: "star", name: "Star lattice", enabled: true },
  };
  const tie = {
    _id: "tie",
    _type: "product",
    _rev: "r",
    name: "Tie",
    category: { slug: "ties" },
    price: 9000,
    stock: 1,
    color: "red",
    previewPatternId: "star",
    originalMaterialId: "red",
    customOnly: true,
    customizationEnabled: true,
    fabricRequiredMeters: 0.46,
    shippingGrams: 100,
  };
  docs.set("tie", tie);
  docs.set("twill", cloth);
  const customization = describeFabric(cloth, tie);
  const selection = {
    name: "Tie",
    productId: "tie",
    quantity: 1,
    price: 9000,
    lineId: createCartLineId("tie", undefined, undefined, customization),
    customization,
  };
  fx.user = { ...user(email), id: "user_tie" };
  assert.equal((await pricedOptions(tie, [cloth]))[0].customPrice, 9000);
  assert.equal((await parcelForCart([selection]))[0].fulfilment, "ready");
  const sized = {
    ...selection,
    alphaSize: "L",
    lineId: createCartLineId("tie", undefined, "L", customization),
  };
  assert.equal(
    (await createCheckoutSession([sized], address, 2200)).success,
    false,
  );
  docs.set("tie", { ...tie, colourMode: "fixed" });
  assert.equal(
    (await createCheckoutSession([selection], address, 2200)).success,
    false,
  );
  docs.set("tie", tie);
  const checkout = await createCheckoutSession([selection], address, 2200);
  assert.ok(checkout.success, checkout.error);
  const body = JSON.stringify({
    event: "charge.success",
    data: { ...initialized, status: "success", customer: { email } },
  });
  const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(body)
    .digest("hex");
  for (const i of [1, 2]) {
    const res = await POST(
      new Request("https://store.example.com/webhook/paystack", {
        method: "POST",
        body,
        headers: { "x-paystack-signature": signature },
      }),
    );
    assert.equal(res.status, 200, "webhook " + i);
  }
  const order = [...docs.values()].find(
    (d) => d._type === "order" && d.clerkUserId === "user_tie",
  );
  assert.equal(order.tailoringStage, undefined);
  assert.equal(order.items[0].fulfilment, "ready");
  assert.equal(order.items[0].colour, "Blue");
  assert.equal(docs.get("tie").stock, 1);
  assert.equal(docs.get("twill").stockYards, 5.5);
});

test("admin creates a hidden photographed colour and the paid order only consumes its exact size", async () => {
  const { createShirtColour, saveProductFromForm } =
    await import("../sanity/lib/admin-actions.ts");
  const id = "shirt-source";
  const source = {
    _id: id,
    _type: "product",
    _rev: "v1",
    name: "Sunburst",
    slug: "sunburst",
    categoryId: "shirts",
    categorySlug: "shirts",
    color: "multicolour",
    price: 21000,
    photos: ["image-main"],
    stock: 3,
    sizeStock: { sizeL: 3 },
  };
  docs.set(id, source);
  const add = new FormData();
  for (const [key, value] of Object.entries({
    colour: "red",
    quantity: "1",
    size: "S",
    revision: "v1",
  }))
    add.set(key, value);
  fx.user = user(OWNER);
  await assert.rejects(() => createShirtColour(id, add), /photo/);
  add.set("image", new File(["invalid"], "red.jpg", { type: "image/jpeg" }));
  await assert.rejects(() => createShirtColour(id, add), /valid JPG/);
  add.set(
    "image",
    new File([new Uint8Array([255, 216, 255, 224]), "fixture"], "red.jpg", {
      type: "image/jpeg",
    }),
  );
  await createShirtColour(id, add);
  const child = [...docs.values()].find((p) => p.shirtOriginal?._ref === id);
  assert.equal(child.images[0].asset._ref, "image-red");
  assert.equal(child.catalogVisible, false);
  assert.equal(child.sizeStock.sizeS, 1);
  docs.set(child._id, { ...child, _rev: "rev1" });
  const edit = new FormData();
  for (const [key, value] of Object.entries({
    revision: "rev1",
    categoryId: "shirts",
    catalogVisible: "on",
    name: child.name,
    slug: child.slug.current,
    color: "red",
    sampleSize: "S",
    price: 21000,
    offerS: "on",
    sizeS: "1",
    customOnly: "on",
    customizationEnabled: "on",
  }))
    edit.set(key, value);
  edit.set("readyUnitCost", "12500");
  await saveProductFromForm(child._id, edit);
  assert.equal(docs.get(child._id).readyUnitCost, undefined);
  const published = docs.get(child._id);
  assert.equal(published.catalogVisible, true);
  assert.equal(published.originalMaterial, null);
  assert.equal(published.customizationEnabled, false);
  assert.equal(published.customOnly, false);
  const ready = {
    ...published,
    shirtOriginalId: id,
    category: { slug: "shirts" },
    hasPhoto: true,
  };
  docs.set(child._id, ready);
  fx.user = { ...user(email), id: "shirt_purchase" };
  const item = {
    productId: child._id,
    quantity: 1,
    price: 21000,
    name: child.name,
    alphaSize: "S",
    lineId: createCartLineId(child._id, undefined, "S"),
  };
  const wrong = {
    ...item,
    alphaSize: "L",
    lineId: createCartLineId(child._id, undefined, "L"),
  };
  assert.equal(
    (await createCheckoutSession([wrong], address, 2200)).success,
    false,
  );
  docs.set(child._id, { ...ready, hasPhoto: false });
  assert.equal(
    (await createCheckoutSession([item], address, 2200)).success,
    false,
  );
  docs.set(child._id, ready);
  const sale = await createCheckoutSession([item], address, 2200);
  assert.ok(sale.success, sale.error);
  const body = JSON.stringify({
    event: "charge.success",
    data: { ...initialized, status: "success", customer: { email } },
  });
  const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
    .update(body)
    .digest("hex");
  const response = await POST(
    new Request("https://store.example.com/webhook/paystack", {
      method: "POST",
      body,
      headers: { "x-paystack-signature": signature },
    }),
  );
  assert.equal(response.status, 200);
  const order = [...docs.values()].find(
    (d) => d._type === "order" && d.clerkUserId === "shirt_purchase",
  );
  assert.equal(order.items[0].colour, "Red");
  assert.equal(order.items[0].unitCostAtPurchase, 12500);
  assert.doesNotMatch(JSON.stringify(initialized.metadata), /12500|unitCost/);
  assert.equal(order.items[0].fulfilment, "ready");
  assert.equal(order.items[0].heightCm, undefined);
  assert.equal(order.tailoringStage, undefined);
  assert.equal(docs.get(child._id).sizeStock.sizeS, 0);
  assert.equal(docs.get(id).stock, 3);
});

test("dispatch checkout requires consent, separates two verified payments and preserves the made-to-order stock", async (t) => {
  const { manageDispatch, payDelivery } =
    await import("../lib/actions/dispatch-rates.ts");
  const { deliveryQuote } = await import("../lib/actions/delivery.ts");
  const { setTracking } = await import("../lib/actions/operations.ts");
  const { GET } = await import("../app/api/paystack/callback/route.ts");
  const { getPaystackOrderIdentity } =
    await import("../lib/payments/paystack-reference.ts");
  const oldFetch = globalThis.fetch;
  t.after(() => {
    process.env.DELIVERY_PROVIDER = "legacy";
    delete process.env.TERMINAL_MODE;
    globalThis.fetch = oldFetch;
  });
  process.env.DELIVERY_PROVIDER = "dispatch";
  process.env.TERMINAL_MODE = "sandbox";
  fx.user = { ...user(email), id: "customer_dispatch" };
  docs.set(product._id, { ...product, sizeStock: { sizeL: 2 } });
  const destination = { ...address, name: "Example Buyer", city: "Gbagada" };
  const { country, state, city, line1, postcode } = destination;
  const { quote } = await deliveryQuote(
    { country, state, city, line1, postcode },
    [line],
  );
  assert.equal(quote.atDispatch, true);
  assert.equal(quote.fee, 0);
  assert.ok(quote.estimate > 0);
  assert.equal(quote.tailored, true);
  assert.equal(
    (await createCheckoutSession([line], destination, 0, quote.service))
      .success,
    false,
  );
  assert.equal(
    (await createCheckoutSession([line], destination, 0, "fake", true)).success,
    false,
  );
  const checkout = await createCheckoutSession(
    [line],
    destination,
    0,
    quote.service,
    true,
  );
  assert.ok(checkout.success, checkout.error);
  assert.equal(initialized.amount, 6000000);
  const { orderId: id } = getPaystackOrderIdentity(initialized.reference);
  const deliver = async (data) => {
    const payload = JSON.stringify({ event: "charge.success", data });
    const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY)
      .update(payload)
      .digest("hex");
    return POST(
      new Request("https://store.example.com/webhook/paystack", {
        method: "POST",
        headers: { "x-paystack-signature": signature },
        body: payload,
      }),
    );
  };
  const receipt = () => ({
    ...initialized,
    status: "success",
    customer: { email },
  });
  const count = () =>
    [...docs.values()].filter((d) => d._type === "order").length;
  const before = count();
  assert.equal((await deliver(receipt())).status, 200);
  const order = () => docs.get(id);
  order()._rev = "fresh";
  assert.equal(order().total, 60000);
  assert.equal(order().deliveryAtDispatch, true);
  assert.equal(order().terminalService, undefined);
  const admin = (action, fields = {}) =>
    manageDispatch(id, order()._rev, { action, ...fields });
  const fare = { carrier: "Bolt Send", fee: 6400, eta: "Today" };
  await assert.rejects(() => admin("manual", fare));
  fx.user = user(OWNER);
  assert.equal((await admin("manual", fare)).ok, false);
  const form = new FormData();
  form.set("id", id);
  const stage = (next) => {
    form.set("stage", next);
    form.set("rev", order()._rev);
    return setTracking(form);
  };
  form.set("stage", "ready");
  form.set("rev", order()._rev);
  await tailoring(form);
  await stage("packed");
  await assert.rejects(() => stage("shipped"));
  assert.equal((await admin("manual", { ...fare, fee: 0 })).ok, false);
  const published = await admin("manual", fare);
  assert.ok(published.ok, published.message);
  const bill = () => order().deliveryBill;
  fx.user = { ...user(email), id: "another_user" };
  assert.ok((await payDelivery(id, bill().id)).error);
  fx.user = { ...user(email), id: "customer_dispatch" };
  assert.ok((await payDelivery(id, "stale")).error);
  const original = bill().expiresAt;
  bill().expiresAt = new Date(0).toISOString();
  assert.ok((await payDelivery(id, bill().id)).error);
  bill().expiresAt = original;
  const payment = await payDelivery(id, bill().id);
  assert.ok(payment.url, payment.error);
  const ref = initialized.reference;
  assert.equal(initialized.amount, 640000);
  assert.ok(ref.startsWith("DLV-"));
  assert.equal((await payDelivery(id, bill().id)).url, payment.url);
  assert.equal(initialized.reference, ref);
  fx.user = user(OWNER);
  assert.equal((await admin("withdraw")).ok, false);
  await assert.rejects(() => stage("shipped"));
  assert.equal((await deliver({ ...receipt(), amount: 100 })).status, 400);
  assert.equal(
    (await deliver({ ...receipt(), customer: { email: "other@example.com" } }))
      .status,
    500,
  );
  assert.equal(order().shippingFee, 0);
  const paymentReceipt = receipt();
  fx.user = { ...user(email), id: "customer_dispatch" };
  globalThis.fetch = async (url) => {
    assert.equal(url, "https://api.paystack.co/transaction/verify/" + ref);
    return Response.json({ status: true, data: paymentReceipt });
  };
  const redirect = await GET(
    new Request(
      "https://store.example.com/api/paystack/callback?reference=" + ref,
    ),
  );
  assert.equal(
    new URL(redirect.headers.get("Location")).pathname,
    "/shop/orders/" + id,
  );
  assert.equal((await deliver(paymentReceipt)).status, 200);
  assert.equal((await deliver(paymentReceipt)).status, 200);
  assert.equal(count(), before + 1);
  assert.equal(order().total, 66400);
  assert.equal(order().shippingFee, 6400);
  assert.ok(bill().paidAt);
  assert.ok((await payDelivery(id, bill().id)).error);
  assert.equal(docs.get(product._id).sizeStock.sizeL, 1);
  fx.user = user(OWNER);
  await stage("shipped");
  assert.equal(order().status, "shipped");
});

test("Shipbubble checks Lagos date, exact NGN pickup service and claims a booking only once, even after a timeout", async (t) => {
  const { pickupWindow, shipbubbleStatus } =
    await import("../lib/commerce/shipbubble.ts");
  const { manageDispatch } = await import("../lib/actions/dispatch-rates.ts");
  assert.deepEqual(pickupWindow(Date.parse("2027-01-01T17:00:00Z")), {
    min: "2027-01-02",
    max: "2027-01-08",
  });
  const save = globalThis.fetch;
  const keys = {
    SHIPBUBBLE_API_KEY: "sb_sandbox_fixture",
    SHIPBUBBLE_PICKUP_ADDRESS: "Test pickup, Ifako-Gbagada, Lagos, Nigeria",
    SHIPBUBBLE_PICKUP_NAME: "Test Shop",
    SHIPBUBBLE_PICKUP_EMAIL: "sender@example.com",
    SHIPBUBBLE_PICKUP_PHONE: "+2348000000000",
  };
  t.after(() => {
    globalThis.fetch = save;
    for (const key of Object.keys(keys)) delete process.env[key];
  });
  Object.assign(process.env, keys);
  process.env.SHIPBUBBLE_API_KEY = "sb_prod_fixture";
  assert.equal(shipbubbleStatus(), "mismatch");
  Object.assign(process.env, keys);
  fx.user = { ...user(OWNER), id: "dispatch_manager" };
  const id = "order.paystack." + "f".repeat(64);
  docs.set(id, {
    _id: id,
    _type: "order",
    _rev: "a",
    status: "paid",
    paymentProvider: "paystack",
    paymentId: "first",
    deliveryAtDispatch: true,
    deliveryEnvironment: "test",
    shippingFee: 0,
    packageStage: "packed",
    items: [{ productName: "Shirt", priceAtPurchase: 34000, quantity: 2 }],
    address: { ...address, name: "Test Buyer" },
  });
  const order = () => docs.get(id);
  const admin = (action, fields = {}) =>
    manageDispatch(id, order()._rev, { action, ...fields });
  const parcel = {
    kg: 1.5,
    length: 32,
    width: 23,
    height: 12,
    date: pickupWindow().min,
  };
  let debits = 0;
  const reply = (data) => Response.json({ status: "success", data });
  let timeout = false;
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    assert.equal(opts.headers.Authorization, "Bearer sb_sandbox_fixture");
    assert.ok(url.startsWith("https://api.shipbubble.com/v1/shipping/"));
    if (url.endsWith("/address/validate"))
      return reply({
        formatted_address: body.address,
        address_code: body.email === keys.SHIPBUBBLE_PICKUP_EMAIL ? 101 : 202,
        country_code: "NG",
        state_code: "LA",
      });
    if (url.endsWith("/fetch_rates")) {
      assert.equal(body.sender_address_code, 101);
      assert.equal(body.reciever_address_code, 202);
      assert.equal(body.category_id, 98246239);
      assert.equal(body.package_items[0].unit_weight, "0.75");
      assert.equal(body.package_items[0].unit_amount, "34000");
      assert.equal(body.package_dimension.length, 32);
      const r = {
        courier_id: 12,
        service_code: "verified",
        courier_name: "Rider",
        total: 6400.25,
        rate_card_amount: 6100,
        service_type: "pickup",
        currency: "NGN",
      };
      return reply({
        request_token: "private",
        couriers: [
          { ...r, service_type: "dropoff" },
          { ...r, currency: "USD" },
          { ...r, total: true },
          { ...r, total: "9500.00" },
          r,
        ],
      });
    }
    assert.ok(url.endsWith("/labels"));
    assert.deepEqual(body, {
      request_token: "private",
      courier_id: "12",
      service_code: "verified",
    });
    debits++;
    if (timeout) throw Error("Network timeout");
    return reply({
      order_id: "SB-124",
      payment: { currency: "NGN", shipping_fee: 6400.25, status: "completed" },
      tracking_url: "https://track.shipbubble.com/SB-124",
    });
  };
  assert.equal(
    (await admin("compare", { parcel: { ...parcel, date: "2020-01-01" } })).ok,
    false,
  );
  const rates = await admin("compare", { parcel });
  assert.ok(rates.ok, rates.message);
  assert.equal(order().courierBatch.offers.length, 2);
  assert.equal((await admin("offer", { index: 0, fee: 10 })).ok, true);
  assert.equal(order().deliveryBill.fee, 6401);
  const approve = () => admin("book", { approved: true, fee: 6401 });
  assert.equal((await approve()).ok, false);
  order().shippingFee = 6401;
  order().deliveryPaymentId = "delivery";
  order().deliveryBill.paidAt = new Date().toISOString();
  assert.equal((await admin("book", { approved: true, fee: 2000 })).ok, false);
  assert.equal(debits, 0);
  const packed = structuredClone(order());
  const booked = await approve();
  assert.ok(booked.ok, booked.message);
  assert.equal(order().trackingCode, "SB-124");
  assert.equal(order().courierBooking, "booked");
  assert.equal((await approve()).ok, false);
  assert.equal(debits, 1);
  timeout = true;
  docs.set(id, packed);
  assert.equal((await approve()).ok, false);
  assert.equal(order().courierBooking, "booking");
  assert.equal((await approve()).ok, false);
  assert.equal(debits, 2);
});

test("Packed orders allow customer-paid collection with a verified rider, zero delivery charge and no store booking", async (t) => {
  const { manageDispatch, chooseDelivery, payDelivery } =
    await import("../lib/actions/dispatch-rates.ts");
  const { setTracking } = await import("../lib/actions/operations.ts");
  const { GET } = await import("../app/api/delivery/notice/route.ts");
  const { atDispatch } = await import("../lib/commerce/delivery-mode.ts");
  const previous = process.env.DELIVERY_PROVIDER;
  delete process.env.DELIVERY_PROVIDER;
  const id = "order.paystack." + "a".repeat(64);
  const buyer = { ...user(email), id: "collection_buyer" };
  const manager = { ...user(OWNER), id: "collection_manager" };
  const old = fx.user;
  const prior = initialized;
  t.after(() => {
    docs.delete(id);
    fx.user = old;
    process.env.DELIVERY_PROVIDER = previous;
  });
  assert.equal(atDispatch(), true);
  docs.set(id, {
    _id: id,
    _type: "order",
    _rev: "pack",
    status: "paid",
    paymentProvider: "paystack",
    paymentId: "clothing",
    clerkUserId: buyer.id,
    deliveryAtDispatch: true,
    deliveryEnvironment: "test",
    shippingFee: 0,
    total: 60000,
    items: [{ fulfilment: "custom" }],
    tailoringStage: "sewing",
  });
  const current = () => docs.get(id);
  const choose = (action, extra = {}) =>
    chooseDelivery(id, current()._rev, { action, ...extra });
  const admin = (action, extra = {}) =>
    manageDispatch(id, current()._rev, { action, ...extra });
  const stage = (next, code = "") => {
    const f = new FormData();
    for (const [k, v] of Object.entries({
      id,
      rev: current()._rev,
      stage: next,
      pickupCode: code,
      confirmed: "on",
    }))
      f.set(k, v);
    return setTracking(f);
  };
  fx.user = null;
  assert.equal((await GET()).status, 401);
  fx.user = buyer;
  assert.equal((await choose("rider")).ok, false);
  assert.equal((await GET()).status, 204);
  current().tailoringStage = "ready";
  fx.user = manager;
  await stage("packed");
  assert.equal((await choose("rider")).ok, false);
  assert.equal((await GET()).status, 204);
  fx.user = buyer;
  const notice = await GET();
  assert.match(notice.headers.get("Cache-Control"), /private, no-store/);
  assert.equal((await notice.json()).href, "/shop/orders/" + id);
  assert.ok((await choose("store")).ok);
  assert.equal((await GET()).status, 204);
  const stale = current()._rev;
  fx.user = manager;
  const fare = { carrier: "GIG Logistics", fee: 7350, eta: "Tomorrow" };
  assert.ok((await admin("manual", fare)).ok);
  const original = current().deliveryBill.id;
  fx.user = buyer;
  assert.match((await (await GET()).json()).message, /quote is ready/);
  assert.equal(
    (await chooseDelivery(id, stale, { action: "rider" })).ok,
    false,
  );
  assert.ok((await choose("rider")).ok);
  assert.equal(current().deliveryBill, null);
  assert.ok((await payDelivery(id, original)).error);
  const details = {
    carrier: "inDrive",
    riderName: "Test Rider",
    reference: "REG-123",
  };
  assert.equal((await choose("assign", details)).ok, false);
  fx.user = manager;
  assert.equal((await admin("manual", fare)).ok, false);
  await assert.rejects(() => stage("shipped"));
  assert.ok(
    (await admin("pickup", { instructions: "Test collection point, 3 pm" })).ok,
  );
  fx.user = buyer;
  const info = await (await GET()).json();
  assert.match(info.message, /pickup instructions/);
  assert.doesNotMatch(JSON.stringify(info), /Test collection point/);
  assert.ok((await choose("assign", details)).ok);
  assert.match(current().pickupCode, /^[0-9]{6}$/);
  assert.equal((await GET()).status, 204);
  assert.equal((await choose("store")).ok, false);
  assert.equal((await choose("release")).ok, false);
  assert.equal((await choose("assign", details)).ok, false);
  assert.ok((await choose("release", { cancelled: true })).ok);
  assert.equal(current().pickupCode, null);
  assert.ok((await choose("assign", { ...details, carrier: "Speedaf" })).ok);
  const code = current().pickupCode;
  fx.user = manager;
  await assert.rejects(() => stage("shipped", "000000"), /code/);
  assert.equal(current().status, "paid");
  await stage("shipped", code);
  assert.equal(current().courierName, "Speedaf");
  assert.equal(current().status, "shipped");
  assert.equal(current().pickupCode, null);
  assert.equal(current().riderPickup, null);
  assert.equal(current().shippingFee, 0);
  assert.equal(current().total, 60000);
  assert.equal(initialized, prior);
  await stage("delivered");
  fx.user = buyer;
  assert.equal((await choose("store")).ok, false);
});

test("Delivery choices respect payment and booking locks, and allow an expired quote to be replaced", async (t) => {
  const { chooseDelivery } = await import("../lib/actions/dispatch-rates.ts");
  const prior = fx.user;
  const id = "order.paystack." + "b".repeat(64);
  const fresh = {
    _id: id,
    _type: "order",
    _rev: "1",
    deliveryEnvironment: "test",
    deliveryAtDispatch: true,
    clerkUserId: "buyer_locked",
    status: "paid",
    paymentId: "first",
    paymentProvider: "paystack",
    shippingFee: 0,
    packageStage: "packed",
    items: [{ fulfilment: "ready" }],
  };
  fx.user = { ...user(email), id: fresh.clerkUserId };
  t.after(() => {
    docs.delete(id);
    fx.user = prior;
  });
  for (const lock of [
    { deliveryPaymentId: "pending" },
    { deliveryBill: { paidAt: "paid" } },
    { courierBooking: "booking" },
    { courierBooking: "review" },
    { deliveryAtDispatch: false },
    { deliveryEnvironment: "live" },
    { status: "cancelled" },
    { status: "shipped" },
  ]) {
    docs.set(id, { ...fresh, ...lock });
    assert.equal(
      (await chooseDelivery(id, "1", { action: "rider" })).ok,
      false,
    );
  }
  docs.set(id, {
    ...fresh,
    deliveryChoice: "store",
    deliveryBill: { expiresAt: new Date(0).toISOString() },
  });
  assert.ok((await chooseDelivery(id, "1", { action: "store" })).ok);
  assert.equal(docs.get(id).deliveryBill, null);
  assert.equal(docs.get(id).deliveryChoice, "store");
});
