# Set up Terminal Africa for Adire Essence

This is the legacy checkout integration. For `DELIVERY_PROVIDER=dispatch`, use the [delivery after packing guide](dispatch-delivery.md).

Terminal Africa lets the shop request delivery prices from several couriers using one account. Its [carrier list for Nigerian merchants](https://docs.terminal.africa/tship/miscallaneous/carriers-available) includes GIG Logistics, Fez, Kwik, DHL Express and FedEx. The [shipment API](https://docs.terminal.africa/tship/ship-with-code) covers quotes, pickup and tracking. Each carrier decides which addresses and parcels it will serve.

Read the [delivery playbook](delivery-playbook.md) for the provider comparison, pilot checklist, parcel handover and manual backup.

## Fix an existing Gbagada checkout

If you already have a Terminal test profile, start here. You can check the fee without making a payment, funding a wallet or booking a rider.

1. **Load the new code.** For localhost, stop the dev server with Ctrl+C, run `npm.cmd run dev` from the project folder and refresh the checkout tab. For a hosted shop, deploy the updated code to the correct Vercel project and open that deployment. A change on localhost does not update the public shop.
2. **Check the environment.** Sign in as an admin and open [local delivery settings](http://localhost:3000/admin/delivery) or the [deployed delivery settings](https://www.adiressence.store/admin/delivery). For a test, look for **Sandbox · test shipments** and **Paystack · Test key**. If a key is missing or the two modes differ, follow section 2. The test label is expected in the sandbox.
3. **Check collection.** Expand **Terminal Africa → Collection and packaging**. For a pickup in Ifako-Gbagada, select **Gbagada** as **Pickup city**. Keep the house number, street and Ifako-Gbagada in the street field. Verify the real six-digit pickup postcode and contact details. The store recognises the old Ifako-Gbagada spelling automatically. Choose **Save collection profile** to store the standard city on your next edit. Leave accurate package measurements unchanged.
4. **Check the bag.** In `/admin/inventory`, check **Weight per piece (g)** on every item. The combined quantity × weight must fit **Maximum contents (g)**. In delivery settings, look for **Checkout · Courier quotes**. If you see **Store rates** and want to enable Terminal, first verify the parcel and weights, then tick the confirmation and choose **Use courier rates at checkout**. If courier quotes are already active, leave the switch alone.
5. **Try the customer form.** Sign in, add the items and open [local checkout](http://localhost:3000/shop/checkout). Use the full street and neighbourhood. For a delivery in Ifako-Gbagada or Soluyi in Gbagada, choose **Nigeria → Lagos → Gbagada** and enter the delivery address’s actual six-digit postcode. Choose **Ifako** or **Ifako-Ijaiye** only for those specific destinations. Use the sender's postcode only if it is also correct for the recipient.
6. **Verify the result.** The summary should show a carrier, delivery fee, transit time and total. Changing state clears the city. Changing city, street, postcode or cart requires a fresh quote. Enter a full name, email and phone including the country code before payment. You can stop once the fee appears. A quote does not dispatch a rider.
7. **Prepare production separately.** After testing, follow section 5. Sandbox profiles, packages and tracking connections do not transfer to live mode. Do not switch to live keys to troubleshoot test rates.

### Why the city matters

Terminal Africa publishes [states](https://docs.terminal.africa/tship/miscallaneous/states) and [cities](https://docs.terminal.africa/tship/miscallaneous/cities). An invalid pickup city can block all customers, even when the destination is correct. In courier mode the Nigerian city menu comes from the selected state. The editable Lagos neighbourhood list is used for store estimates. The integration sends the detailed street separately. For international deliveries, use the carrier’s region and city spelling.

The [quote API](https://docs.terminal.africa/tship/rate/get-quotes-for-shipment) can return a temporary `id` for a price preview. The shop checks the fee and service again before Paystack. Staff booking requires a new persistent `rate_id` and saved parcel and address IDs. Temporary IDs cannot book a pickup.

For a **new account**, keep courier quotes off until setup is complete. Check the stored fees or pause unsupported destinations before accepting orders. The checkout switch is separate for sandbox and live.

## 1. Create a merchant account

1. Open the [Terminal dashboard](https://dashboard.terminal.africa). Sign up as a **Merchant** using the business contact details, verify the email and complete any account checks Terminal requests. See [registration instructions](https://www.terminal.africa/guides/how-to-sign-up-on-terminal-africa).
2. In **Settings → KYC Ranks**, open the Rank 1 check. Terminal describes Rank 0 as unable to book. Complete the [Rank 1 verification](https://www.terminal.africa/guides/how-to-upgrade-to-rank-1-on-terminal-africa) with the account holder’s NIN and live photo in the official dashboard only. Keep these details out of store settings and support messages.
3. In **Settings**, locate your API credentials. Start with the **test or sandbox secret key**. If API access or a test key is missing, ask Terminal support to enable it. Keep your live key separate. See [authentication and environments](https://docs.terminal.africa/tship/authentication).
4. In [carrier settings](https://www.terminal.africa/guides/how-to-manage-carriers-on-terminal), enable carriers you can use from your collection address. Confirm their pickup coverage and destination options. Check a local delivery, another Nigerian state and an international route in the dashboard.

## 2. Connect a test store

Use a private staging deployment with a separate Sanity dataset, test shoppers, Paystack test keys and a publicly reachable HTTPS webhook endpoint. A successful Paystack test can create orders and reduce stock.

In the hosting project's **Environment Variables**, set these values for staging only. For local testing, put them in `.env.local` in the project root. Replace the sample values. Keep the existing Clerk and Sanity settings for that environment.

```dotenv
TERMINAL_MODE=sandbox
TERMINAL_SECRET_KEY=replace_with_terminal_test_secret
PAYSTACK_SECRET_KEY=replace_with_paystack_test_secret
NEXT_PUBLIC_BASE_URL=https://staging.example.com
```

- Keep both secret keys on the server. Never add a public prefix, commit the keys or send them in chat. The public URL is the store origin without a path. The app selects Terminal's sandbox or live endpoint automatically.
- Redeploy after changing hosted variables. For local testing restart with `npm.cmd run dev`. A localhost URL alone cannot receive remote webhook calls.
- In Paystack's test settings, point the webhook at the staging origin followed by `/webhook/paystack`. Confirm your callback and keys using [store operations](commerce-operations.md#before-opening-checkout). Terminal uses its own webhook.
- In the shop open **Admin → Delivery & payments** at `/admin/delivery`. Check for **Sandbox · test shipments** and Paystack **Test key**. The mode check verifies configuration, while saving the package tests Terminal access.

## 3. Enter accurate collection and clothing details

1. Under **Terminal Africa → Collection and packaging**, enter the pickup contact's first and last names, email, international phone number starting with +234, exact street, number and neighbourhood. Choose **Gbagada** from **Pickup city** for Ifako-Gbagada. Use the actual six-digit postcode for the pickup point.
2. Measure the parcel as it travels. Use the external length, width and height in **centimetres**, empty packaging mass in **kilograms**, and maximum garment contents in **grams**. A 50 g mailer is 0.05 kg. Set a conservative limit so the items fit. The current checkout supports one package per order.
3. Choose the type, enter a name and click **Save collection profile**. The shop [registers the packaging](https://docs.terminal.africa/tship/packaging/create-packaging) and shows its ID. Saving a changed package creates a new packaging record. Saving a profile does not book a pickup.
4. In `/admin/inventory`, open each purchasable style. Save **Weight per piece (g)** using one finished item without its mailer. Use a verified 4 or 6 digit **Customs HS code** for international items where applicable. Check the [parcel item fields](https://docs.terminal.africa/tship/miscallaneous/parcel-item). Use accurate names, weights and declarations. Confirm any destination-specific paperwork with the carrier before promising delivery.
5. For made-to-order garments, link the photographed fabric. Set the cost, length and remaining balance of each permitted colour, then enter the style’s price inputs. See [custom pricing](#custom-pricing). Confirm the ready and custom preparation windows in `/admin/delivery`.

## 4. Turn on tracking and test quotes

1. Check the Terminal webhook list to avoid duplicates. On `/admin/delivery` click **Connect tracking webhook** once. The shop registers the public store origin followed by `/webhook/terminal` for [shipment events](https://docs.terminal.africa/tship/webhooks/create-webhook). Ensure the hosting provider allows HTTPS POST requests on both webhook paths. If the domain changes, update the registered URL in Terminal.
2. Confirm **Tracking connected**. This means registration succeeded. Use a test shipment to verify event delivery. The store checks the [signature](https://docs.terminal.africa/tship/miscallaneous/webhook-events/handling-webhook-events) and retrieves the latest shipment from the provider before updating the order.
3. Tick the packaging and weight confirmation, then click **Use courier rates at checkout**. Check that the panel shows **Checkout · Courier quotes**. Google Routes is optional in store-rate mode and unnecessary for courier quotes.
4. As a signed-in test shopper, try a ready garment, a custom garment and a mixed bag. Use complete test addresses for Lagos, another state and a supported African destination. Enter the full name, phone with country code, street, city, state or region and postcode. Avoid invented postcodes for a real shipment.
5. Compare the service, fee and transit time to the Terminal dashboard. Check that an item without a weight and a parcel above the limit both pause payment. Check a Paystack test payment and compare the resulting order, stock movement and delivery charge with the bag.
6. Complete a test pickup using the workflow below. Confirm the status and tracking number on both `/admin/orders` and the customer's `/shop/orders`. If an update is delayed, use **Sync shipment**.

## 5. Go live

1. Set `TERMINAL_MODE=live`, the live Terminal secret, the live Paystack secret, and the actual public store origin on production. Keep the live Sanity dataset separate. Deploy and confirm both live labels. The first live setup starts on store rates.
2. Repeat the collection profile, product weights and webhook setup for live. Verify the live Paystack webhook. Check your prices and preparation times. Review the [older-data privacy checks](commerce-operations.md#protecting-older-data) before opening sales.
3. Open **Wallet Balance** in Terminal and [fund your wallet](https://www.terminal.africa/guides/how-to-top-up-your-wallet-on-terminal-africa) for planned pickups. Customer payments go to Paystack. The two balances are separate.
4. Enable **Use courier rates at checkout** in production and check representative addresses before taking real orders. Leave the switch off until those weights and packaging values are ready. A live booking can spend wallet funds and send a courier.

## Fulfilling each order

- The store sends parcel and address details for a [quote](https://docs.terminal.africa/tship/rate/get-quotes-for-shipment). It picks the lowest eligible NGN pickup price with a transit estimate. It includes any necessary priority pickup surcharge once and rounds up to whole naira. Remote fees reported as included stay included. Drop-off-only and schedule-only options are excluded. A rate requires a supported route, valid weights and a parcel within the limit.
- Checkout rechecks prices, availability and the courier service. The shopper pays the clothes plus the displayed delivery charge through Paystack. If the fee or service changes before payment, refresh the quote. If no quote is available, contact the shop before paying. Courier mode never substitutes the old flat fee.
- **Ready orders** go from payment to packing. **Custom and mixed orders** pass through one **Being tailored** stage first. A tailor marks the work ready at `/tailors`. All items ship together. The store updates **Being packed**, then **Awaiting pickup** in `/admin/orders`.
- Open the paid, packed order and press **Check pickup price**. Verify the actual weight, contents, address, customs information and service. If the price has changed, review the difference the store will absorb. Contact the shopper before switching carrier. The store never charges the customer again automatically.
- Approve the displayed total and click **Book pickup** once. This shares the contact details and requests [collection](https://docs.terminal.africa/tship/shipment/arrange-pickup-and-delivery-for-shipment). The recipient pays applicable import duties. The shop does not buy additional insurance automatically. Obtain the shipping label and any paperwork in Terminal.
- **With carrier** means the courier has collected the parcel or reported transit. **Rider nearby** depends on a rider or staff update. A carrier may report delivery directly. Order details refresh every 12 seconds while visible. Terminal provides shipment updates, with no guaranteed live rider map.

## Custom pricing

In `/admin/fabrics`, enter the cost of a whole bundle and its actual length for each colour. The form starts at 6 yards and accepts other lengths. Choose yards or metres for the remaining balance. A yard balance retains its own precision so two 3-yard cuts can fully use a 6-yard roll. In `/admin/inventory`, open the style, choose the fabric and colour shown in the photo, enable **Offer tailoring from fabric inventory**, and enter the base cut in yards including allowance, sewing, packaging and target gross margin as a percentage. Use 0 for a waived cost. Choose a bundle for the preview, check the size rows and save.

For example, a 6-yard bundle costing ₦24,000 works out to ₦4,000 per yard. With ₦5,000 sewing, ₦1,000 packaging and a 20% gross margin, the following prices apply before delivery.

| Size | Cut | Approximate metres | Fabric cost | Selling price |
| --- | ---: | ---: | ---: | ---: |
| S–XL | 3 yd | 2.74 m | ₦12,000 | ₦22,500 |
| 2XL–3XL | 4 yd | 3.66 m | ₦16,000 | ₦27,500 |
| 4XL–5XL | 5 yd | 4.57 m | ₦20,000 | ₦32,500 |

Changing the bundle cost to ₦36,000 makes the 3-yard piece ₦30,000. Customers see only the final price. The same verified amount is used for the courier parcel and Paystack. If a price or availability changes, the shopper must review the selection before paying.

## If something goes wrong

| What you see | Next step |
| --- | --- |
| No city menu for Nigeria | Select a state. Check that **Courier quotes** is active. If you still see the old Lagos neighbourhood list, check the deployed version and refresh the page. |
| Cities unavailable | Choose **Retry city list**. If your session expired, sign in again. If it persists, check the server connection, matching Terminal and Paystack modes and the Terminal key in the active environment. |
| Store pickup address rejected | The admin should review the collection city, contact, postcode and street in **Collection and packaging**. Customers should keep their own address unchanged. |
| Delivery city rejected or missing | Select the correct state and a city the courier serves. Include the neighbourhood in the street address. Contact the store if your destination is missing. Never choose an unrelated city to get a price. |
| Calculating delivery | Wait for the quote. After 30 seconds the page offers a retry. Check the connection and retry once. If several addresses fail, check Terminal credentials, pickup details and carrier access. |
| Test payments only | The server is using a Paystack test key. For real orders complete section 5 in the production deployment. |
| No quote | Check the pickup profile, enabled couriers, product weights, package limit, spelling, postcode and supported service. Try **Refresh rate**. |
| A booking times out or shows a draft | Look up the saved shipment ID in Terminal and use **Sync shipment**. Check the wallet and complete or resolve the existing shipment in Terminal. Avoid creating a second booking. |
| Priority collection failed | Check Terminal's instructions for that shipment. The main booking can remain active even if a rider was unavailable. |
| Cancelled, returned or delayed | Check the shipment in Terminal, contact the customer and update the public note. Handle any refund, stock adjustment or replacement separately. |
| You need to pause new courier quotes | Review your area and flat fees, confirm them and click **Use store rates**. Keep the matching Terminal credentials in place to track existing shipments. Setting `TERMINAL_MODE=off` also disables booking and sync. |
