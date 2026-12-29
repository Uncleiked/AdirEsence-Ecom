import { getAdminAccess } from "@/sanity/lib/auth";
import { workbook, type Sheet } from "@/lib/commerce/workbook";
import { getAllProducts } from "@/sanity/lib/admin-queries";
import { yardsLeft } from "@/lib/commerce/yardage";
import { garmentPolicy, fulfilmentLabel } from "@/lib/commerce/garment-policy";
import {
  setupIssues,
  fabricInventory,
  selectProducts,
} from "@/lib/commerce/inventory";
import { lagosDay, windowDays } from "@/lib/commerce/insights";
import { storeReport } from "@/lib/commerce/report";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import { lowShirtSizes } from "@/lib/commerce/shirt-stock";
import { sizeKey } from "@/lib/commerce/stock";
import { takeRateLimit } from "@/lib/security/rate-limit";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const access = await getAdminAccess();
  if (!access.authorized)
    return new Response(null, {
      status: access.reason === "unauthenticated" ? 401 : 403,
    });
  if (
    !takeRateLimit({
      key: "export-" + access.userId,
      limit: 20,
      windowMs: 60000,
    }).allowed
  )
    return new Response(null, { status: 429 });
  const params = new URL(req.url).searchParams;
  const report = params.get("report");
  const sheets: Sheet[] = [];
  const days = windowDays(params.get("days"));
  if (report === "inventory") {
    const list = selectProducts(
      await getAllProducts(),
      params.get("q") || "",
      params.get("filter") || "",
    );
    sheets.push({
      name: "Inventory",
      rows: [
        [
          "Product",
          "Category",
          "Visibility",
          "Price (NGN)",
          "Sales mode",
          "Fabric",
          "Colour mode",
          "Colour",
          "Shirt sizes at two units or less",
          "Check setup",
          "Stock or slots",
          "Available sizes",
          ...ALPHA_SIZES,
          "Featured",
          "Slug",
        ],
        ...list.map((p) => [
          p.name,
          p.category,
          p.catalogVisible === false ? "Hidden" : "Visible",
          p.price || null,
          p.customOnly && !garmentPolicy({ slug: p.categorySlug }).readyOnly
            ? "Made to order"
            : fulfilmentLabel({ slug: p.categorySlug }),
          p.previewPatternName ?? null,
          p.colourMode ?? "Automatic",
          p.color ?? null,
          lowShirtSizes(p).join(", "),
          setupIssues(p).join(", "),
          p.stock,
          p.availableSizes?.join(", "),
          ...ALPHA_SIZES.map((s) => p.sizeStock?.[sizeKey(s)]),
          p.featured ? "Yes" : "No",
          p.slug,
        ]),
      ],
    });
  } else if (report === "fabrics") {
    const { patterns, materials } = await fabricInventory();
    sheets.push(
      {
        name: "Materials",
        rows: [
          ["Material", "Status", "Colours", "Total metres"],
          ...patterns.map((p) => {
            const list = materials.filter((m) => m.pattern?._id === p._id);
            return [
              p.name,
              p.enabled ? "Active" : "Removed",
              list.length,
              Number(
                list.reduce((n, m) => n + (m.stockMeters || 0), 0).toFixed(2),
              ),
            ];
          }),
        ],
      },
      {
        name: "Colours",
        rows: [
          [
            "Material",
            "Colour",
            "Hex",
            "Metres",
            "Yards left",
            "Bundle (yards)",
            "Cost (NGN)",
            "Status",
          ],
          ...materials.map((m) => [
            m.pattern?.name,
            m.colorName,
            m.colorHex,
            m.stockMeters,
            yardsLeft(m),
            m.bundleYards ?? null,
            m.bundlePrice ?? null,
            !m.pattern?.enabled
              ? "Material removed"
              : !m.enabled
                ? "Colour removed"
                : m.stockMeters
                  ? "In stock"
                  : "Out of stock",
          ]),
        ],
      },
    );
  } else if (report === "insights") {
    const { daily, pieces, totals, previous, stages, forecast } =
      await storeReport(days);
    sheets.push(
      {
        name: "Overview",
        rows: [
          [
            "Metric (NGN for money)",
            "Last " + days + " days",
            "Previous " + days + " days",
          ],
          ...(Object.keys(totals) as (keyof typeof totals)[]).map((k) => [
            k,
            totals[k],
            previous[k],
          ]),
          ...Object.entries(stages).map(([key, count]) => [key, count]),
          ["7-day order forecast", forecast?.orders ?? "Insufficient data"],
          ["7-day paid forecast", forecast?.paid ?? "Insufficient data"],
        ],
      },
      {
        name: "Daily",
        rows: [
          [
            "Lagos date",
            "Daily visitors",
            "Views",
            "Clicks",
            "Product views",
            "Product clicks",
            "Bag additions",
            "Orders",
            "Units",
            "Product sales (NGN)",
            "Paid (NGN)",
          ],
          ...daily.map((d) => [
            d.day,
            d.visitors,
            d.views,
            d.clicks,
            d.productViews,
            d.productClicks,
            d.adds,
            d.sales,
            d.units,
            d.gross,
            d.total,
          ]),
        ],
      },
      {
        name: "Pieces",
        rows: [
          [
            "Piece",
            "Clicks",
            "Previous clicks",
            "Page views",
            "Bag additions",
            "Buyers",
            "Units",
            "Previous units",
            "Sales (NGN)",
            "Mode",
            "Stock",
          ],
          ...pieces.map((p) => [
            p.name,
            p.clicks,
            p.priorClicks,
            p.views,
            p.adds,
            p.buyers,
            p.units,
            p.priorUnits,
            p.gross,
            p.availability,
            p.stock,
          ]),
        ],
      },
    );
  } else return new Response("Unknown report", { status: 400 });
  return new Response(new Uint8Array(workbook(sheets)), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="adire-' +
        report +
        (report === "insights" ? "-" + days + "d" : "") +
        "-" +
        lagosDay(Date.now()) +
        '.xlsx"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
