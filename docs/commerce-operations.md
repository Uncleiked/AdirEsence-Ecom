# AdirEssence store operations

Follow [delivery after packing](dispatch-delivery.md) for Shipbubble and manual couriers. In `legacy` mode the store uses its own rates or [Terminal Africa](terminal-africa-setup.md), depending on the admin settings.

## Before opening checkout

1. Use the verified owner account in Clerk. Review rates in `/admin/delivery`, stock in `/admin/inventory` and fabric balances in `/admin/fabrics`. Check the size guide with the tailor against actual garments.
2. Keep `SANITY_API_WRITE_TOKEN`, `PAYSTACK_SECRET_KEY`, `CLERK_SECRET_KEY`, `TERMINAL_SECRET_KEY` and any `GOOGLE_ROUTES_API_KEY` server-only. Set `NEXT_PUBLIC_BASE_URL` to the public HTTPS store origin. Keep service keys out of `NEXT_PUBLIC_*`. Check the privacy section below before using customer data.
3. In Paystack test mode, register the full HTTPS store URL ending in `/webhook/paystack`. The browser returns to `/api/paystack/callback`. Test both a successful and an abandoned payment on a staging dataset. Check that a duplicate notification creates exactly one order and one inventory change. Paystack describes [webhook signatures and delivery](https://paystack.com/docs/payments/webhooks/).
4. Check Bank in the Paystack dashboard. Eligible shoppers select **Bank → OPay Digital Services Limited (OPay)** on hosted checkout. Availability depends on the merchant and customer. See [Paystack’s OPay guide](https://support.paystack.com/en/articles/2131202). For cards issued outside the merchant’s country, check [international payment approval](https://support.paystack.com/en/articles/2130690).
5. Use live credentials and configure the live webhook only when ready. Keep test and live order data in separate datasets. A test charge that succeeds can generate an order, consume inventory and count in insights. The app limits **delivery addresses** to Africa and charges in naira. A shipping address does not establish where a card was issued.

## Catalogue and fit

Follow the [product setup and pricing guide](colour-and-pattern-customization.md) and [size rules](garment-sizing-architecture.md). The [store handbook](store-handbook.md) covers each route and the daily workflow.

Start with **Listings to check** in `/admin`. Ready shirts use photographed colours with separate finished size counts. Fabric designs use one pattern. A mixed dye can be fixed to its photographed design. Accessories skip the size step. Corsets, trousers, gowns, dresses, jumpsuits and sets require a priced cut, fabric and height. Check both the physical roll balance and the size preview before publishing. The [V&A introduction to àdìrẹ](https://www.vam.ac.uk/articles/adire-tied-and-dyed-indigo-textiles) gives background on the resist techniques.

## Tracking and rider updates

Open an order from the store or admin order list. Both detail pages refresh every 12 seconds when visible. Lists and the tailoring queue refresh every 25 seconds. The normal flow goes from payment to packing, pickup, courier and delivery. A custom item sends the whole order through the tailor first. For an inventory issue, reconcile balances before marking it resolved. Cancelling closes the workflow. Refunds and restocking need separate handling.

In the order editor, save a tracking number, an HTTPS courier link, an arrival date or a public note. At **With carrier**, issue a private link and give it to the assigned rider through a trusted channel. It expires after 8 hours. Replacement and revocation disable the previous link. Store staff can confirm delivery. Connected carrier updates can also confirm it. The rider page can report a manual ETA, or use consented [browser location](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition) over HTTPS if the buyer chose to pin the drop-off. Keep the page open while sharing. GPS estimates expire after 2 minutes. Manual reports expire after 10 minutes. Distance is straight-line, rounded to 100 m, with nearby indicated around 500 m. Location never determines price. The rounded customer pin is cleared on address edits, delivery and cancellation.

## Sales analysis

Product tracking counts link clicks, detail views and bag additions separately from paid sales. Historical clicks cannot be reconstructed. The Insights workbook contains aggregate data. The separate Inventory workbook includes shirt colour and low sizes for each listing. The Insights workbook includes the period comparison, daily results and piece rankings. The local seven-day forecast weights the last completed seven days twice as much as the preceding seven. It requires three orders per week and sales on at least five days. AI analysis sends product and aggregate figures to the configured Groq model, without buyer details. Treat it as an estimate.

## Delivery and fulfilment

For `DELIVERY_PROVIDER=dispatch` (the default), take payment for the pieces first. When packed, [post a quote or send pickup instructions](dispatch-delivery.md). Verify payment before booking store delivery. For buyer-arranged pickup verify the collection code at handover and leave delivery payment to the buyer and rider. In `legacy` mode only, enabling Terminal Africa requires a supported route and weights. Unavailable Terminal quotes pause checkout.

### Store rates

The editable Lagos starting fare uses the higher of ₦2,000 or ₦1,600 plus ₦200 per started kilometre. From Ifako-Gbagada, the 24 km planning distance for Lekki gives ₦6,400. Ajah at 35 km gives ₦8,600. There is no fare cap. A missing rate stops checkout. These are store estimates. [Bolt Send](https://bolt.eu/en-ng/rides/features/bolt-send/) quotes in its own app. No courier is booked by checkout.

Use the preview in `/admin/delivery` and check the estimates against your actual dispatch bills before opening sales. Saved dispatch settings take precedence over the starter amounts. The suggested amounts button only changes the draft. Review the area list if the pickup point moves. When a server key is present, [Google Routes](https://developers.google.com/maps/documentation/routes/reference/rest/v2/TopLevel/computeRoutes) can supply road distance. Set a precise pickup address first. A failed route lookup falls back to an exact neighbourhood match. An invalid or out-of-range route requires manual confirmation. The checkout total is merchandise plus the agreed delivery charge. The store absorbs payment processing costs. A fee change at payment time requires a new quote.

Confirm actual carrier costs before accepting an order. Outside Lagos the original defaults are ₦1,000 elsewhere in Nigeria and ₦2,000 elsewhere in Africa. State and country overrides take precedence. Extra transit days apply to the whole order. Once saved in `/admin/delivery`, these settings supersede legacy flat rates in Studio. Removing a default disables payment to unmatched destinations. Checkout rechecks delivery, prices, sizes, height and availability before redirecting.

| Route | Operator action |
| --- | --- |
| `/admin/team` | Add or remove a verified tailor email. The verified owner always has access. Clerk users with eligible Sanity roles retain admin access. Tailor access alone does not grant admin or insights access. |
| `/tailors` | Review paid custom items and update the order’s shared stage through cutting, sewing and ready. The queue omits delivery addresses and payment details. |
| `/admin/orders` | Resolve inventory issues, set a delivery date override, add courier and tracking details and update shipping status. A stock conflict after payment flags the order for review without partial stock deductions. |
| `/shop/orders` | Customers can review their order stages and see delivery estimates. Check the preparation window and transit time saved on the order. Review the settings before busy periods. |
| `/insights` | Admins can choose a Lagos date range from today through 20 years. Distinct browsers, first-day sign-in status and first known sources cover new measurements only. Daily counts include earlier records. See [search visibility and traffic](search-visibility.md) for coverage limits. Clicks cover links, buttons and selection controls. Paid totals include delivery. Product revenue excludes delivery. Buyers are distinct accounts per product. |

## Protecting older data

Sanity restricts anonymous reads of [documents with dotted IDs](https://www.sanity.io/docs/content-lake/ids). New order, customer, checkout, team and visit records use those IDs. Limit project membership and token access too. The storefront catalogue uses anonymous reads.

- Run `node scripts/audit-public-orders.mjs` to count root-level records visible without a token. Fixture ID matches alone do not prove a record contains sample data.
- Run `node scripts/protect-legacy-orders.mjs` for a read-only preflight. It reports dependencies and conflicts without printing customer details. Use a fresh preflight immediately before a move. Counts and references can change.
- To move records after owner approval, make a verified private dataset backup, pause order writes and rehearse on a copy. Point the environment at that copy first. With the exact dataset name substituted, the explicit command is `node scripts/protect-legacy-orders.mjs --apply --dataset=DATASET_NAME`. It creates private copies, relinks orders and removes the old public documents in one [Sanity transaction](https://www.sanity.io/docs/content-lake/transactions). Original document revisions do not transfer to the copies. A changed revision or unexpected dependency stops the move.
- Repeat both read-only checks. Verify customer history, receipt links and admin totals before resuming orders. Escalate any unexpected access to the store owner. Reconcile any older pending Paystack checkouts before rollout, since new fulfilment requires an original private checkout record.

## Checks

Use Node 24 or at least 22.21 with the project dependencies. Run `npm run typegen` after schema or GROQ changes, then `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`. The operations integration tests run in memory and make no external payment.
