# Fabric choices, cuts and prices

## Set up a style

1. Open `/admin/fabrics` and add or restore the material and its available colours. For each colour, enter the usable stock in metres, the full bundle length in yards and the total bundle price in naira. A full 6-yard roll is approximately 5.49 metres. Use the remaining stock if some has been cut.
2. Open the product in `/admin/inventory`. Under **Options**, choose the category. In **Fabric and colour in the main photo**, select the exact match. For example, Forest Adire Cargo Trousers uses Stone resist in Green. Existing pattern links can match a dye by hex, or by colour name if no hex was recorded. Keep new products hidden until the category and exact fabric are known. A ready piece on an older listing can sell from finished stock even if its original fabric has never been linked.
3. Enter the original selling price and stock for finished pieces. Tick the sizes stocked and enable **Track quantities by size** to distinguish sold-out sizes from available ones. The sum of the size quantities replaces pooled stock. Keep per-size tracking off for one-size accessories.
4. Enable **Offer tailoring from fabric inventory**. Add the base yards including allowance and the sewing, packaging and profit for one piece. Enter zero for a waived cost. Choose a fabric from **Preview selling prices** to check the calculations. This selector only previews prices. It does not change the photo link.
5. Check **Cuts by size** before saving. A 3-yard style starts at 3 yards for S through XL, 4 yards for 2XL and 3XL and 5 yards for 4XL. Other base cuts apply to every size. Blank overrides use the suggested values. A positive override sets a different cut and zero disables tailoring that size. A one-size garment always uses the base cut.
6. Set **Size in the main photo** before publishing a new top, corset or dress. This size describes the sample. Customers still choose their own size. Use **Size unknown** on an existing listing when you cannot verify it.
7. Upload the main photograph first. Upload other photos under **Product Images**, then set their colour and size under **Photo colours and sizes**. Leave the defaults for more views of the same sample. For example, if the main shirt is green in L and you have a photo of blue in M, tag the second photo Blue and M. Save the product. Check it by choosing Blue and 2XL in the shop.
8. The shop uses the tagged photos or a matching photo from a linked colourway of the same garment. When no colour photo exists, the original stays visible with a note explaining which colour is shown. The order uses the selected colour. Adding photos does not add finished stock.

## Which choices customers see

- Shirts, T-shirts, corsets, other tops, dresses and gowns have one fabric. The shop offers colours of that fabric and sizes S through 4XL. For a cotton T-shirt choose Cotton under **Fabric type** and link the exact design and colour under **Options**. The shopper sees the difference between the photographed sample and the chosen size or colour. Each hand-dyed pattern can vary.
- Tops including corsets never need a height, even on a custom order. Dresses and gowns take optional height for ready sizes and require it for tailoring. Changing the height rule does not change the tailor queue or the time allowed for custom sewing.
- Bottoms keep their fabric choices. A different colour or fabric is made to order. Unavailable options are labelled **Not available**.

## How the shop decides what to offer

- A priced finished item in the selected original colour and size comes from ready stock. Its original price covers the base cut. On a linked, costed style a size using more fabric adds just the extra fabric cost to the original price. At ₦4,000 per yard, a ₦60,000 three-yard piece costs ₦64,000 for four yards and ₦68,000 for five yards. Ready sales consume no raw fabric.
- If that ready size sells out, the same fabric and colour can be tailored when a valid cut, cost and enough stock exist. Other colours and fabrics also require a priced cut and sufficient stock. Tailoring adds the preparation time shown on the page.
- A made-to-order style linked to a roll always uses fabric stock. Unlinked legacy made-to-order pieces keep their existing fixed prices and production slots. Link these styles to enable yardage-based pricing.
- Missing costs, disabled sizes or insufficient cloth block the custom choice. The shopper can try another size, colour or fabric. Retiring the old availability form does not delete historical records.

## Prices and stock

Fabric cost = full bundle price × selected yards ÷ bundle yards, rounded to the nearest naira. Sewing, packaging and profit are added once per piece. See the [worked example](terminal-africa-setup.md#custom-pricing). Private cost inputs stay on the server. The storefront receives the final selling prices and cut lengths.

The shop refreshes availability on focus and every 20 seconds. Bag lines distinguish size, height and fabric. A roll is shared across products and sizes. The server rechecks the cut, price and combined demand before payment. Changed or unavailable selections must be reviewed.

After verified Paystack payment, order creation and stock updates share one revision-guarded transaction. Each tailored piece uses its saved cut, rounded to the nearest centimetre. A repeated webhook cannot deduct it twice. Payment initiation does not reserve stock. If another sale consumes the material first, the existing paid-order stock issue workflow flags the shortage without partially deducting stock.

## Images and consistent framing

The five supplied gown originals are untouched. Their generated cutouts and the two generated corsets have transparent PNG backgrounds. Existing clothing was already transparent; alpha bounds were measured and saved as non-destructive Sanity image crops. The storefront uses equal square product-card frames and `object-fit: contain`, so shirts use the available image space consistently with other garments. No garment is stretched or cut off to fill a card.


Image locations, generation mode and prompt templates are recorded in [catalogue image prompts](catalogue-image-prompts.md).

## Maintenance and validation

`scripts/prepare-clothing-catalog.cjs` is dry-run by default. Its `--apply` mode uploads missing assets and creates missing records; migrated products and existing fabric records are left alone, preserving later stock and price edits. It creates a backup in ignored `output/catalog/` before writing. Fabric IDs use public hyphenated IDs rather than Sanity's private dotted namespace. Do not use the import script as a stock reset.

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
