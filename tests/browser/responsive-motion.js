async (page) => {
  const base = new URL(page.url()).origin
  const browser = page.context().browser()
  const engine = browser.browserType().name()
  const profiles = [
    ["small-phone", 320, 720, true],
    ["phone", 390, 844, true],
    ["ipad-mini", 768, 1024, true],
    ["ipad-11", 834, 1194, true],
    ["ipad-pro-portrait", 1024, 1366, true],
    ["ipad-pro-landscape", 1366, 1024, true],
    ["ipad-landscape", 1180, 820, true],
    ["phone-landscape", 844, 390, true],
    ["short-desktop", 1280, 720, false],
    ["desktop", 1440, 1000, false],
  ]
  const results = []
  for (const [name, width, height, touch] of profiles) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 2 : 1,
      reducedMotion: "no-preference",
    })
    const testPage = await context.newPage()
    const errors = []
    testPage.on("pageerror", (error) => errors.push(error.message))
    try {
      await testPage.goto(base, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      })
      await testPage.bringToFront()
      await testPage
        .getByRole("button", { name: "Pause motion", exact: true })
        .waitFor({ timeout: 30000 })
      await testPage.waitForFunction(() => document.fonts.status === "loaded")
      await testPage.waitForFunction(
        () =>
          ["ready", "fallback"].includes(
            document.querySelector(".sf-jorts")?.dataset.sceneState,
          ),
        null,
        { timeout: 30000 },
      )
      await testPage.waitForTimeout(1800)
      await testPage.waitForFunction(
        () => {
          const title = document.querySelector(".sf-hero-line > span")
          return (
            title &&
            Math.abs(new DOMMatrix(getComputedStyle(title).transform).m42) < 1
          )
        },
        null,
        { timeout: 10000 },
      )
      const measures = await testPage.evaluate(() => {
        const box = (selector) => {
          const r = document.querySelector(selector).getBoundingClientRect()
          return {
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            right: r.right,
            bottom: r.bottom,
          }
        }
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          state: document.querySelector(".sf-jorts").dataset.sceneState,
          cta: box(".sf-hero-actions .sf-button"),
          controls: box(".sf-jorts-controls"),
          hero: box(".sf-hero"),
          art: box(".sf-hero-art"),
          title: box(".sf-hero-title"),
          pinned: document.querySelectorAll(".pin-spacer").length,
        }
      })
      if (measures.overflow) throw new Error(`${name}: horizontal overflow`)
      const titleVisible = await testPage
        .locator(".sf-hero-line > span")
        .first()
        .evaluate(
          (el) =>
            Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42) < 1,
        )
      if (!titleVisible)
        throw new Error(`${name}: intro did not reveal the heading`)
      if (touch && measures.pinned)
        throw new Error(`${name}: touch viewport must not pin the desktop hero`)
      const a = measures.cta,
        b = measures.controls
      if (
        Math.min(a.right, b.right) - Math.max(a.x, b.x) > 5 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 5
      )
        throw new Error(`${name}: purchase and motion controls overlap`)
      if (b.bottom > measures.hero.bottom + 2)
        throw new Error(`${name}: hero clips the motion controls`)
      if (
        name === "ipad-pro-portrait" ||
        name === "phone" ||
        name === "desktop"
      )
        await testPage.screenshot({
          path: `output/playwright/repair-${engine}-${name}.png`,
          fullPage: false,
        })
      const orbit = testPage.locator(".sf-hero-orbit-scroll")
      const before = await orbit.evaluate(
        (el) => getComputedStyle(el).transform,
      )
      await testPage.evaluate(() => scrollTo(0, 180))
      await testPage.waitForTimeout(750)
      const after = await orbit.evaluate((el) => getComputedStyle(el).transform)
      if (touch && before === after)
        throw new Error(`${name}: mobile parallax did not advance`)
      if (name === "phone" || name === "ipad-pro-portrait") {
        await testPage.locator(".sf-values").scrollIntoViewIfNeeded()
        await testPage.waitForTimeout(350)
        const ribbon = testPage.locator(".sf-values-track")
        const start = await ribbon.evaluate(
          (el) => getComputedStyle(el).transform,
        )
        await testPage.waitForTimeout(450)
        if (
          start ===
          (await ribbon.evaluate((el) => getComputedStyle(el).transform))
        )
          throw new Error(`${name}: ribbon is stationary`)
        const ribbonBox = await testPage.locator(".sf-values").boundingBox()
        await testPage.touchscreen.tap(
          ribbonBox.x + 80,
          ribbonBox.y + Math.min(20, ribbonBox.height / 2),
        )
        const tapped = await ribbon.evaluate(
          (el) => getComputedStyle(el).transform,
        )
        await testPage.waitForTimeout(450)
        if (
          tapped ===
          (await ribbon.evaluate((el) => getComputedStyle(el).transform))
        )
          throw new Error(`${name}: touch left the ribbon paused`)
      }
      if (errors.length)
        throw new Error(JSON.stringify({ profile: name, errors }))
      results.push({
        name,
        width,
        height,
        engine,
        state: measures.state,
        overflow: false,
        parallax: before !== after,
        pinned: measures.pinned,
      })
    } catch (error) {
      await testPage
        .screenshot({
          path: `output/playwright/repair-${engine}-${name}-failure.png`,
        })
        .catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
  return results
}
