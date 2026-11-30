# Colour and pattern customization

The product page currently offers dye colours on the garment's original pattern. Pattern selection is temporarily paused by `PATTERN_SELECTION_ENABLED = false` in `lib/customization/features.ts`; its controls and Sanity inventory are preserved for re-enabling later. Colours always use the original garment pattern, including when updating a preview left open before the pause.

Recolouring works from the photograph in linear light with per-image dye/exposure calibration. It preserves folds, fabric grain, white resist marks, neutral stitching/trims and transparency. Choosing the photographed dye displays the untouched original image in the gallery, zoom, mobile preview, bag and checkout, including when finished stock is zero. An optional `originalColorHex` snapshot is rebuilt from Sanity at checkout and retained in order metadata; existing saved selections remain compatible. Preview shades can differ from a finished hand-dyed garment.

## Current catalogue

There are 14 visible garments: seven existing pieces, five new gowns and two new corsets. The new pieces are Sunrise Adire Pocket Gown, Starfall Adire Kaftan Gown, Dara Adire Pocket Gown, Festival Adire Pocket Gown, Crosscurrent Adire Gown, Contour Adire Corset and Lattice Lace-Up Adire Corset.

Eight shared patterns remain configured in Sanity for future pattern selection: Stone resist, Sunburst lines, Star lattice, Fine trellis, Festival ripple, Chevron weave, Split sunburst and Golden cloud. Each has Black, Blue, Brown, Green, Orange, Purple, Red and Yellow material records, for 64 combinations. The current colour picker stays on each garment's original pattern.

As requested, every new material starts at **zero metres**, every new garment starts with **zero finished stock**, and new garment prices are **unset**. Consumption per garment is also unset until measured. Previews remain usable, and checkout blocks these unavailable combinations. Existing clothing prices and finished stock were preserved.

Sixteen furniture sample documents have `catalogVisible: false`; storefront searches, recommendations, category lists and direct product pages exclude them. Documents and assets remain in Sanity for existing order references. Existing garment descriptions and names have been updated to clothing. IDs and existing product URLs remain stable.

## Enable a real fabric in Studio

1. Open `/studio` → **Shared Fabric Patterns**. A pattern needs its name, slug, enabled state and an opaque, flat fabric texture. Its white areas represent undyed cloth. Existing shared patterns are already configured.
2. Open **Fabric Stock · Colours & Metres**, select the exact pattern/colour, enter measured **Available Fabric (Metres)**, and enable **Available for Custom Orders**. Publish the document. Stock is shared across all products using that material, rather than copied into every product.
3. Open **Products & Sizing**. Enter a real positive **Price** in Naira and publish. Empty prices display “Price on request”; the website never treats an unset price as free.
4. In the product's **Colour & Pattern** group, enable customization, select **Pattern in Original Photograph**, and enter **Measured Fabric Required per Garment (Metres)**, including cutting allowance. Use up to two decimal places. Enter **Original Single Dye Colour** only for single-dye photographs; leave it blank for multicolour garments.
5. Configure the product category and size options. Gowns, corsets and tops use letter sizes; bottoms retain the appropriate measurement form. Fill product facts, care and policies with verified business information.
6. Publish, then reopen the product page and choose the stocked combination. A custom purchase requires a valid preview, available fabric, measured consumption, an enabled pattern/material and a positive product price.

**Ready-made stock** means finished garments already available in the photographed design. It is independent of raw fabric. “Reset photograph” restores that purchase path. If the photographed single-colour garment has finished stock, choosing its matching pattern and dye returns to the original piece. If it has no finished stock, choosing that colour can use available custom fabric instead.

For example, with 6 m of a fabric and measured consumption of 1.5 m per garment, four custom pieces can be ordered. Two jorts and two skirts using the same fabric share those 6 m. Confirm consumption for each style before publishing; the implementation does not invent cutting measurements. This version uses one allocation and one price per product across its sizes and patterns. Set the allocation to cover the sizes and fabric widths you sell.

## Inventory and orders

`/api/fabrics` loads fresh published availability when the product opens, then every 20 seconds and on focus. If availability cannot be confirmed, custom purchasing is blocked and a retry is offered. Zero-stock options remain previewable and clearly marked unavailable. Pattern, dye, size and measurement controls wait for browser hydration before accepting input, so early choices cannot be reset while the event handlers load.

The bag identity includes product, size/measurements and material ID, so different custom colours or patterns remain separate lines. Bag stock checks and checkout fetch current product and fabric records and pool fabric demand across all lines. Client-supplied names, usage and stock are never used as the source of truth for checkout.

After verified Paystack payment, fulfillment creates the order and adjusts the relevant finished-product/fabric documents in one revision-guarded Sanity transaction. Material arithmetic uses integer centimetres to avoid rounding errors. Duplicate payment callbacks do not deduct stock twice. If any required stock is missing, no partial inventory deductions occur; the existing paid-order stock issue workflow records the shortage, with metres for fabric. Payment initiation does not reserve stock, so concurrent purchases can still enter that workflow.

An order keeps the chosen material reference plus a selection snapshot containing pattern, dye name/hex, texture source and confirmed consumption. Customer and admin order details display it. Shared textures should be versioned as new assets when changing a design, to preserve existing order previews.

## Images and consistent framing

The five supplied gown originals are untouched. Their generated cutouts and the two generated corsets have transparent PNG backgrounds. Existing clothing was already transparent; alpha bounds were measured and saved as non-destructive Sanity image crops. The storefront uses equal square product-card frames and `object-fit: contain`, so shirts use the available image space consistently with other garments. No garment is stretched or cut off to fill a card.

The product gallery stays visible beside customization on tablets/desktops with sufficient height. Phones use a compact preview while scrolling the options. Preview rendering uses Canvas 2D rather than requiring WebGL, including on Safari and devices without Three.js support. GSAP transitions follow the site's motion preference.

Image locations, generation mode and prompt templates are recorded in [catalogue image prompts](catalogue-image-prompts.md).

## Maintenance and validation

`scripts/prepare-clothing-catalog.cjs` is dry-run by default. Its `--apply` mode uploads missing assets and creates missing records; migrated products and existing fabric records are left alone, preserving later stock and price edits. It creates a backup in ignored `output/catalog/` before writing. Fabric IDs use public hyphenated IDs rather than Sanity's private dotted namespace. Do not use the import script as a stock reset.

`node scripts/verify-clothing-catalog.cjs` checks the live published catalogue without changing data and saves `output/catalog/after.json`. `node scripts/catalog-audit.cjs` writes a fresh read-only audit and preserves the original baseline.

Run:

```powershell
npm.cmd run test:fabrics
npm.cmd run test:ai
npm.cmd run test:security
npm.cmd run test:storefront
npm.cmd run typecheck
npm.cmd run build
```

`tests/browser/fabric-customizer.js` is a Playwright CLI `run-code --filename` function. Open the production preview in a browser session first; its current origin is used. It exercises 320–1440 px phone, iPad and desktop layouts, portrait/landscape, all patterns, dye changes, white/alpha preservation, keyboard controls, unavailable stock and separate bag lines. The stocked UI branch uses intercepted browser responses only; the real server is checked to reject that simulated stock, and no live inventory or payments are modified. Related carousel, chat and touch-shopping regressions live in the same directory. Browser reports and screenshots are under ignored `output/playwright/`.

`tests/browser/purchase-hydration.js` inspects a server-rendered page with JavaScript disabled to check that fit, measurement and letter-size controls cannot accept input before their handlers exist. A normal browser context then verifies those controls become usable and the chosen values reach the bag. The pre-fix build failed the initial-input check. Add `?qaProfile=phone,ipad-pro` to the control tab URL to select those profiles in the customizer check.

### Earlier full-store validation — 30 November 2026

- Production build and TypeScript passed, together with focused ESLint checks on the new customization code and purchase controls.
- All 46 unit checks passed: 13 fabric/preview/inventory, 20 payment/sizing, 8 AI request/provider and 5 texture/origin checks.
- Chrome and WebKit verified colour/pattern previews at seven viewport sizes from 320 to 1440 px, including phone/iPad portrait and landscape, unavailable fabric, uniform frames, white/alpha preservation and bag selections. Phone and iPad Pro flows were checked again after the early-input fix, using the actual category and product links.
- Both engines passed the server-rendered/input-readiness regression for jorts measurements and shirt letter sizes, plus phone/iPad shopping flows, product panels, seven information pages and the wishlist.
- Both engines passed ten hero/motion layouts, including parallax and appropriate desktop pinning. Carousel autoplay, rotation, pause/resume and the chat composer passed on phone/iPad in both engines; Chrome also exercised native touch drags. Dark-mode customizer checks passed on phone and iPad.
- Live read-only checks confirmed 14 visible clothing products, 16 hidden samples, 8 patterns, 64 zero-stock materials, transparent/cropped garment images, unchanged original garment prices/stock, rejection of invalid/hidden product IDs, and no free offer in unpriced gown structured data.

These checks used desktop browser engines with device emulation and checkout fixtures. They did not charge a real payment or use physical iPhone/iPad hardware. Initial WebKit runs encountered intermittent downloads of an external Clerk development script and slow navigation; affected flows passed on recheck. The final checks wait for usable UI state rather than relying on background network idleness or a fixed animation completion delay. Reports and screenshots are in `output/playwright/catalog-*`, `fabric-*` and `purchase-hydration-before.txt`.

### Colour-only update

The production build, regenerated Sanity types and focused ESLint checks passed. All 50 unit checks passed, including four added regressions for zero-stock original photos, trusted original-dye metadata, preservation of fold contrast/neutral trims, and black/white dye grain.

Before/after comparisons cover both mustard gowns, jorts, a multicolour gown, a shirt and a black/white tie. The new filter retains the photographed white pixels and alpha mask while preserving the tonal range of the dyed fabric. Comparison screenshots are `output/playwright/colour-proof-sunrise.png`, `colour-proof-dara.png`, `colour-proof-jorts.png` and the other `colour-proof-*` files. These are verification artifacts; the catalogue's original images remain unchanged.

`tests/browser/colour-preview.js` checks phone, iPad and desktop layouts in Chrome and WebKit: no pattern selector, several dye colours, white/transparency preservation, original-image URL restoration, zoom, unavailable prices, and original-colour bag thumbnails. Its stocked-material branch intercepts browser responses only; the real server still refuses the zero-stock material. The photograph check allows one 8-bit step for browser canvas transfer rounding while requiring the original photo URL to match exactly. Use `?qaCase=phone`, `ipad`, `desktop` or `jorts` on the control tab URL to select a case, or comma-separate cases.

Initial Chrome runs reported an intermittent recoverable React hydration warning; isolated production and development rechecks passed. Browser errors remain part of the check. Current reports are `output/playwright/colour-only-*.txt` and `colour-unit-*.txt`.
