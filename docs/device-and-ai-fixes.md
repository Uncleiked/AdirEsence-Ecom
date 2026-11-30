# AI and device compatibility

## Shopping assistant

The chat endpoint previously accepted only `{messages}`. AI SDK's default browser
transport also sends `id`, `trigger`, and sometimes `messageId`; the strict schema
rejected these legitimate requests with HTTP 400 before Groq was called.

The endpoint now accepts that SDK envelope while retaining sign-in, request size,
message count, and rate limits. Provider errors return safe customer messages with
retry, sign-in, or new-conversation actions. Product search uses the server Sanity
client and normalizes "jorts" to match the existing "Adire Jort" product name.

The existing local Groq credentials were verified with a live model request. A
second live check used `DefaultChatTransport`, the corrected handler, and the
actual shopping agent: Groq called the catalog tool, queried published Sanity
products, and returned `/shop/products/adire-jort`. That diagnostic injected a
test identity into the handler and accessed only the public catalog; it did not
exercise a customer's Clerk session or place an order. Normal browser chat still
requires sign-in. No secret values were changed or saved in these notes.

## Touch, motion, and layout

- The shop's featured carousel now uses Embla with 4.5-second autoplay, looping,
  swipe navigation, previous/next controls, and pause/resume. Playback resumes
  after touch interaction and viewport rotation.
- The moving ribbon and carousel pause offscreen, in hidden documents, during
  deliberate pointer interaction, mouse hover, or keyboard focus. Touch-generated
  compatibility hover events no longer leave motion stuck.
- The hero uses an unpinned scroll/parallax sequence on touch devices and smaller
  screens. Full desktop pinning requires a fine pointer, width of at least 1200px,
  and height of at least 760px. Product/category photography has scroll parallax.
- Heading reveals animate a mask on the existing element, preserving React's
  server markup while streamed sections hydrate.
- Tablet columns and phone stacking give the title, product, CTA, and controls
  their own space. The Three.js camera fits narrow portrait viewports.
- A shared Play/Pause preference controls the storefront's GSAP effects and
  carousel. It follows the system Reduce Motion setting initially; an explicit
  Play choice enables motion and persists across navigation/reloads.
- Browsers without WebGL retain the real product photo with GSAP floating motion
  and accessible Play/Pause. Native vertical scrolling remains available over
  the 3D scene, while horizontal drags turn it.
- Chat uses a modal sheet with focus management, safe-area padding, and the visual
  viewport height/offset for the software keyboard. Opening it preserves the
  storefront width.

## Sanity images and live updates

WebGL texture sampling requires appropriate image CORS headers. Preview and LAN
origins can be rejected even while an ordinary product image displays. The hero
now loads `/api/product-texture/[asset]` from the site's own origin. This endpoint
allows only immutable Sanity image filenames in the configured project/dataset,
validates any crop, bounds output dimensions, preserves transparency, and caches
the result. It cannot fetch arbitrary external URLs.

Sanity Live also rejects origins missing from its CORS configuration. The client
live subscription now mounts only on configured origins; server content is
revalidated every 60 seconds so LAN/preview pages still refresh. Live subscriptions
no longer force a refresh during hydration or every time a tablet regains focus.

`NEXT_PUBLIC_SANITY_LIVE_ORIGINS` is an optional comma-separated list of origins
already approved in Sanity. It defaults to `NEXT_PUBLIC_BASE_URL` (then
`http://localhost:3000`). Rebuild after changing public environment variables.
To enable live events on a new deployed origin, approve that origin in Sanity and
include it in this setting. Server-refreshed shopping works without doing so.

## Repeatable validation

```powershell
npm.cmd run test:ai
npm.cmd run test:security
npm.cmd run test:storefront
npm.cmd run build
npm.cmd run start -- --hostname localhost --port 3100
```

The unit suites cover SDK metadata and regeneration, streamed Groq tool calls,
request validation, configuration/provider errors, payment protections, and the
texture/live-origin boundaries. They do not require real API credentials.

Validation completed on 27 November 2026: production build and TypeScript checks
passed, with 8 AI tests, 20 payment/sizing tests, and 5 texture/origin tests passing.
All five browser flows below passed in both Chrome and WebKit, including all ten
responsive profiles in each engine. Chrome also verified native finger swipes,
offscreen GPU pause, and recovery to the product photo after forced context loss.

`tests/browser/` contains Playwright CLI function expressions. They use the
control tab's origin and isolated browser contexts. Start on the production
preview, then run each file with the CLI:

```powershell
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa open http://localhost:3100 --browser=chrome
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa run-code --filename=tests/browser/responsive-motion.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa run-code --filename=tests/browser/carousel-chat.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa run-code --filename=tests/browser/touch-shopping.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa run-code --filename=tests/browser/motion-preference.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa run-code --filename=tests/browser/motion-fallback.js
npx.cmd --yes --package @playwright/cli playwright-cli -s=adir-qa close
```

Repeat in a separate named session with `--browser=webkit` to check Safari's
engine. Install WebKit through Playwright first if it is unavailable. A successful
CLI run prints `### Result`; inspect for `### Error` because the CLI may still
exit with code 0 on assertion failures. Keep the files as function expressions
without a final semicolon, as required by `run-code`.

The responsive matrix covers 320x720, 390x844, 768x1024, 834x1194,
1024x1366, 1366x1024, 1180x820, 844x390, 1280x720, and 1440x1000.
Separate flows cover touch controls, autoplay after rotation/tapping, saved
motion preferences, keyboard-sized chat viewports, jorts measurements and shirt
sizes in the bag, product panels, and public information pages. Native touch
drag/vertical-scroll gestures are exercised through Chrome's device protocol.
WebKit checks use native touch taps and the turn controls.

Screenshots and diagnostic output go into ignored `output/playwright/`. These are
desktop browser engines with device emulation; physical iPhone/iPad hardware and
live payments are outside this automated test run.
