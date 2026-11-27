# AdirEssence: cloth in motion

## Design direction

The hero centres on the real blue Adire jorts from Sanity. One floating garment,
large condensed type and an orbit of stitched lines make the product the focal
point. The motion should feel like cloth hanging in air: a slow lift, a slight
twist, and a weighted response to the visitor's hand.

The existing palette stays: forest `#18583d`, orange `#f2723f`, white `#fafbf8`,
ink `#14251c`, with the existing light green and dark forest theme equivalents.
Barlow Condensed carries the display type; DM Sans carries the controls and copy.
Desktop pairs left-aligned type and copy with the jorts on the right. Mobile puts
the garment between the headline and the call to action, with touch controls.

The distinguishing element is the garment, rather than a collection of floating
decorations. An original resist-dye A mark replaces the generic flower in the
brand lockup. A short desktop scroll chapter changes the headline and rotates the
garment. Mobile keeps native vertical scrolling. A moving pattern ribbon,
typographic reveals and photo parallax extend the motion into the collection.
Shopping, size selection and checkout remain directly usable.

## References and implementation sources

- [Palmo](https://www.palmo.co.in/): expressive typography, a floating product,
  rolling hover labels and product-led transitions.
- [Field to Still](https://brocksbushes.moonshiners.co.uk/): scroll choreography.
- [Official GreenSock skills](https://github.com/greensock/gsap-skills): core,
  React, timelines, ScrollTrigger, performance, plugins and utilities.
- [Three.js skills](https://github.com/CloudAI-X/threejs-skills): fundamentals,
  geometry, materials, textures, animation, interaction, lighting and performance.
- [Vercel AI SDK skill](https://github.com/vercel-labs/open-agents/tree/main/.agents/skills/ai-sdk):
  current API patterns, streaming and typed agent messages.
- [Three.js responsive rendering](https://threejs.org/manual/pages/responsive.html)
  and [cleanup](https://threejs.org/manual/pages/cleanup.html).
- [GSAP React](https://gsap.com/resources/React/),
  [matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia/) and
  [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/).
- [Groq provider](https://ai-sdk.dev/providers/ai-sdk-providers/groq) and
  [Groq model list](https://console.groq.com/docs/models).

## Product imagery

The current jorts record has one transparent front image. The default treatment
is a sculpted photo cutout in a real Three.js scene, not a scan of the garment.
Turning it shows a stylized reverse of the same photograph. It must not be
described as an accurate photographic 360-degree product view. A second product
photo, when supplied, can texture its reverse side.

## Groq configuration

The shopping assistant and admin insights use the same server-only provider.
The API key belongs in `.env` or `.env.local`, never in a `NEXT_PUBLIC_` variable.
The default model is `openai/gpt-oss-120b` on Groq; it supports tool calling and
can be changed using `GROQ_MODEL`. The existing AI SDK major version is retained.

```dotenv
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

Restart the Next.js server after changing environment values. Product search
uses Sanity; order tools retain the existing Clerk authentication boundaries.
An absent API key returns a friendly unavailable response instead of a provider
exception. Groq requests can only be verified against the live service once a
valid key is supplied.

## Acceptance checks

- Only jorts appear in the hero, using the Sanity record and its product link.
- Desktop cursor movement visibly tilts the garment. Drag, keyboard controls and
  the turn button rotate it. Touch dragging preserves vertical page scrolling.
- The garment floats by default; a pause control stops automatic motion.
- Reduced motion starts static. Explicit user interaction remains available.
- The scene pauses outside the viewport and in hidden tabs, caps pixel density,
  and disposes geometry, textures, listeners and rendering on unmount.
- A static product image remains visible while WebGL loads or if it is missing.
- Desktop and mobile layouts, both themes, navigation, product selection and
  the bag remain functional. No horizontal viewport overflow.
- TypeScript, the existing checkout tests, the production build and relevant
  browser checks pass.

## Verification results

- Production build and standalone TypeScript check passed.
- All 20 existing checkout/payment/sizing tests passed. Four Groq contract tests
  passed: missing credentials, a complete product-tool round trip, streaming,
  and safe provider errors. These use a mock transport and no live API key.
- Real browser checks passed at 320, 375, 390, 768, 1024 and 1440 pixels in both
  themes. The primary call to action also fits the short 1280 × 720 layout.
- Cursor tilt, horizontal mouse dragging, keyboard turning/reset, rotation
  buttons, and rendered-pixel pause/resume were verified. The desktop scroll
  chapter visibly appears and product hover controls respond.
- Touch emulation verified horizontal dragging, native vertical swiping, and
  the mobile 1.5 drawing pixel ratio cap. WebGL draw calls stop offscreen.
- Reduced motion starts static, removes the pinned chapter and keeps manual
  controls usable. Explicit play enables the floating animation.
- Both initial WebGL unavailability and context loss retain the actual product
  photo. The jorts link reaches the correct product, and waist 32, hip 40 and
  shorts inseam 12 persist in the bag. Anonymous AI endpoints still return 401.
- Final preview captures are in the ignored `output/playwright/` directory.
