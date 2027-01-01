# Adire Essence delivery from Ifako-Gbagada

Customers pay for the **clothes first**. Once the order is packed, they can pay the store for delivery or arrange and pay their own rider. This is the default for new orders when `DELIVERY_PROVIDER` is unset or set to `dispatch`. It applies to ready-made, tailored and mixed baskets. Pack a mixed order together. Existing orders keep the delivery arrangement recorded at checkout.

## Start here without a courier account

1. Set `DELIVERY_PROVIDER=dispatch` in the hosting project and restart or redeploy. Keep the store's Clerk, private Sanity orders, site URL, Paystack key and Paystack webhook working. See section 2 for the payment settings. Leave the Shipbubble fields empty if you are only using manual quotes and buyer-arranged pickup.
2. Open `/admin/delivery` and check that customers pay for clothes first. A Shipbubble status of **off** is fine for these two options. In test mode, place two separate orders and check that **Due today** excludes delivery. A zero charge for delivery at this stage means it will be arranged later.
3. Open each paid order in `/admin/orders`. For made-to-order clothes, finish tailoring before packing. The default 5–7 working days cover preparation, with transit time added separately. Under **Update delivery**, save **Awaiting pickup** once the parcel is packed and ready to hand over.
4. The signed-in buyer sees a website notice and a link to the order. The shop checks for notices each minute while visible, and when the tab becomes visible again. **My orders** at `/shop/orders` checks every 25 seconds and the open order checks every 12 seconds. The order page shows the next action. An offline buyer sees the update on returning to the site. No automatic email, SMS or WhatsApp message is sent.
5. Try **Store delivery** on one order. The customer can choose **Request a quote** or staff can post a quote directly. Get a current fare and follow section 4. Try **Arrange my own rider** on the other order and follow the handover steps below.

### Buyer-arranged pickup

1. The buyer selects **Arrange my own rider** in the packed order. This replaces any unpaid quote. Once a Paystack delivery payment starts, switching is locked until it is resolved. After a successful delivery payment the store handles delivery.
2. In `/admin/orders`, look for **Send pickup instructions**. Open the order. Enter a staffed collection point, pickup hours in Lagos time and a business phone number. Select **Send pickup details**. These instructions appear on that customer's order. Never put a private address or collection code in a public tracking note.
3. The buyer waits for the instructions, then books and pays their courier directly outside the store. In **My orders**, they enter the service, rider name and plate or booking reference, then choose **Confirm rider and get code**. Only share the six-digit store collection code with the assigned rider. Never enter a bank OTP or courier PIN.
4. Staff match the rider and reference to the order in person. In **Update delivery**, select **With carrier**, enter the code presented by the rider and select **Verify code and confirm collection**. Wait for successful verification before handing over the parcel. If a detail differs or verification fails, hold the parcel and contact the buyer. The code is cleared at handover.
5. Update tracking and mark **Delivered** once receipt is confirmed. The store collects only the clothing payment for this order. Never collect a second delivery fee or book another rider.

**If the rider changes**, the buyer must cancel the original booking with the courier first. Before collection, open **Change or cancel your rider**, confirm the cancellation and select **Remove rider**. This invalidates the old code. Add the replacement to get a new code or choose **Request a store delivery quote instead**. Removing a rider on the site cannot cancel a booking in another app.

## Why collect delivery later?

A custom piece might take 10 days. [Shipbubble's rates API](https://docs.shipbubble.com/api-reference/rates/request-shipping-rates) allows pickup dates at most seven days ahead and expires its rate token after seven days. A quote today cannot cover that entire sewing window.

Suppose the clothes cost ₦60,000 and today's estimate to Lekki is ₦6,400. The customer agrees at checkout to pay ₦60,000 today and delivery separately. If the packed parcel's quoted fee on day 10 is ₦7,200, the buyer sees that amount before authorising the second payment. The two receipts total ₦67,200. The shop avoids absorbing the ₦800 increase between those dates. No second debit happens automatically.

The trade-off is a second payment and the possibility that a buyer declines it. Give an indicative range before taking an expensive custom order. Check remote and cross-border routes **before committing to sew**. The shop checks address fields at checkout, but carrier coverage is confirmed only at quoting time. This integration accepts NGN pickup offers only. Tell the buyer about any duties, agree on alternatives if service is unavailable, and settle cancellation or refund terms before production.

## 1. Choose how to get rates

- **Shipbubble** compares pickup services through one API and can book a chosen service after approval. It needs an account, a working pickup address and a funded wallet for live bookings. Coverage and fares depend on the parcel, address and date.
- **Manual fares** work without a Shipbubble key. Look up [Bolt Send](https://bolt.eu/en-ng/rides/features/bolt-send/) or agree a price with [inDrive](https://indrive.com/en-ng/delivery) where available. These are app workflows. The shop cannot reserve a rider or lock a fare in those apps. Use a confirmed local courier for other routes.
- **Terminal Africa** stays available for earlier orders and [legacy checkout](terminal-africa-setup.md). The dispatch switch bypasses Terminal for new checkouts, even when the old Terminal switch is on. Keep old credentials and webhook settings while old shipments are outstanding.

## 2. Set up Paystack and optional Shipbubble rates

1. For automated comparisons only, [register with Shipbubble](https://app.shipbubble.com/register). Complete the business profile and verification, select Nigeria as the origin, and enable API access. In dashboard settings open the API keys and webhook section and generate a sandbox key. See [getting started](https://docs.shipbubble.com/get-started) and [authentication](https://docs.shipbubble.com/get-started/authentication). Skip all `SHIPBUBBLE_*` fields for manual operation.
2. At the project root, edit `.env.local` for a local test or the hosting project's **Settings → Environment Variables → Preview** for a private test deployment. Merge these entries with existing values. Replace the placeholders. Keep secret keys on the server and out of Git, client code, screenshots and chat. Never prefix them with `NEXT_PUBLIC_`.

```dotenv
DELIVERY_PROVIDER=dispatch
SHIPBUBBLE_API_KEY=sb_sandbox_REPLACE_WITH_TEST_KEY
SHIPBUBBLE_PICKUP_NAME=Adire Essence
SHIPBUBBLE_PICKUP_EMAIL=REPLACE_WITH_MONITORED_EMAIL
SHIPBUBBLE_PICKUP_PHONE=+234XXXXXXXXXX
SHIPBUBBLE_PICKUP_ADDRESS=REPLACE_WITH_NUMBER_AND_STREET, Ifako-Gbagada, Lagos, Nigeria
PAYSTACK_SECRET_KEY=sk_test_REPLACE_WITH_TEST_KEY
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

3. Give the **actual collection address**, including street number, area and state, plus a phone number the rider can reach in international format without spaces. Use an address in Lagos State. For manual-only operation leave the Shipbubble key blank. Keep the store's existing Clerk and private Sanity order settings configured. Use a test dataset and test buyer for rehearsal.
4. On a preview use its actual HTTPS origin for `NEXT_PUBLIC_BASE_URL`. In [Paystack](https://dashboard.paystack.com/) open test settings for API keys and webhooks. Set the webhook URL to the publicly reachable HTTPS origin followed by `/webhook/paystack`. Paystack cannot call localhost. The store supplies the browser callback at `/api/paystack/callback`. Use a preview that allows delivery of the webhook. Keep the same endpoint for both charges. See [Paystack setup](paystack-sanity.md), [webhooks](https://paystack.com/docs/payments/webhooks/) and [payment verification](https://paystack.com/docs/payments/verify-payments/).
5. Restart `npm run dev` locally or redeploy the preview. Sign in as an admin and open `/admin/delivery`. Check that delivery is collected after packing. **sandbox** means the local key formats and pickup fields match. It does not prove API access. **off** means the key is absent. **mismatch** means the two services are in different modes or a key prefix is wrong. **pickup missing** means the contact or address is incomplete or invalid. Save and redeploy after changing hosting variables.

## 3. Rehearse store delivery with optional Shipbubble rates

1. As a test buyer, add a piece to the cart and visit `/shop/checkout`. Supply a real, serviceable test destination and international phone number. Check **Due today** equals the piece subtotal. Tick the separate-delivery agreement, then complete Paystack in test mode. Verify that **My orders** shows the paid pieces and delivery pending.
2. In `/admin/orders`, open that paid order. Complete the relevant tailoring steps and mark the parcel packed. Check the recipient's contact and address before posting a fee. Correct errors first. A posted fee locks address changes.
3. Under **Delivery after packing**, weigh the sealed parcel in kg, measure all three outer dimensions in cm, choose a pickup date and select **Compare pickup rates**. After 6 pm Lagos time use tomorrow or later. The app [checks both addresses](https://docs.shipbubble.com/api-reference/addresses/validate-address-global). Read the two matched addresses, pickup estimate, delivery estimate and wallet amount before choosing **Offer**. Check that the courier serves the exact neighbourhood.
4. The buyer's fee is the greater of the returned NGN total and NGN rate-card amount, rounded up to a whole naira. The wallet figure is the quoted cost. Compare them before posting. The store allows up to two hours from comparison, ending by 6 pm Lagos time on the pickup date. This is a store deadline, not a carrier price guarantee.
5. Posting a fee updates the order page and signed-in shop notice. For an additional reminder, select **Copy buyer reminder** and send it through your usual channel. Check the domain before sending. The reminder includes the carrier, price, deadline and order link. Never ask for a card number or OTP.
6. The buyer opens `/shop/orders`, selects the order and pays only the displayed delivery fee through Paystack. Refresh the admin order and confirm **Delivery paid**. Verify the two separate transactions in Paystack and the combined amount on the order. The delivery payment should create neither a second clothing order nor another stock deduction.
7. Verify sandbox mode before rehearsing a booking. Check the amount and confirm **Book pickup** once. The [shipment request](https://docs.shipbubble.com/api-reference/shipments/create-shipment) spends courier wallet funds in live mode. Paystack collections and the Shipbubble wallet are separate. Confirm the booking ID in Shipbubble and check the tracking link if supplied.
8. Mark **With carrier** only once the parcel is collected. Keep status, tracking details and public delivery updates current in the admin order through delivery. This flow saves a supported tracking link when available. Staff update in-store milestones manually. There is no live Shipbubble location feed in this version.

## 4. Use Bolt Send, inDrive or another courier

1. With a paid and packed order, check the current pickup and delivery route, parcel restrictions, availability and total price in the courier app. For inDrive use an agreed price. Check that the buyer is available to respond.
2. Under **Use a fare from a courier**, choose Bolt Send, inDrive, GIG Logistics, Speedaf or Other courier. Enter the agreed fee in whole naira and an honest arrival estimate. Select **Post 15-minute quote**. Notify the buyer and confirm **Delivery paid** as in steps 5–6 above. If the buyer switches to their own rider instead, stop and use the buyer-arranged pickup steps above.
3. Recheck the fare immediately, book and pay the rider in the courier app, then save the carrier and safe tracking details in the store. Keep proof of handover. The store does not send this booking to Bolt or inDrive. Never ask the recipient to pay the rider again.

## 5. Handle exceptions without charging twice

| Situation | Next action |
| --- | --- |
| Checkout still says “Awaiting delivery quote” | Check the active deployment's `DELIVERY_PROVIDER` value, restart or redeploy, then reload checkout. Existing paid orders stay on their original flow. |
| No rates or wrong map match | Check the pickup address, customer's street, town, state, country, phone, parcel and pickup date. Check API access and route directly in Shipbubble. Use an agreed manual fare if appropriate. |
| Buyer hasn't started paying and the quote expires | Withdraw the unpaid quote, compare again and send the new amount. |
| Buyer opened Paystack, closed the tab or paid late | Use **Check Paystack payment**. A pending reference locks changes. Wait for verification. A failed or abandoned session permits a fresh quote. Never ask for another payment while the outcome is uncertain. |
| Paid but the rate expired or increased | Do not debit the buyer again. Check the actual fare and available couriers. Agree on any service change with the buyer. Resolve any adjustment or refund separately. An expired API offer cannot book automatically. |
| Booking times out or needs review | Check Shipbubble orders and wallet first. Avoid a second booking or debit. Ask support to reconcile if unclear. Once an actual booking is verified, use **Record existing booking** with its ID. This records the reference only. |
| Buyer declines or a route is unsupported | Pause dispatch. Agree on another service or resolve the order under your cancellation and refund policy. A paid product order is not automatically refunded. |

## 6. Go live and monitor cost

1. Rehearse both options with test payments. Confirm one store receipt for buyer pickup, two for store delivery, one stock deduction per order, correct tracking and recovery after a failed payment. Try revoking the first rider code and check that staff cannot use it. Test a ready-made basket as well as a custom one.
2. Finish Paystack merchant verification. In the production hosting project set `DELIVERY_PROVIDER=dispatch`, a live `sk_live_` Paystack key and `NEXT_PUBLIC_BASE_URL=https://www.adiressence.store` if that is the deployed canonical origin. Set the **live** Paystack webhook to `https://www.adiressence.store/webhook/paystack` on that domain. Keep test keys separate.
3. Only if using Shipbubble, fund its wallet, add its live `sb_prod` key and set the pickup fields. Deploy the code and check `/admin/delivery`. Expect Shipbubble **live** for automated rates or **off** for manual operation. Verify the first genuine order's fare, wallet balance if applicable and exact recipient before confirming pickup. Do not use live bookings for a test.
4. Each week compare delivery income against wallet debits, actual app fares, extra measurements or route charges and Paystack fees. The store covers processing fees on both payments. Measure every package, offer rates when the customer can pay, and book promptly. This reduces exposure but cannot eliminate losses.
5. To revert new orders to the original checkout, set `DELIVERY_PROVIDER=legacy`, review the Terminal or store rate selection in `/admin/delivery` and redeploy. Keep the correct keys available to complete outstanding dispatch orders. Never re-charge an existing order merely because the mode changed.
