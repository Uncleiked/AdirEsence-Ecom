# AdirEssence

A Next.js storefront for Adire clothing, with Sanity content, GSAP motion, Clerk accounts and Paystack checkout.

## Run locally

Use Node.js 22.18+ or 24+, then run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Configure the environment names in [.env.example](.env.example). Existing working `.env` files can be used directly. Localhost needs Clerk development keys. Keep secret keys in local environment files or your deployment provider.

For a connection-reset install failure, retry the locked install with fewer parallel downloads:

```powershell
npm.cmd ci --prefer-offline --maxsockets=5 --fetch-retries=5
```

## Edit the storefront in Sanity

Open `/studio` and use these sections:

- **Storefront & Homepage:** hero products, heading, featured pieces and brand story.
- **Products & Sizing:** gallery crops and alt text; product facts; available letter sizes; fit notes; care; delivery and returns overrides; linked colourways; SEO.
- **Categories & Size Modes:** choose letter sizes for tops or the correct measurement form for trousers, shorts/jorts and skirts.
- **Customer Care & Policies:** publish shipping/returns, FAQ, sizing, privacy and terms sections and search descriptions.
- **Site Settings:** contact channels, social links, announcement and shipping rates.

Existing product documents remain compatible. New shirt/top products start with S, M, L and XL; existing documents without a size list keep their previous range. Checkout verifies size availability using Sanity before payment. Measurements and sizes continue into the order record.

The dataset currently includes furniture samples and inherited furniture descriptions/attributes on some renamed Adire products. Review those records in Studio, including prices and shipping rates. The homepage prioritizes Adire-named products, and known inherited furniture descriptions are withheld on Adire product pages.

## Public pages

Home, `/shop`, product pages, `/about`, `/contact`, `/size-guide`, `/faq`, `/shipping-returns`, `/privacy`, `/terms`, and device-local `/wishlist`. Account and payment routes retain their existing authentication and checkout behavior.

Sanity is used directly for responsive image delivery. Body and display fonts are self-hosted, with their licenses in `public/fonts/`.

## Validation

```powershell
npm.cmd run typecheck
npm.cmd run test:security
npm.cmd run typegen
npm.cmd run build
```

The design decisions, references and acceptance criteria are documented in [docs/storefront-redesign.md](docs/storefront-redesign.md). Official GreenSock skills are saved in `skills/gsap-*` for future reuse.
