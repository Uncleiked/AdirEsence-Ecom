# Launch checklist

For the existing store, deploy the new application and Studio code together, then review the four listings below. The shirt and corset controls use the current Sanity project. They need no new service, database migration or API key. New shirt colours are separate inventory entries linked to the original.

## Start with these four listings

A review of the published catalogue on 29 December 2026 found the following entries. The numbers are saved totals. Recount the physical items before opening sales.

| Piece | What to do in Admin |
| --- | --- |
| Sunburst Adire Shirt | The old total is 20. Count the mixed shirts by letter size. Set the photo size, confirm the price and record those quantities under Original. |
| Golden Dip Adire Shirt | The old total is 8. Verify each size. If only L exists, tick L alone. Use the number actually on the shelf. |
| Contour Adire Corset | Confirm the pictured blue cloth, exact roll, cut lengths, sewing cost and available dye colours. |
| Lattice Lace-Up Adire Corset | Confirm the pictured red cloth independently. Check the fit notes and measure the cuts for this style. |

A shirt with an unknown size breakdown stays unavailable. An old finished-stock count cannot sell a corset. For all four listings, use **Admin → Inventory → Needs setup**, then verify the public page after saving. A clean setup list does not guarantee that a roll has enough cloth.

## Publish a mixed shirt and a second colour

1. Open `/admin/inventory` and choose the original. For a new piece, save it hidden first. Set a unique name and slug, retail price, category and actual fibre. Use **Shirts**, **T-shirts** or a round-neck category. If a category is missing, create it in Studio using the slug `shirts`, `t-shirts` or `round-necks`.
2. Select **Original · mixed colours** for a multicolour design. Save before uploading photos. Under **Product Images** upload the actual garment. Keep only views of this colour on this entry. Choose the **Size in the main photo**. A photographed size alone never creates stock.
3. Under **Finished stock**, tick only sizes you carry. Enter each quantity, including zero for a temporarily sold size. Check their sum against the physical count. Save with **Visible in shop** selected. Confirm the size buttons and the absence of a height field.
4. To add Red, return to the original after saving. Under **Shirt colours**, choose Red, upload a different photo of that red shirt, select the photographed size and enter its count. Use JPG, PNG or WebP up to 8 MB. Choose **Create hidden colour**.
5. Review the new entry. Check the copied price, descriptions, fit and weight. Add further sizes and views of Red if needed. Tick **Visible in shop**, then **Save product**. A quantity of zero for every size shows Red as unavailable. Hide the listing to remove it from the palette.
6. On the shop page switch from Original to Red, confirm the new main photo and choose a size. Check the bag. For a test sale of one Red S, only Red S should fall by one. The original colour and uncut cloth should keep their balances.

## Set up a tailored corset

1. Confirm the actual pattern, dye, usable yardage and bundle cost in `/admin/fabrics`. Enable the pattern and each sellable colour. Count the stock after any offline sales.
2. Under **Inventory** select **Corsets** and the exact photographed roll. Choose **Only this design** for a fixed mix or **Available colours of this fabric** to sell other dyes of the same pattern. Tag any extra photos to the matching roll.
3. Set the chart cut, sample size and fit notes. Turn on **Offer tailoring from fabric inventory**. Enter the measured base cut in yards including waste, sewing, packaging and target gross margin as a percentage. Adjust each size where needed. Enter 0 to disable a size.
4. Check price and capacity in the preview, then publish. Confirm the bust and waist guide, size, fabric usage, height and final price on a phone. A paid test order should appear in `/tailors`. Ask the tailor to confirm underbust or torso length separately when the design requires them.
5. For a garment with no confirmed cloth, keep tailoring disabled or hide it. The product needs both a priced cut and enough fabric before it can be ordered.

## Connect or update the store

1. Use a test deployment and separate Sanity dataset first. For an existing installation retain its working credentials and back up its data. Never put real customer addresses into sample orders.
2. For a fresh checkout install Node 24 or at least 22.21 and run `npm.cmd ci` in the project. Copy the names in `.env.example` into your local `.env.local` or your host's environment settings. Keep staging and live values separate. Never send private keys in a message.
3. Set `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` and the project's `NEXT_PUBLIC_SANITY_API_VERSION`. The catalogue uses published, publicly readable product data. Set the server-only `SANITY_API_WRITE_TOKEN`. Allow your exact store and Studio origins in Sanity. Review the older-data checks in the operations handbook before opening checkout.
4. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and the server-only `CLERK_SECRET_KEY` for the same Clerk application. Set `NEXT_PUBLIC_BASE_URL` to the correct HTTPS origin. Verify the owner email in Clerk. Studio membership is separate. Give each tailor access under `/admin/team` using their verified sign-in email.
5. For local review, run `npm.cmd run dev`. Before publishing run the checks in the handbook and build the app with `npm.cmd run build`. Deploy the reviewed version through your normal hosting workflow. Reopen `/studio` and `/admin`. A Studio draft needs publishing before storefront changes appear.
6. For test payments, set the server-only `PAYSTACK_SECRET_KEY` to the test key. Register the test origin plus `/webhook/paystack` in Paystack. The shop sends the callback path `/api/paystack/callback`. Verify a successful and an abandoned checkout. Repeat the webhook setup for the live domain when switching environments.
7. Choose the delivery flow before taking money. For `DELIVERY_PROVIDER=dispatch`, [test the store quote and buyer-arranged rider paths](dispatch-delivery.md). Check the signed-in notices, separate delivery charge, collection code and rider replacement. If using Shipbubble, fund the live courier wallet before booking. In legacy mode, verify store rates or test Terminal Africa before enabling courier quotes.
8. Optional services include `GROQ_API_KEY` and `GROQ_MODEL` for assistant or analysis features, and `GOOGLE_ROUTES_API_KEY` for Lagos road distances with store estimates. Restart or redeploy after changing environment values.

## Check the shop before going live

| Test | Expected result |
| --- | --- |
| Collection | All pieces shows one example per populated category. Open All Shirts or View every piece to see further listings. Search and filters return the matching products. |
| Phone and desktop | Photos, prices, controls and the bag stay readable. Switching shirt colours resets size selection. A missing photo or an unstocked size cannot be purchased. |
| One remaining unit | The selected size shows a last-unit message. The low-size report identifies quantities of 0, 1 or 2 for the sizes you carry. |
| Custom and mixed bags | A missing height blocks a corset. After payment, only tailored items enter the workshop. The parcel waits for all items. |
| Access | Test a shopper, an approved tailor and an admin separately. Remove test access again. Check that a shopper can only open their own orders. |
| Payment and dispatch | Confirm the total, a single stock change and the saved colour. Reconcile the payment before dispatch. Confirm pickup and tracking through delivery. |

For the first week, check **Shirt sizes running low** and **Needs setup** each day. Keep the downloaded workbooks private. Review products with many views and few sales in `/insights` before ordering more stock.
