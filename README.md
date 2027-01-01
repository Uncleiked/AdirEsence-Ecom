# AdirEssence

A Next.js storefront for Adire clothing, with Sanity content, GSAP motion, Clerk accounts and Paystack checkout.

## Run locally

Use Node.js 24 or at least 22.21. Install from the lockfile and run the development server.

```powershell
npm.cmd ci
npm.cmd run dev
```

Configure the environment names in [.env.example](.env.example). Existing working `.env` files can be used directly. Localhost needs Clerk development keys. Keep secret keys in local environment files or your deployment provider.

For a connection-reset install failure, retry the locked install with fewer parallel downloads:

```powershell
npm.cmd ci --prefer-offline --maxsockets=5 --fetch-retries=5
```

## Operating the store

Review the [launch checklist](docs/launch-checklist.md) for shirt photos, counts, corsets and deployment. Start with the [store handbook](docs/store-handbook.md). Use `/admin` for products, colour balances, costing, orders, dispatch and team access. Use `/studio` for the homepage, catalogue, photographs, category slugs, product facts, care, policies, search previews and site settings.

- [Google and AI search setup, 30,000 planning questions and visitor reporting](docs/search-visibility.md)
- [Security review and deployment checks](security_best_practices_report.md)
- [Set up a style and price each cut](docs/colour-and-pattern-customization.md)
- [Sizes, fit and height by category](docs/garment-sizing-architecture.md)
- [Payment, privacy and operational checks](docs/commerce-operations.md)
- [Set up Shipbubble, manual riders and delivery payments after packing](docs/dispatch-delivery.md)
- [Legacy delivery playbook](docs/delivery-playbook.md) and [Terminal Africa setup](docs/terminal-africa-setup.md)

## Public pages

Home, `/adire`, `/shop`, product pages, `/about`, `/contact`, `/size-guide`, `/faq`, `/shipping-returns`, `/privacy`, `/terms`, and device-local `/wishlist`. Account and payment routes retain their existing authentication and checkout behavior.

Sanity provides responsive product images. WebGL textures use a cached image endpoint on the storefront's own origin. Body and display fonts are self-hosted, with their licenses in `public/fonts/`.

## Validation

```powershell
npm.cmd run typegen
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd audit --omit=dev
npm.cmd run build
```

The design decisions, references and acceptance criteria are documented in [docs/storefront-redesign.md](docs/storefront-redesign.md). Official GreenSock skills are saved in `skills/gsap-*` for future reuse.

AI request compatibility, mobile/iPad motion fixes, and repeatable browser checks are documented in [docs/device-and-ai-fixes.md](docs/device-and-ai-fixes.md).

## Floating jorts and Groq

The homepage features the Sanity jorts as a floating Three.js photo sculpture.
Move the mouse to tilt, drag sideways to rotate, or use the turn buttons. When
the scene has keyboard focus, left/right arrows turn it and Home resets it.
Automatic floating can be paused. Reduced motion starts static; mobile keeps
native vertical scrolling and supports horizontal touch dragging.

The new resist-dye A logo is shared by the header, footer and favicon. Official
GSAP skills and the relevant Three.js skills are available in `skills/`.
Implementation notes and the single-photo reverse-view limitation are in
[docs/motion-and-groq.md](docs/motion-and-groq.md).

The shopping assistant and admin insights now use **Groq**. Add these to your
existing `.env` (or `.env.local`), then restart `npm.cmd run dev`:

```dotenv
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Get the key from [Groq Console](https://console.groq.com/keys). The model is
optional and can be changed to another Groq model with tool-calling support.
Keep the key server-only. Google AI credentials are no longer used. Shopping
chat and order access retain their existing sign-in requirements.
