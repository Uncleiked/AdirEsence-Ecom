# Paystack and Sanity payment flow

Paystack and Sanity are compatible. The server verifies the charge and checkout snapshot. It creates a Sanity order and updates stock in one transaction. A stock shortage after payment flags the order for review and leaves inventory unchanged.

## Production configuration

Set these values in the hosting project. Use the actual store origin and matching keys for each environment.

```bash
NEXT_PUBLIC_BASE_URL=https://www.adiressence.store
PAYSTACK_SECRET_KEY=sk_live_or_test_key_for_the_same_environment
SANITY_API_WRITE_TOKEN=token_with_create_and_update_access
```

In the Paystack dashboard, set the webhook URL for the matching Test or Live
environment to the store origin followed by `/webhook/paystack`. For example, the following address uses the main store domain.

```text
https://www.adiressence.store/webhook/paystack
```

The application includes a callback URL when starting payment. For the same domain the callback is shown below.

```text
https://www.adiressence.store/api/paystack/callback
```

The callback URL does not need to be entered in the dashboard because it is
included during transaction initialization. The webhook URL still needs to be
configured in Paystack so an order is fulfilled even if the buyer closes the
payment tab before returning to the store.

## Expected successful flow

1. Checkout calculates the authoritative price and stock from Sanity.
2. The server saves a private checkout snapshot. Paystack receives the reference, payer details and a receipt with the user ID and expected amount. Height, delivery address and cut details stay in the store.
3. Paystack returns the buyer to `/api/paystack/callback?reference=...`.
4. The callback verifies the reference, amount, currency, status, and metadata
   directly with Paystack.
5. The callback or `charge.success` webhook creates one deterministic Sanity
   order and updates stock atomically.
6. `/shop/success` reads that exact order through Sanity's direct document API.
7. The published order appears in My Orders, Sanity Studio, and `/admin/orders`.

## Verification

Run the local payment and order tests before deployment.

```bash
npm run test:operations
npm run test:security
npm run typecheck
npm run build
```

Use a separate staging dataset with Paystack test keys. Check a successful payment, an abandoned one and a repeated notification. Verify the configured return origin. Review the [live checklist](commerce-operations.md#before-opening-checkout) before enabling real payments.
