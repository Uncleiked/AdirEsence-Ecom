# Adire Essence security review · 31 December 2026

## Executive summary

This review covered the local storefront, administration, inventory, payment metadata, reporting and dependency tree. No live orders were placed. No production accounts, payments, logs, databases or host settings were changed. The findings describe risks and fixes. They cannot establish whether any past incident occurred.

## Critical priority

**AE-01 · Dependency exposure · Remediated for the tested lockfile**

The initial production dependency audit reported 59 affected package entries, including six rated critical. These counts include transitive relationships. They do not establish that vulnerable code was reachable by a customer. Updated the application lockfile and checked the resolved production tree. Both the full and production-only audits returned zero known findings on this machine. npm checks its advisory database. A clean result cannot rule out other flaws.

Use Node.js 24 for the simplest deployment. The minimum for this project is 22.21.0. The update includes Next.js 16.5.3, React 19.3.1, Sanity 6.28.2 and next-sanity 13.6.1. The version-specific overrides in `package.json` address transitive tooling dependencies for WebSockets, YAML, TOML and file matching. Reassess them on Studio updates. See [Sanity Studio migration guidance](https://www.sanity.io/docs/help/v5-to-v6) and [TypeGen configuration](https://www.sanity.io/docs/help/configuring-typegen-in-sanity-cli-config).

Use the committed `package-lock.json` with `npm ci` and repeat `npm audit --omit=dev` in CI. Also check `npm audit` for development tooling before major releases. Review changes to the editor, sign-in and payment flows when updating. [npm audit guidance](https://docs.npmjs.com/getting-started/running-a-security-audit/)

## High priority

**AE-07 · Secret in a tracked template · Removed from the working copy**

The locally modified `.env.example` had a non-empty Terminal Africa secret. The value matched the ignored `.env` entry, and the Git index had the blank placeholder. Cleared the duplicate only after verifying that match. The private entry was retained and the template again matches the index. The local Git search did not show a committed value for that field in the history checked. This check does not cover other clones, file sharing or backups. If the populated template left this machine, rotate the key with Terminal Africa, update the private environment on the host and locally, redeploy, then verify delivery quotes. Keep all keys out of tracked examples. Run `npm run test:security` before publishing changes.

Evidence in `tests/environment-template.test.mjs:6–20` and `.env.example`. The new test reads only the template and never prints values.


**AE-02 · Administrative write scope · Hardened**

Broad generic write helpers could have allowed unexpected fields to change if exposed as actions. They already required administrator access. Removed unused general mutations and retained operation-specific handlers. Access checks run server-side, including verified identity checks and the private export handler. Inventory updates check the document type and current revision, validate stock, then write product and pricing together. Delivery address edits use the checkout validator and refuse changes after booking. These controls protect staff from stale writes and limit accidental changes.

Evidence in `sanity/lib/auth.ts:99–138`, `sanity/lib/admin-actions.ts:133–154, 279–306, 393–456, 653–702` and `app/api/admin/export/route.ts:17–30`. [Next.js data security](https://nextjs.org/docs/app/guides/data-security)

**AE-03 · Private costs and checkout data · Protected in the modified paths**

Product costs and target margins use server-side documents with dotted IDs, separate from the published product. Customer offers return only the price and cut. The private checkout snapshot feeds order costs. The gateway receives limited metadata. The order handler verifies payment before recording cost per item. Public storefront responses, shipment payloads and automated recommendations should never include the private cost sheet. Keep the Sanity write token only on the server. Restrict Sanity project roles to trusted operators and verify that anonymous reads cannot access any legacy customer or order documents, particularly old root-level IDs. Restrict any previous exports containing sensitive data.

Evidence in `sanity/lib/client.ts:1`, `lib/commerce/costs.ts:15–39`, `lib/commerce/pricing.ts:111–129`, `lib/payments/paystack.ts:87–120`, `lib/payments/paystack-validation.ts:99–135`, `lib/payments/paystack-order.ts:132–158` and `lib/commerce/report.ts:9–26`. [Sanity IDs and paths](https://www.sanity.io/docs/content-lake/ids) and [Paystack transaction verification](https://paystack.com/docs/payments/verify-payments/)

**AE-04 · Deployment credentials · Check on host**

The local production build displayed Clerk’s development-key notice. The live host may have different settings. Before release, check the hosting dashboard for the correct production instance of Clerk, matching domain, public key and private key. Redeploy after updating any public build-time settings. Confirm the allowed origins, Sanity dataset and token permissions, Paystack environment, public URL and webhook destinations. Never paste secrets into an issue or chat.

Studio displayed its sign-in screen at `http://localhost:3000/studio`. A temporary port was correctly denied by Sanity. Verify the exact public Studio origin in your project’s API settings. Only grant authenticated CORS access to an origin you control. See [Sanity’s CORS guide](https://www.sanity.io/docs/content-lake/cors) and [Clerk production setup](https://clerk.com/docs/guides/development/deployment/production)

## Medium priority

**AE-05 · Upload and error handling · Hardened**

The photo handler checks size, allowed type and matching file signatures before upload. This is a first pass. It does not provide full content scanning. Keep uploads restricted to trusted operators. Validation feedback maps known input errors to safe messages and hides unexpected provider details. On a timeout, check the actual saved state before retrying. A lost response can occur after a successful write.

Evidence in `sanity/lib/admin-actions.ts:40–56, 538–540, 591–604`, `lib/commerce/action-feedback.ts:1–54` and `components/admin/ActionForm.tsx:18–87`.

**AE-06 · Browser protections and indexing · Hardened**

Added content-type, referrer, framing, object, base URI and permissions restrictions. The embedded Studio has a separate framing requirement and is excluded from the storefront framing policy. This is a partial CSP. Test any stricter script policy on staging with Clerk and Studio before enforcement. Private routes also have no-index headers. Authentication and authorization are still required independently. Evidence in `next.config.ts:3–38`.

## Release checks

1. Run `npm ci`, `npm run typegen`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` against staging configuration.
2. With the staging owner, save a draft twice, open two tabs and try a stale save, and verify the stored selling price and margin on reload. Repeat with a ready-stock listing. Check that a signed-out visitor and a tailor cannot access private reports.
3. Use Paystack test mode and a separate dataset. Check the charged total and confirm one inventory debit and one order per successful payment. Check gross profit and download the workbook. Keep costs absent from public responses.
4. In production monitor failed writes, access denials, webhook retries and unexpected inventory movements. Keep sensitive details out of logs. Periodically review access and investigate anomalous activity in the hosting, Clerk, Sanity and Paystack dashboards.

## Verified locally

The production build generated 33 pages. All 111 automated tests passed with in-memory adapters for external writes. Browser checks tested an isolated inventory form with a simulated failure and retry, prevented duplicate submissions, checked responsive profit tables with sample sales and confirmed access restrictions on the local production server. Signed-out requests to private pages redirected. The private workbook endpoint returned HTTP 401.

Live administrator writes and live payments are outside this verification. The original save error had no production trace attached. If it recurs, capture the time, page, action and safe message, then correlate with server logs. Never include credentials, payment tokens or customer information in a screenshot.
