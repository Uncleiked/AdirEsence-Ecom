# AdirEssence store handbook

Start with the [launch checklist](launch-checklist.md). Use this handbook to list a design, fulfil the sale, dispatch it and review demand. The paths below start at your own store domain.

| I want to… | Open | Detailed instructions |
| --- | --- | --- |
| Publish a one-off top, tie or custom garment | `/admin/inventory` | [Product setup and pricing examples](colour-and-pattern-customization.md) |
| Record a roll or correct its balance | `/admin/fabrics` | [How to measure and cost a roll](colour-and-pattern-customization.md#set-up-a-style) |
| Confirm fit and length | `/size-guide` | [Body ranges and size rules](garment-sizing-architecture.md) |
| Test payment safely | `/shop/checkout` | [Paystack setup](paystack-sanity.md) and [test checklist](commerce-operations.md#before-opening-checkout) |
| Dispatch without a rider on staff | `/admin/delivery` | [Shipbubble and manual couriers](dispatch-delivery.md) or [legacy delivery](delivery-playbook.md) |
| Supervise a paid order | `/admin/orders` | [Tracking and rider workflow](commerce-operations.md#tracking-and-rider-updates) |
| Give a tailor access | `/admin/team` | [Workshop instructions](#tailor-access-and-workshop) |
| Understand demand | `/insights` | [Metrics and decisions](#insights-and-exports) |

## First launch checklist

1. Sign in as the verified store owner. Open **Listings to check** on `/admin`. Export the current inventory and fabric workbooks for reconciliation. Keep a separate protected Sanity backup before bulk changes.
2. Count finished pieces by exact design, colour and size. Measure each remaining roll. Keep finished stock and uncut fabric separate. A photograph shows a design. It cannot establish a count, composition, cost or size.
3. Verify the fabric suggestions for existing pieces. Link fabric pieces to the correct roll. For ready shirts, check the actual photos and size counts of each colour. Create a separate record for a one-off mix. Check each piece’s category, colour mode and sample size. Confirm chart ranges and actual cuts with the tailor, including 5XL.
4. Confirm ready prices and per-size counts. For custom pieces enter actual bundle cost, length, remaining cloth, sewing, packaging, target gross margin and cuts. Compare each sale price with your intended price. Test small and large sizes and a colour you know has run out.
5. Review weights, packing, advertised delivery times, routes, payment keys, webhooks, customer policies, permissions and [older order privacy](commerce-operations.md#protecting-older-data). Keep keys in the appropriate server environment.
6. Rehearse a ready, a custom and a mixed purchase in a separate test environment. Test on a phone and a computer. Compare the bag, signed-in confirmation, stock movement, tailor queue, tracking and Insights. Only enable live payments and pickups after checking real provider accounts.

## Shopping and customer accounts

| Area | What the shopper can do |
| --- | --- |
| Home `/` | Browse featured products and category links, use the interactive hero and read the brand story. The hero supports touch, keyboard controls and reduced motion. |
| Collection `/shop` | All pieces shows one example per populated category. Select the category link for all its pieces or View every piece for the full grid. Search names and descriptions, browse categories, filter colour, fabric type and price, select ready-made pieces only, sort or clear filters. A price range matches a purchasable option. The starting price can change with the selected size or colour. |
| Product `/shop/products/<slug>` | Inspect and zoom photos, save or share the piece, read fabric and fit details, compare sizes and view related products. Select an offered colour when applicable. Check the price and availability before adding. |
| Wishlist `/wishlist` | Revisit favourites saved in the current browser. Clearing local storage can remove saved pieces. |
| Bag | Check quantity, size, colour, height, price and availability. Remove and reselect a piece to change a fit. The same design can appear on separate lines with different selections. Adding to the bag does not reserve fabric. |
| Help | Use `/size-guide`, `/faq`, `/shipping-returns`, `/privacy`, `/terms`, `/about` and `/contact`. The shopping assistant can look for real products and, when signed in, check the shopper’s own orders. Verify final selections on the product page. |
| Checkout `/shop/checkout` | Sign in, review the order and enter contact and delivery details. With delivery after packing, agree to pay for the pieces now and delivery later. In legacy mode, review the combined quote. |
| Orders `/shop/orders` | Open an order to review items, totals, progress, delivery estimate, tracking link and public notes. Use the same account used at checkout. |

### How the picker behaves

- **Shirts, T-shirts and round necks** are ready to wear. A mixed shirt appears as **Original**. Select a colour photo to open its garment page, then choose from its counted sizes. A sold colour is disabled. You can switch back to an available Original. A final unit shows a size-specific message. No height or tailoring applies.
- **Corsets** stay in the Tops category. Each is made to order. Compare bust and waist, select a cut, enter height and confirm the dye and price. The paid piece goes to the workshop.
- **Accessories** use one size automatically. Ties can have several available dyes of the same pattern. Their orders go to packing even when inventory is measured in yards.
- **Trousers, gowns, dresses, jumpsuits and sets** use the same ordering steps. Choose an available cut from S to 5XL, compare body measurements in cm or inches and enter barefoot height in cm. The two-piece chart shows upper and lower measurements for one size. All these styles go to tailoring.
- **Other bottoms** such as skirts, shorts and jorts can combine ready stock with costed tailoring. Height is optional on ready bottoms and required for tailored ones.
- **Fixed designs** hide the colour control for fabric pieces. Finished shirts use their own photographed colours. They keep the category’s size rules. For a variable dye, an unavailable colour or undersized roll cannot be ordered. A tagged photo takes precedence. When the reference colour, pattern placement or sample size may differ, check the notice near the selection.

### Checkout and payment

Enter an accurate street, city, state or region, country and phone with country code. Supply a postcode where required. The store accepts supported African shipping destinations and displays naira prices. In [dispatch mode](dispatch-delivery.md), customers pay for clothes first. When the parcel is packed, a website notice directs them to My orders to pay a store quote through Paystack or arrange and pay their own courier. Staff verify a collection code for buyer-arranged riders. Legacy checkout collects both amounts together. The store covers processing fees. Available channels depend on Paystack and the merchant account.

A changed price, insufficient balance or invalid selection must be corrected before payment. After redirect, wait for verification. If a charge went through but confirmation is missing, check **My orders** and ask the store to reconcile the payment reference before paying again. A cancelled or failed payment does not constitute a paid order.

## Admin dashboard and inventory

Clerk provides sign-in. The verified owner and verified users with eligible Sanity project roles can access `/admin` and `/insights`. The eligible roles in the app are administrator, editor and developer. Keep those permissions limited. Tailors have a separate allowlist. Studio has its own Sanity sign-in.

- **Saving changes** shows progress, then a confirmation or a message explaining what to check. If the browser cannot confirm a save, copy your inputs and reload to verify the latest record before retrying. A revision conflict means that another update reached the store first.
- **Dashboard** shows product and order counts, recent order stages and low ready-stock items. Use its shortcuts to reach inventory, incomplete listings, fabric, delivery, tailor access, tailoring and insights.
- **Inventory** supports name, slug, colour and category search. **All** shows visible pieces. **Hidden** contains drafts or paused listings. **Low stock** focuses on finished quantities of five or fewer. **Custom** finds made-to-order styles. **No base price** checks retail price fields. A fully costed custom piece can legitimately have no ready price.
- **Shirt sizes running low** opens **Shirt sizes ≤ 2**. A shirt with 30 total units may still have just one S. Open it to see the count, replenish the correct colour, or untick a discontinued size. The filtered Excel report includes colour and the low sizes.
- **Needs setup** identifies missing category, photo or roll link, shirt counts, retail price or basic cut configuration as applicable. It is a first check. Verify counted quantities, prices, enabled rolls, photos, fit, weights and shipping separately.
- **Saving changes** shows a pending message and then confirmation or a correction. Correct an invalid field and retry. If another person changed the record, copy your edits, reload and reconcile the current quantities. After a connection failure, reload to check whether the save completed before retrying.
- **Product editor** creates new pieces hidden. Edit name, slug, description, main category, fabric, colour behaviour, stock, cost inputs, photographed size, gallery tags, fit notes, shipping weight, customs code, feature and visibility. Upload and review photos. Keep slugs stable once shared. Prefer hiding a design to deleting it when you may need its history.
- **Fabric inventory** supports adding and renaming patterns, adding and editing colour records, balances, bundle costs and disabling or restoring sales. Other products sharing a roll draw from the same stock. The cost preview shows the price and number of pieces each size could yield independently. Review the actual roll again after each offline sale.
- **Admin requests** redirects to Inventory. An unavailable choice cannot create a purchase request. Use the contact page for customer enquiries.

### Set up a new design

Use [the product examples](colour-and-pattern-customization.md) for a one-off Golden Dip shirt, a made-to-order corset, a variable Starfall gown or fixed Violet Sunset dress. For **Forest Adire Cargo Trousers**, select Trousers, verify the photographed green fabric, allow alternative dyes only if appropriate, choose the cut and enter costs. A 3-yard base uses 3 yd through XL, 4 yd for 2XL and 3XL, and 5 yd for 4XL and 5XL. Confirm that all offered sizes are physically possible for each colour. Use zero to disable a cut. Do not publish a guessed balance.

## Orders, tracking and exceptions

1. Search `/admin/orders` by number or email and filter by status. Open the order. Check payment, size, height, selected dye, quantities and delivery details. Keep customer data inside authorised tools.
2. **Stock check** means a paid order needs attention. Compare the payment reference and physical stock. Resolve the discrepancy and agree any change with the buyer before releasing it. Avoid a second deduction. For a changed address, recheck price and courier eligibility. Editing a store record cannot redirect an already booked shipment by itself.
3. **Payment received** leads to **Being packed** for ready orders. Custom work passes through the workshop first. Mixed bags wait for all custom lines. Once packed, move to **Awaiting pickup**.
4. Follow the [dispatch checklist](dispatch-delivery.md) or [legacy checklist](delivery-playbook.md#for-every-paid-order). Save the carrier, tracking code and HTTPS link where applicable. Use public notes for safe updates. Check holidays and closures manually.
5. Review **With carrier**, **Rider nearby** when reported and **Delivered**. Detail pages refresh about every 12 seconds while visible. Lists and the workshop refresh roughly every 25 seconds. For a delayed update use the carrier’s tracking record and shipment sync. Document any cancellation, return or refund. Reconcile refunds, restocking and courier fees separately.

The optional `/rider` link is private and specific to one delivery. At the carrier stage, share it only with the assigned rider. The rider can send a manual ETA or consent to location sharing when the buyer pinned the address. Links expire after eight hours and can be replaced or revoked. A third-party courier may use only its own tracking system. [Location and expiry details](commerce-operations.md#tracking-and-rider-updates)

## Tailor access and workshop

1. Open `/admin/team`. Add the exact verified sign-in email of each approved tailor. Remove it when access ends. The verified owner retains access. Other admins who need the queue should also have an approved email.
2. The tailor signs in and opens `/tailors`. The oldest paid custom orders appear first. Check the order number, due estimate, photo link, quantity, letter size, height, material, dye and cut per piece. The queue omits customer address and payment details.
3. Report missing information to the store before cutting. Move the shared order stage through **Being tailored → Cutting → Sewing → Tailoring complete**. Update only when all custom lines reach that stage. Save the change for the buyer and Admin to see.
4. Pass the completed items to packing. Once packing starts the order leaves the pending queue. An authorised admin can return through **Back to admin dashboard**. Tailor access alone does not open the dashboard.

## Insights and exports

Open `/insights`. Choose today, the previous 7, 14, 30 or 90 days including today, one calendar month or any three-month increment through 20 years. The store compares with the preceding equal number of days in Lagos time. The chart and table group longer periods by week, month or year. The workbook always includes daily totals.

| Readout | Interpretation and use |
| --- | --- |
| Paid total and average order | Paid totals include delivery. Use item revenue when comparing garments. Neither is net profit. |
| Gross profit | The selling price less recorded cost, multiplied by quantity for each item. This excludes shipping and service fees. Allow separately for payment fees, overhead and other expenses. |
| Gross margin and markup | Both use gross profit on items with recorded costs. Margin divides by their sales value. Markup divides by their cost. Each ratio is multiplied by 100. A dash means no valid denominator or insufficient data. |
| Cost coverage | The store snapshots costs when starting checkout and keeps them on verified orders. Unknown costs and orders under inventory review are excluded from profit. Historical costs are never estimated from today's prices. |
| Current inventory margins | Compare current base price, cost, profit and percentages for each visible listing. The target applies to tailoring. Open the product to check the other colours and sizes or enter a missing cost. |
| Repeat buyers and basket size | Repeat buyers placed at least two qualifying orders within the period. Pieces per order counts units across qualifying orders. Both omit orders under inventory review. |
| Orders, units and buyers | One paid order can contain several units. Check the product ranking before replenishing stock. |
| Store visitors and referrals | A browser counts once per period based on its previous active day. The first day in the range determines its sign-in group and source. Earlier records remain in daily totals only. See [search activation and measurement](search-visibility.md). |
| Daily visitors, views and clicks | Daily visitors summed can include the same browser on different days. Browser preferences affect tracking. Page views and all clicks are separate counts. |
| Demand signals | Compare product link clicks, detail views, bag additions and sales. Check price, pictures, size availability and fabric first for a frequently clicked item with few sales. Use its link to open Inventory. |
| Fulfilment | Inspect preparation, stock review, courier and delivered counts. Open the matching orders to clear delays. |
| Outlook | A seven-day estimate uses the last two complete weeks, giving the newer week twice the weight. Sparse sales suppress the estimate. Optional Groq analysis uses aggregate metrics and product data. Review the evidence before buying fabric. |

Download Excel workbooks from Inventory, Fabric inventory and Insights. Inventory respects active search and filters. The fabric workbook includes inactive records. Insights exports period comparisons, daily metrics, product demand, profit by product and size, current pricing, visitor sources and traffic by the selected chart interval. Keep these files private. They support review and reconciliation. Editing a downloaded file does not update the store.

## Sanity Studio and ongoing care

Use `/studio` to maintain the homepage, featured selection, category thumbnails and slugs, product gallery crops and alt text, SKU, related finished colours, care notes, shipping and return information, SEO, brand story, contact and policy pages. Publish changes, then check the shop on mobile. A saved Studio draft can differ from the published listing. Coordinate edits with Admin to avoid overwriting newer data.

**Daily** check new payments, stock issues, late custom jobs, packed orders and missed pickups. **Weekly** reconcile physical inventory, review click-to-sale gaps, compare carrier charges and confirm preparation windows. **Before each release** run the [verification checklist](commerce-operations.md#checks), test sign-in and access removal, and exercise at least one order in staging. The project README covers local setup, environment variables and optional AI configuration.
