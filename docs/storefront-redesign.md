# AdirEssence storefront implementation

## Brief and visual decisions

Preserve the existing Next.js / Sanity / Clerk / Paystack application and the shop's featured products, category navigation, search, filters, cart, and checkout. Redesign the public experience as one clothing storefront, including mobile, light mode, and dark mode.

References reviewed in a real browser:

- [Palmo](https://www.palmo.co.in/): oversized condensed type, a central floating product, quiet navigation, organic motifs, and staggered rolling letters on hover.
- [Cecilie Bahnsen product page](https://ceciliebahnsen.com/products/3-26rtw11015-cbfellen-top-floratini-matelasse-white): large portrait gallery, quieter product typography, size selection, wishlist, and collapsible information panels.
- [Brocksbushes](https://brocksbushes.moonshiners.co.uk/): product-led composition, large type, and scroll-driven storytelling. Adapt the motion rather than importing its 3D models or alcohol imagery.

### Tokens

- Paper: `#fafbf8`; ink: `#14251c`; green: `#18583d`; orange: `#f2723f`; neutral image surface: `#edf0e9`.
- Dark surfaces use near-black, legible white text, a softer green, and the same orange. Product image colors remain unchanged.
- Barlow Condensed ExtraBold is reserved for expressive marketing headings and the wordmark. DM Sans is used for readable navigation, body text, prices, and product information. Both are self-hosted with their OFL licenses.
- A wide, airy layout supports the photographic product cutouts. Collection cards use consistent portrait proportions; product information remains visually quiet. Border and color describe controls and selected states.

### Layout

```text
Home:     shared header / oversized headline + floating Sanity garment
          featured clothing / category collection / brand story / shared footer
Shop:     shared header / featured collection / categories
          search + filters | product grid / shared footer
Product:  breadcrumb / large gallery | sticky product information
          thumbnails + zoom           sizes, purchase, information panels
          related products / shared footer
Mobile:   compact header / stacked hero and product information
          swipeable category strip / filter drawer / touch-sized controls
```

The expressive moment belongs to the homepage hero. Product and checkout screens prioritize choosing, reading, and purchasing. Do not add decorative counters, invented reviews, false scarcity, fabricated fabric claims, free shipping promises, or unconfirmed return windows.

## Motion and accessibility

The official GreenSock `gsap-react`, `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, and `gsap-performance` skills are saved in `skills/` for reuse. Also follow the existing frontend design and responsive Tailwind skills.

- Use `useGSAP`, scoped refs, timelines, and context-safe event callbacks. Revert contexts, media queries, and listeners on navigation.
- Animate transforms and opacity. Use `gsap.quickTo` for fine-pointer movement. Restrict parallax to desktop with a fine pointer.
- Use `gsap.matchMedia` for responsive behavior and `prefers-reduced-motion`. Content is visible before JavaScript; motion must never gate reading or purchasing.
- Reproduce the reference's rolling letter hover with an accessible text label and decorative duplicate characters hidden from assistive technology. Keyboard focus receives the same interaction.
- Keep native page scrolling. Provide keyboard navigation, focus indicators, semantic headings, properly labeled fields, and dialogs with focus management.

Primary documentation consulted:

- https://gsap.com/resources/React/
- https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/
- https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- https://github.com/greensock/gsap-skills
- https://nextjs.org/docs/app/api-reference/functions/generate-metadata
- https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap

## Sanity and commerce

Reuse live Sanity images. Extend product fields for product information, size and fit, care, shipping/returns overrides, available letter sizes, and SEO. Preserve published documents and existing fields. Editors can set image crops/hotspots and alternative text in Studio.

Retain the existing category sizing modes: letter sizes for tops; natural waist, hip, and the appropriate length for trousers, shorts, and skirts. Size availability is checked again on the server before payment. Selected sizes and measurements continue through cart, checkout, and order snapshots.

Add structured storefront editorial content and customer-care page sections in Studio. Shipping and returns copy must use the merchant's actual terms. Until those are supplied, show factual checkout guidance and an available contact channel rather than inventing policy.

The current dataset contains furniture sample products and inherited furniture descriptions/materials on several renamed Adire products. Homepage fallback selection prioritizes Adire-named products. Source records need editorial review in Studio; this redesign does not overwrite business data automatically.

## SEO and acceptance checks

- Unique page and product metadata, canonical URLs, social previews, product and organization structured data, sitemap, and robots rules.
- About, contact, FAQ, size guide, and shipping/returns destinations use the same public shell.
- Verify desktop and mobile, both themes, keyboard controls, reduced motion, product gallery/zoom, letter sizes and measurements, wishlist persistence, cart behavior, and search/filter URLs.
- Run TypeScript, the existing payment/sizing tests, Sanity schema extraction/type generation, and a production build. Record any unrelated baseline failures separately.

## Verification results — 2026-11-26

- Sanity schema extraction and query type generation completed successfully.
- TypeScript and the optimized Next.js production build passed.
- All 20 payment/sizing tests passed, including unavailable letter sizes and legacy size-range compatibility. The test command was updated for the installed Node.js version.
- Browser checks passed at 320, 375, 390, 768, 1024 and 1440 pixels without horizontal overflow. Both themes, loaded hero images, GSAP letter hovers and reduced-motion visibility were verified.
- Product checks verified compulsory shirt sizes, size preservation in the bag, gallery zoom, multi-image thumbnails and arrow keys, mobile trouser measurements in the bag, and the correct shorts/skirt length labels.
- Saved pieces survived a full reload. Shop search returned the seven actual Adire pieces; ascending prices and the mobile shirt filter were verified. Mobile navigation reached the about page.
- Final checks confirmed that inherited furniture dimensions are withheld, accessory purchases open the bag, its accessible description is present, and Continue shopping closes it. Anonymous checkout still redirects to authentication (HTTP 307).
- About, contact, FAQ, size guide, shipping/returns, privacy, terms, robots, sitemap and social-image routes returned HTTP 200. The sitemap includes product URLs and robots excludes private routes.
- The temporary preview origin `http://localhost:3100` is not registered in the project's Sanity CORS settings, so the live-update stream reports CORS errors there. Server content and CDN images work. Register each intended development/deployment origin in Sanity for live updates.

Screenshots and reproducible browser checks are in the ignored `output/playwright/` directory. Payment validation was checked with the existing tests; an authenticated checkout session is needed to exercise a complete Paystack transaction.
