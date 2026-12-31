# Product photos, stock and pricing

Finished shirts use their own photographs and size counts. For styles made from cloth, each design uses one fabric pattern. A fabric inventory record represents one colour of that pattern. For a one-off mix, create a colour record dedicated to that mix. The record links the photo, stock and any fabric cost. Customers cannot switch to an unrelated pattern.

## Sell photographed shirts

Follow the [shirt setup steps](launch-checklist.md#publish-a-mixed-shirt-and-a-second-colour). Every additional colour is a separate finished product linked to the original. Use **Shirt colours** after saving the original. Give each colour a real garment photo, a retail price, its own sizes and quantities, shipping weight and a unique shop link. Each entry can have a different tie-dye pattern. Do not assign a roll or tag its photos with fabric stock.

For a Golden Dip that exists only in L, choose **Original · mixed colours**, tick L and enter the count. Another dye may exist only in S. Both can be saved separately to the wishlist and ordered together. The order records the selected colour and size. Update prices and photos on each listing separately. Unpublish each colour individually if retiring the entire shirt.

## Set up a style

For a corset, gown, jumpsuit, two-piece or other fabric design, use these steps.

1. Open **Admin → Fabric inventory** at `/admin/fabrics`. Add or reuse the pattern and technique, then add each real dye colour. For a mixed piece use a descriptive name such as “Violet sunset mix”. A swatch is an identifier. Photograph the cloth to show a complex mix accurately.
2. Enter the measured balance **remaining**, in yards or metres. Enter the price paid for a bundle and the bundle’s original length in yards separately. If you paid ₦24,000 for 6 yd and only 2 yd remain, enter 2 yd on hand and keep ₦24,000 per 6 yd. Use Admin to update costs. They stay outside the public product document.
3. Open **Admin → Inventory** at `/admin/inventory` and find the piece or create a hidden one. Choose its actual child category, then **Fabric and colour in the main photo**. The general fabric type such as cotton describes the fibre. The photo link selects the exact stock record. Treat a suggested name as a placeholder until you verify it.
4. Choose **Only this design** to hide all other colours or **Available colours of this fabric** for alternatives. Pick the cut and photographed size on sized pieces. Tag any other photos with their actual colour and size. The sample size describes the photo and never creates stock.
5. Set quantities or configure tailoring as described below. Add a weight in grams, review the preview and save. Verify a product page at phone width before making it visible. Use **Hidden** for unfinished work and **Needs setup** for visible records missing basic configuration.
6. Recount after offline sales. Removing a colour disables it for new fabric selections. Removing a whole pattern pauses its rolls. Restore the pattern before reactivating individual colours. This preserves balances and order history. Hide a finished product separately if it must stop selling too.

### Sanity Studio

In `/studio` open a product and select a category. For a shirt, use **Inventory → Original shirt** only on the extra colour. Reference the original product directly. Keep both in the same category. Enter a named colour and upload photos under Media. On a mixed original choose Multicolour. Leave rolls and tailoring off. Use Admin to keep the size counts and total together. Avoid publishing an old Studio draft on top of newer Admin changes.

For other pieces, in **Colour & Pattern**, set **Fabric and colour in the photograph**, **Colours for this design** and, for measured stock, **Use fabric inventory**. In **Size & Fit**, choose **Size chart cut**, the sample size and any fit notes. In **Media**, tag gallery images. In **Details**, link finished colourways. Enter the size breakdown and total together in Admin. Publish the document. Complete private costs, per-size cuts and the stock review in Admin. A Studio change to consumption in metres must agree with the base yardage in Admin. Save the costing again if they differ.

## Which choices customers see

| Style | Inventory and controls |
| --- | --- |
| Shirts, T-shirts and round necks | Finished stock per photographed colour. Only positive counts appear as selectable sizes. No tailoring or height. |
| Other ready tops | Only listed sizes appear. With tracking off the sizes share the finished total. Enter counts by size for separate balances. |
| Corsets | Tailoring only. Use actual measured cuts, a priced roll and the bust and waist chart. Height is required. |
| Ties and other accessories | One size, no height. Set retail price and finished quantity. To use material availability for other colours enable **Use fabric balances for available colours** and enter **Yards per accessory**. Finished units in the main colour sell first. Measured units consume that colour’s balance at the retail price and go to packing. |
| Trousers, gowns and dresses, jumpsuits, two-piece sets | Always made to order. Set the cost sheet and measured inventory. The original colour also requires enough fabric. The customer selects a size and enters height. A stale finished quantity, retail price or unlimited-order switch cannot open a sale. |
| Skirts, shorts and jorts | Ready sizes can sell from stock. Enable tailoring to offer missing sizes or available alternative dyes with a complete cut and price. Custom lines require height. |

For a **one-off shirt**, check that a second unit cannot be added once the first is in the bag. An old total with multiple sizes requires a physical size breakdown. The **Shirt sizes ≤ 2** report flags listed sizes with 0, 1 or 2 units.

**Variable dye.** Link the Starfall kaftan to its red roll. Offer other colours of that same pattern. Give each its own stock and cost. A colour with no saleable cut stays unavailable. Tag the blue photo if you have one. Otherwise the shop retains the reference image and warns about the difference. Dye placement can vary even in the selected colour.

**Fixed mixed design.** Give Violet Sunset Maxi, Palm Indigo Flare Dress and Orchid Bow Dress separate records for their unique cloth. Select **Only this design**. Sizes and height still work. When the mode is unset, a legacy multicolour label defaults to this behaviour. A deliberately chosen mode overrides that default. Publish a substantially different design separately.

## Prices and stock

For custom pieces enable **Offer tailoring from fabric inventory**. Enter your base cut including waste, sewing cost, packaging cost and **Target gross margin (%)**. An explicit 0 waives a cost or selects break-even. Blank size overrides use the suggested yards. A zero cut disables that size. Old fixed profits stay in effect until you enter a percentage and save. Check the preview for every roll before switching. An old fixed profit can represent several different margins across sizes.

The fabric cost is the bundle price multiplied by the cut length and divided by the original bundle length. Round to whole naira. Add sewing and packaging to get the cost of a piece. With a 20% margin and ₦36,000 in combined sewing and packaging, the example works out as follows.

| Sizes | Yards | Fabric at ₦24,000 per 6 yd | Total cost | Selling price | Gross profit |
| --- | ---: | ---: | ---: | ---: | ---: |
| S, M, L, XL | 3 | ₦12,000 | ₦48,000 | ₦60,000 | ₦12,000 |
| 2XL, 3XL | 4 | ₦16,000 | ₦52,000 | ₦65,000 | ₦13,000 |
| 4XL, 5XL | 5 | ₦20,000 | ₦56,000 | ₦70,000 | ₦14,000 |

These figures are illustrative. A base other than 3 yd applies to every size until overridden. Measure both parts of a set together. The shop divides cost by (1 − margin ÷ 100) and rounds to the nearest naira. The resulting gross margin can differ slightly from the target. A cut with a price above ₦100 million is unavailable.

Gross margin is profit ÷ selling price × 100. Markup is profit ÷ cost × 100. For example, ₦10,000 ÷ 0.80 = ₦12,500. The ₦2,500 difference is 20% of the price and 25% of the cost. A 20% markup on the same cost would give a price of ₦12,000 and a 16.67% margin.

Enter **Ready stock cost per piece** for finished pieces and accessories, including purchase and packing. Leave it empty when unknown. An explicit 0 means the item cost nothing. The ready cost is used for reporting and does not set the retail price.

**Check capacity with the roll preview.** A 6 yd green roll can supply two L pieces, one 2XL or one 5XL. Those are alternative uses of the same cloth. Buying one 2XL leaves 2 yd, too little for another standard cut. Other styles using that roll share the balance. An order in blue leaves green untouched. Costs can change with colour.

Adding to a bag checks combined demand without reserving stock. The server checks prices and stock again at payment. Verified payment consumes finished units or the selected roll once. If simultaneous orders cause a shortage, review the flagged order before promising a dispatch date. A finished item already includes its cloth and does not consume uncut stock a second time. On a costed ready-and-tailored style, a larger ready size can add the positive difference between the size and base tailored prices to its base retail price.

See the [measurement guide](garment-sizing-architecture.md), [store handbook](store-handbook.md) and [delivery setup](terminal-africa-setup.md).

## Images and consistent framing

The five supplied gown originals are untouched. Their generated cutouts and the two generated corsets have transparent PNG backgrounds. Existing clothing was already transparent. Alpha bounds were measured and saved as non-destructive Sanity image crops. The storefront uses equal square product-card frames and `object-fit: contain`, so shirts use the available image space consistently with other garments. No garment is stretched or cut off to fill a card.


Image locations, generation mode and prompt templates are recorded in [catalogue image prompts](catalogue-image-prompts.md).

## Maintenance and validation

`scripts/prepare-clothing-catalog.cjs` is dry-run by default. Its `--apply` mode uploads missing assets and creates missing records. Migrated products and existing fabric records are left alone, preserving later stock and price edits. It creates a backup in ignored `output/catalog/` before writing. Fabric IDs use public hyphenated IDs. Do not use the import script as a stock reset.

`node scripts/verify-clothing-catalog.cjs` checks the live published catalogue without changing data and saves `output/catalog/after.json`. `node scripts/catalog-audit.cjs` writes a fresh read-only audit and preserves the original baseline.

Run these checks locally.

```powershell
npm.cmd run test:fabrics
npm.cmd run test:ai
npm.cmd run test:security
npm.cmd run test:storefront
npm.cmd run typecheck
npm.cmd run build
```

For a browser check, open the local shop with Playwright CLI in a fresh session, then run `run-code --filename=tests/browser/size-pricing.js`. It replaces only the browser’s fabric response and checks both phone and desktop widths. No payment or live stock update is made.
