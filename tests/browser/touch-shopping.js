async (page) => {
  const base = new URL(page.url()).origin
  const browser = page.context().browser()
  const engine = browser.browserType().name()

  const results = []
  for (const [name, width, height] of [
    ["phone", 390, 844],
    ["ipad", 1024, 1366],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
      reducedMotion: "no-preference",
    })
    context.setDefaultNavigationTimeout(60000)
    const probe = await context.newPage()
    const errors = []
    probe.on("pageerror", (error) =>
      errors.push({ url: probe.url(), message: error.message }),
    )
    try {
      if (engine === "chromium")
        await probe.addInitScript(() => {
          window.__jortsDrawCalls = 0
          const draw = WebGL2RenderingContext.prototype.drawElements
          WebGL2RenderingContext.prototype.drawElements = function (...args) {
            window.__jortsDrawCalls++
            return draw.apply(this, args)
          }
        })
      await probe.goto(base, { waitUntil: "domcontentloaded" })
      await probe.bringToFront()
      await probe.waitForFunction(
        () =>
          ["ready", "fallback"].includes(
            document.querySelector(".sf-jorts")?.dataset.sceneState,
          ),
        null,
        { timeout: 30000 },
      )
      await probe.waitForTimeout(1600)
      const state = await probe
        .locator(".sf-jorts")
        .getAttribute("data-scene-state")
      if (engine === "chromium" && state !== "ready")
        throw new Error(`${name}: Chrome did not initialize WebGL`)
      if (state === "ready") {
        const slider = probe.getByRole("slider")
        const start = Number(await slider.getAttribute("aria-valuenow"))
        await probe.getByRole("button", { name: "Turn jorts right" }).tap()
        await probe.waitForTimeout(1200)
        if (
          Math.abs(Number(await slider.getAttribute("aria-valuenow")) - start) <
          20
        )
          throw new Error(`${name}: turn button did not turn jorts`)
        if (engine === "chromium") {
          const cdp = await context.newCDPSession(probe)
          const bounds = await slider.boundingBox()
          const x = bounds.x + bounds.width * 0.4,
            y = bounds.y + Math.min(bounds.height * 0.5, 200)
          const before = Number(await slider.getAttribute("aria-valuenow"))
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y }],
          })
          for (let i = 1; i <= 8; i++)
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x: x + i * 10, y }],
            })
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          })
          await probe.waitForTimeout(100)
          if (
            Math.abs(
              Number(await slider.getAttribute("aria-valuenow")) - before,
            ) < 25
          )
            throw new Error(`${name}: native touch drag did not turn jorts`)
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y }],
          })
          for (let i = 1; i <= 8; i++)
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x, y: y - i * 18 }],
            })
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          })
          await probe.waitForTimeout(450)
          if ((await probe.evaluate(() => scrollY)) < 25)
            throw new Error(`${name}: scene prevented vertical touch scrolling`)
          await probe.evaluate(() => scrollTo(0, 2300))
          await probe.waitForTimeout(900)
          const draws = await probe.evaluate(() => window.__jortsDrawCalls)
          await probe.waitForTimeout(350)
          if (draws !== (await probe.evaluate(() => window.__jortsDrawCalls)))
            throw new Error(`${name}: the offscreen scene is still drawing`)
          await probe.evaluate(() => scrollTo(0, 0))
          await probe
            .locator(".sf-jorts canvas")
            .evaluate((canvas) =>
              canvas
                .getContext("webgl2")
                .getExtension("WEBGL_lose_context")
                .loseContext(),
            )
          await probe.waitForSelector('.sf-jorts[data-scene-state="fallback"]')
          if (!(await probe.locator(".sf-jorts-photo img").isVisible()))
            throw new Error(`${name}: WebGL context loss hid the product photo`)
        }
      }
      await probe.goto(`${base}/shop/products/adire-jort`, {
        waitUntil: "domcontentloaded",
      })
      await probe
        .getByRole("heading", {
          name: "Stone Adire Jorts",
          exact: true,
          level: 1,
        })
        .waitFor()
      await probe.getByLabel("Fit", { exact: true }).selectOption("unisex")
      await probe.getByLabel("Natural waist (in)", { exact: true }).fill("32")
      await probe.getByLabel("Hip / seat (in)", { exact: true }).fill("40")
      await probe.getByLabel("Shorts inseam (in)", { exact: true }).fill("12")
      const info = probe.getByRole("region", { name: "Product information" })
      for (const title of ["Details", "Size & fit", "Shipping & returns"]) {
        const trigger = info.getByRole("button", { name: title, exact: true })
        await trigger.tap()
        if ((await trigger.getAttribute("aria-expanded")) !== "true")
          throw new Error(`${name}: ${title} panel did not open`)
      }
      await info.getByRole("button", { name: "Add to bag", exact: true }).tap()
      const bag = probe.getByRole("dialog")
      await bag.waitFor()
      const text = await bag.innerText()
      if (!["32", "40", "12"].every((value) => text.includes(value)))
        throw new Error(`${name}: measurements did not reach the bag`)
      if (
        await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw new Error(`${name}: bag overflow`)
      await probe.screenshot({
        path: `output/playwright/repair-${engine}-${name}-bag.png`,
      })
      await probe.keyboard.press("Escape")
      await probe.goto(`${base}/shop/products/adire-shirt`, {
        waitUntil: "domcontentloaded",
      })
      await probe.getByRole("radio", { name: "M", exact: true }).check()
      await probe
        .getByRole("region", { name: "Product information" })
        .getByRole("button", { name: "Add size M to bag", exact: true })
        .tap()
      await probe.getByRole("dialog").waitFor()
      if (!/\bM\b/.test(await probe.getByRole("dialog").innerText()))
        throw new Error(`${name}: shirt size did not reach bag`)
      await probe.keyboard.press("Escape")
      const pages = []
      for (const path of [
        "/about",
        "/contact",
        "/faq",
        "/size-guide",
        "/shipping-returns",
        "/privacy",
        "/terms",
        "/wishlist",
      ]) {
        const response = await probe.goto(`${base}${path}`, {
          waitUntil: "domcontentloaded",
        })
        await probe.getByRole("heading", { level: 1 }).waitFor()
        await probe.waitForFunction(() => document.fonts.status === "loaded")
        if (response.status() !== 200)
          throw new Error(`${name}: ${path} returned ${response.status()}`)
        if (
          await probe.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          throw new Error(`${name}: ${path} overflow`)
        pages.push(path)
      }
      if (errors.length) throw new Error(JSON.stringify({ name, errors }))
      results.push({
        engine,
        name,
        scene: state,
        turnControls: state === "ready",
        nativeTouchDrag: engine === "chromium",
        jortsBag: true,
        shirtSize: true,
        pages,
      })
    } catch (error) {
      await probe
        .screenshot({
          path: `output/playwright/repair-${engine}-${name}-shopping-failure.png`,
        })
        .catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
  return results
}
