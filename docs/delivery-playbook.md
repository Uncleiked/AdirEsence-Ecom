# Legacy checkout dispatch from Ifako-Gbagada

For `DELIVERY_PROVIDER=dispatch`, follow [Shipbubble and manual delivery after packing](dispatch-delivery.md). The rest of this page describes `legacy` mode.

**Use Terminal Africa for doorstep pickup.** Keep a direct courier account as backup. Start with routes where a driver can collect from your actual address and deliver to the recipient. Your team still has to pack the order, approve the fee, hand the parcel over and handle exceptions.

## Why this arrangement fits the shop

| Option | How it fits | Decision |
| --- | --- | --- |
| [Terminal Africa](https://docs.terminal.africa/tship/ship-with-code) | Multiple carriers through one account. The shop already supports price quotes, pickup approval, tracking and status updates. [Carriers differ by country](https://docs.terminal.africa/tship/miscallaneous/carriers-available) and service. | Primary provider. Check coverage per route and shipment. |
| [GIGGo](https://giglogistics.com/giggo/) | Direct pickup and tracking through GIG Logistics where available. The team can arrange a shipment separately and enter the tracking details on an order. | First manual backup for a confirmed route. |
| [Sendbox](https://sendbox.co/business) | Another business shipping option for comparing local and cross-border quotes and coverage. | Benchmark if collections from your area are unreliable or expensive. A direct connection would need separate development. |

This recommendation is based on the existing integration and ability to request pickup. Only test quotes and successful collections can establish who is cheapest and most reliable on a given route. A Nigerian address, an African country in checkout, or a carrier in a directory does not guarantee doorstep service.

## Before opening a route

1. **Prepare a collection point.** Choose one staffed Ifako-Gbagada address. Confirm the house number, street, landmark, postcode, phone, collection hours and who will answer the rider. Prepare a scale, tape measure, waterproof bags and a way to print labels. Keep the private collection details in the delivery settings.
2. **Set up the account.** Follow [steps 1–4 of the connection guide](terminal-africa-setup.md#1-create-a-merchant-account). They cover merchant verification, sandbox keys, packaging, weights, Paystack and the tracking webhook. For a first look at services, use the [local shipment workflow](https://www.terminal.africa/guides/how-to-arrange-shipment-with-terminal-africa) through the quote screen. Stop before payment while comparing.
3. **Pack representative orders.** Weigh a tie, a folded shirt, a larger trouser or gown and a combined order. Weigh the empty packaging separately. Enter the garment weight once per piece. Choose outer dimensions and a conservative contents limit that will cover real bags. Checkout currently handles one parcel. A bulky order that needs two boxes requires a separate arrangement.
4. **Compare the same parcel at the same time.** Use approved test addresses. Try nearby Lagos, Lekki, a farther part of Lagos, Abuja or another state and one cross-border address such as Accra. Record the service, pickup or drop-off, door delivery or collection point, full cost, estimated transit, cutoff, missed pickup terms and return fee. Repeat at another time of day. A previous ₦6,400 Lekki dispatch is a useful comparison for that trip alone.
5. **Rehearse end to end in staging.** Place one ready order, one made-to-order order and a mixed bag. Compare checkout, the verified payment and the order. Verify one stock deduction, the right tailoring queue, pickup approval, tracking on the customer account and final delivery. Try an unsupported route and an overweight bag. Both should stop payment in courier mode. Never use customer details in tests.
6. **Enable live service deliberately.** Follow [step 5](terminal-africa-setup.md#5-go-live) using production credentials and a funded merchant wallet. Plan one low-value shipment to a consenting recipient. Review the live charge before booking. Track the first delivery from collection to receipt and keep proof. Expand only where collections, pricing and tracking work in practice.

## For every paid order

1. Open the order in **Admin → Orders**. Verify payment and clear any inventory warning before releasing work. Check the recipient’s phone, address and timing. If it needs tailoring, wait for **Ready** in the tailor queue. Send a mixed order together.
2. Inspect the size, colour, seam finish and quantity. Photograph the packed contents for your own records, seal, weigh and measure. Compare with the saved shipment details. Resolve discrepancies before approving pickup. Move through **Being packed** to **Awaiting pickup**.
3. For a courier-quoted order, select **Check pickup price**. Compare the offered carrier, cost and transit time with what the customer accepted. Resolve changes or an unsupported route before proceeding. **Book pickup once** after review. Booking is a separate merchant charge. For store-rate orders, arrange collection manually and enter the resulting courier details.
4. Retrieve the label and any documents from the courier. Confirm the shipment ID at collection and keep a scan or handover receipt. Check the order’s tracking code and HTTPS link. Mark **With carrier** only when collected or after the carrier reports transit. Use **Sync shipment** if the event is late.
5. Monitor delays and failed delivery attempts. Give the buyer a clear public update and a revised arrival date. Confirm receipt in the carrier record. Reconcile the actual debit against the fee collected. For a return, record the reason, cost and condition before deciding on a refund and any stock correction.

## Pricing and cash flow

The customer pays merchandise plus the accepted delivery charge in naira through Paystack. The merchant pays the carrier from the [Terminal wallet](https://www.terminal.africa/guides/how-to-top-up-your-wallet-on-terminal-africa) when booking. Keep enough float for the next pickup batch. Paystack settlements do not fund that wallet automatically.

For example, ₦60,000 of clothing plus ₦6,400 shipping gives a ₦66,400 checkout. If a later approved pickup costs ₦7,100, record a ₦700 shipping shortfall. The shop will not automatically debit the customer again. Allow for the production delay on made-to-order orders. Quote validity, fuel charges and available carriers may change before collection.

If using [store rates](commerce-operations.md#store-rates), price each zone using real quotes for a representative packed bag. Review or clear the cheap starter rates outside Lagos before taking orders. A distance estimate sets a customer fee only. It does not arrange transportation. Switching rate modes affects new quotes across the store. Keep existing shipment credentials in place.

## When something fails

- **No quote before payment.** Verify the postcode, address, weight, packaging and active carriers. Try a corrected address with the buyer. If service is unavailable, leave checkout blocked for that order. Avoid a blanket low fallback price.
- **Booking timed out or pickup missed.** Search Terminal by the saved ID, check wallet activity, sync and contact the provider. Arrange collection on the existing booking if possible. Make a second booking only after confirming the first was never created or was cancelled.
- **Manual backup.** Use a direct provider only after ruling out a live booking. Confirm pickup and delivery coverage, agree on cost and timing, enter sender and recipient details in the provider’s app, obtain the tracking ID and enter it in Admin with the courier name, HTTPS link, date and a short public note. Update stages manually. An outside booking will not send Terminal events to the shop.
- **Cross-border orders.** Check the [international shipping guide](https://www.terminal.africa/guides/how-to-send-a-package-internationally-with-terminal-africa) and confirm the actual carrier’s route, restrictions, invoice, customs code, item values, recipient details, duties and return terms before promising delivery. Explain applicable recipient charges in advance. Domestic pilot success does not verify international clearance.
- **Tracking gaps.** Carrier events are milestones. Live proximity requires a participating rider using the time-limited link and a pinned destination, or a manual update. Give the customer the courier tracking link and an honest ETA when location sharing is unavailable.

## Weekly review

Keep one row per shipment. Compare pickup punctuality, successful first attempts, actual transit, damage, returns, missing scans and delivery margin by route. Disable consistently poor services in carrier settings and retest quotes.

| Order | Route | Carrier | Packed kg | Fee collected | Wallet debit | Other charges | Pickup and delivery dates | Exception |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| Example | Lagos to Lekki | Trial | 0.8 | ₦6,400 | ₦7,100 | ₦0 | Record both | ₦700 shortfall |

[Store handbook](store-handbook.md) · [Setup and troubleshooting](terminal-africa-setup.md) · [Payments and order checks](paystack-sanity.md)
