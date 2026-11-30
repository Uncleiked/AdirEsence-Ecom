async (page) => {
  const base = new URL(page.url()).origin
  const only = new URL(page.url()).searchParams.get("qaProfile")
  const browser = page.context().browser()
  const engine = browser.browserType().name()
  const profiles = [
    ["phone", 390, 844, true],
    ["small-phone", 320, 720, true],
    ["ipad-mini", 768, 1024, true],
    ["ipad-pro", 1024, 1366, true],
    ["ipad-landscape", 1366, 1024, true],
    ["phone-landscape", 844, 390, true],
    ["desktop", 1440, 1000, false],
  ].filter((p) => !only || only.split(",").includes(p[0]))
  const results = []
  const assert = (value, message) => {
    if (!value) throw new Error(message)
  }
  const stats = async (probe) =>
    probe
      .locator(
        '.sf-gallery-main .sf-garment-preview[data-preview-state="ready"] canvas',
      )
      .evaluate((canvas) => {
        const pixels = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height).data
        let white = 0,
          transparent = 0,
          red = 0,
          dark = 0,
          hash = 2166136261
        for (let i = 0; i < pixels.length; i += 64) {
          const [r, g, b, a] = pixels.subarray(i, i + 4)
          if (a < 5) transparent++
          if (
            a > 240 &&
            Math.min(r, g, b) > 210 &&
            Math.max(r, g, b) - Math.min(r, g, b) < 25
          )
            white++
          if (a > 128 && r > g * 1.8 && r > b * 1.5) red++
          if (a > 128 && Math.max(r, g, b) < 70) dark++
          hash = Math.imul(hash ^ r, 16777619)
          hash = Math.imul(hash ^ g, 16777619)
          hash = Math.imul(hash ^ b, 16777619)
        }
        return {
          white,
          transparent,
          red,
          dark,
          hash: hash >>> 0,
          width: canvas.width,
          height: canvas.height,
        }
      })
  const ready = async (probe) => {
    await probe
      .locator(
        '.sf-gallery-main .sf-garment-preview[data-preview-state="ready"]',
      )
      .waitFor({ timeout: 30000 })
  }
  const fit = async (probe) => {
    await probe.getByLabel("Fit", { exact: true }).selectOption("unisex")
    await probe.getByLabel("Natural waist (in)", { exact: true }).fill("32")
    await probe.getByLabel("Hip / seat (in)", { exact: true }).fill("40")
    await probe.getByLabel("Shorts inseam (in)", { exact: true }).fill("12")
  }
  for (const [name, width, height, touch] of profiles) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: touch,
      hasTouch: touch,
      deviceScaleFactor: touch ? 2 : 1,
      reducedMotion: "no-preference",
    })
    const probe = await context.newPage()
    const errors = []
    const accountDownloads = []
    probe.on("requestfailed", (request) => {
      if (request.url().includes(".clerk.accounts.dev/npm/"))
        accountDownloads.push({
          file: new URL(request.url()).pathname,
          error: request.failure()?.errorText,
        })
    })
    probe.on("response", (response) => {
      if (
        response.url().includes(".clerk.accounts.dev/npm/") &&
        response.status() >= 400
      )
        accountDownloads.push({
          file: new URL(response.url()).pathname,
          status: response.status(),
        })
    })
    probe.on("pageerror", (error) =>
      errors.push({ url: probe.url(), message: error.message }),
    )
    try {
      await probe.goto(`${base}/shop`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      })
      await probe.bringToFront()
      await probe.locator(".sf-product-card").first().waitFor()
      await probe.waitForFunction(() => document.fonts.status === "loaded")
      // WebKit updates the root scroll range after Embla's initial layout.
      await probe.waitForFunction(
        () => document.documentElement.scrollWidth <= innerWidth,
        null,
        { timeout: 5000 },
      )
      await probe
        .getByRole("button", { name: "Pause featured carousel", exact: true })
        .waitFor()
      const documentToken = await probe.evaluate(
        () => (window.__catalogCheckDocument = crypto.randomUUID()),
      )
      assert(
        (await probe.locator(".sf-product-card").count()) === 14,
        `${name}: expected 14 clothing pieces`,
      )
      const names = await probe
        .locator(".sf-card-description h3")
        .allTextContents()
      assert(
        !names.some((value) =>
          /\b(sofa|chair|lamp|table|wardrobe|shelving)\b/i.test(value),
        ),
        `${name}: furniture remains in catalogue`,
      )
      const frames = await probe
        .locator(".sf-card-media")
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const r = node.getBoundingClientRect()
            return { width: r.width, height: r.height }
          }),
        )
      assert(
        frames.every((r) => Math.abs(r.width - r.height) < 2),
        `${name}: inconsistent product frames`,
      )
      const crops = await probe
        .locator(".sf-card-image-main img")
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src")))
      assert(
        crops.every((src) => src.includes("rect=")),
        `${name}: uncropped product leaves excess transparent padding`,
      )
      const featuredCrops = await probe
        .locator(".sf-featured-photo img")
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src")))
      assert(
        featuredCrops.length > 0 &&
          featuredCrops.every((src) => src.includes("rect=")),
        `${name}: carousel images lost garment framing`,
      )
      assert(
        !(await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )),
        `${name}: shop overflows`,
      )
      if (name === "desktop") {
        await probe.locator(".sf-products-layout").scrollIntoViewIfNeeded()
        await probe.waitForTimeout(600)
        await probe.screenshot({
          path: `output/playwright/fabric-${engine}-catalog.png`,
        })
      }
      for (const [category, count] of [
        ["gowns", 5],
        ["corsets", 2],
      ]) {
        await probe
          .locator(`.sf-category-chip[href="/shop?category=${category}"]`)
          .click()
        await probe.waitForFunction(
          (expected) =>
            document.querySelectorAll(".sf-product-card").length === expected,
          count,
        )
        assert(
          !/₦\s*0\b/.test(
            await probe
              .locator(".sf-card-description")
              .allInnerTexts()
              .then((v) => v.join(" ")),
          ),
          `${name}: unpriced design looks free`,
        )
      }
      await probe.locator('.sf-category-chip[href="/shop"]').click()
      await probe
        .locator('.sf-card-media-link[href="/shop/products/adire-jort"]')
        .click()
      assert(
        (await probe.evaluate(() => window.__catalogCheckDocument)) ===
          documentToken,
        `${name}: category/product links reloaded the document`,
      )
      await probe
        .getByRole("heading", {
          level: 1,
          name: "Stone Adire Jorts",
          exact: true,
        })
        .waitFor({ timeout: 60000 })
      await probe.getByRole("radio", { name: /^Black/ }).click()
      await ready(probe)
      const black = await stats(probe)
      assert(
        black.dark > 100 && black.white > 100 && black.transparent > 100,
        `${name}: black dye, white fabric or alpha failed`,
      )
      await probe.getByRole("radio", { name: /^Red/ }).click()
      await ready(probe)
      const red = await stats(probe)
      assert(
        red.red > 100 && red.white > 100 && red.transparent > 100,
        `${name}: red/white preview failed`,
      )
      assert(
        black.hash !== red.hash,
        `${name}: dye change did not update the photograph`,
      )
      await probe.getByRole("radio", { name: /^Red/ }).click()
      await ready(probe)
      for (const color of ["Yellow", "Brown"]) {
        await probe
          .getByRole("radio", { name: new RegExp(`^${color}`) })
          .click()
        await ready(probe)
      }
      await probe.getByRole("radio", { name: /^Red/ }).focus()
      await probe.keyboard.press("ArrowRight")
      await ready(probe)
      assert(
        (await probe
          .getByRole("radio", { name: /^Yellow/ })
          .getAttribute("aria-checked")) === "true",
        `${name}: keyboard colour navigation failed`,
      )
      await probe.getByRole("radio", { name: /^Red/ }).click()
      await ready(probe)
      if (await probe.locator(".sf-pattern-options").count()) {
        const beforePattern = (await stats(probe)).hash
        await probe
          .getByRole("button", { name: "Star lattice", exact: true })
          .click()
        await ready(probe)
        assert(
          (await stats(probe)).hash !== beforePattern,
          `${name}: pattern did not replace the old design`,
        )
        const patternNames = [
          "Stone resist",
          "Sunburst lines",
          "Star lattice",
          "Fine trellis",
          "Festival ripple",
          "Chevron weave",
          "Split sunburst",
          "Golden cloud",
        ]
        if (name === "phone" || name === "ipad-pro")
          for (const pattern of patternNames) {
            await probe
              .getByRole("button", { name: pattern, exact: true })
              .click()
            await ready(probe)
          }
      }
      await probe
        .getByText(
          /This colour(?: and pattern)? is currently unavailable for this piece/,
        )
        .waitFor()
      assert(
        await probe
          .getByRole("button", { name: "Fabric unavailable", exact: true })
          .isDisabled(),
        `${name}: unavailable fabric can be bought`,
      )
      assert(
        !(await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )),
        `${name}: customizer overflows`,
      )
      await probe.locator(".sf-fabric-picker").scrollIntoViewIfNeeded()
      await probe.waitForTimeout(450)
      if (width >= 768 && height >= 650) {
        const gallery = await probe.locator(".sf-gallery-main").boundingBox()
        assert(
          gallery.y >= 80 && gallery.y + gallery.height <= height,
          `${name}: preview is clipped while choosing a fabric`,
        )
      }
      await probe.screenshot({
        path: `output/playwright/fabric-${engine}-${name}-customizer.png`,
      })
      await probe
        .getByRole("button", { name: "Reset photograph", exact: true })
        .click()
      await fit(probe)
      await probe
        .getByRole("region", { name: "Product information" })
        .getByRole("button", { name: "Add to bag", exact: true })
        .click()
      const bag = probe.getByRole("dialog")
      await bag.waitFor()
      await bag.getByRole("link", { name: "Checkout", exact: true }).waitFor()
      assert(
        !(await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )),
        `${name}: original item bag overflows`,
      )
      await bag
        .getByRole("button", { name: "Remove Stone Adire Jorts", exact: true })
        .click()
      await probe.keyboard.press("Escape")
      await probe
        .getByRole("navigation", { name: "Breadcrumb", exact: true })
        .getByRole("link", { name: "The collection", exact: true })
        .click()
      await probe
        .locator(
          '.sf-card-media-link[href="/shop/products/festival-pocket-gown"]',
        )
        .click()
      await probe
        .getByRole("heading", {
          level: 1,
          name: "Festival Adire Pocket Gown",
          exact: true,
        })
        .waitFor()
      await probe.getByRole("radio", { name: /^Black/ }).click()
      await ready(probe)
      await probe.getByRole("radio", { name: "M", exact: true }).click()
      assert(
        await probe
          .getByRole("button", { name: "Price on request", exact: true })
          .isDisabled(),
        `${name}: unpriced gown can be bought`,
      )
      if (name === "phone" || name === "ipad-pro") {
        // UI-only fixture for the available branch. No Sanity stock is changed.
        await context.route(/\/api\/fabrics\?/, async (route) => {
          const response = await route.fetch()
          const data = await response.json()
          data.product.fabricRequiredMeters = 1.5
          data.materials = data.materials.map((m) => ({
            ...m,
            stockMeters: 10,
            enabled: true,
          }))
          await route.fulfill({ response, json: data })
        })
        await probe
          .getByRole("navigation", { name: "Breadcrumb", exact: true })
          .getByRole("link", { name: "The collection", exact: true })
          .click()
        await probe
          .locator('.sf-card-media-link[href="/shop/products/adire-jort"]')
          .click()
        await probe
          .getByRole("radio", { name: "Red", exact: true })
          .waitFor({ timeout: 30000 })
        await probe.getByRole("radio", { name: "Red", exact: true }).click()
        await ready(probe)
        await fit(probe)
        await probe
          .getByRole("region", { name: "Product information" })
          .getByRole("button", { name: "Add to bag", exact: true })
          .click()
        await probe.getByRole("dialog").waitFor()
        await probe.getByText("Stone resist · Red", { exact: true }).waitFor()
        // The real server still refuses the fixture's unavailable inventory.
        assert(
          await probe
            .getByRole("button", { name: "Resolve stock issues to checkout" })
            .isDisabled(),
          `${name}: server did not reject unavailable real stock`,
        )
        await probe.keyboard.press("Escape")
        await probe.getByRole("radio", { name: "Black", exact: true }).click()
        await ready(probe)
        await probe
          .getByRole("region", { name: "Product information" })
          .getByRole("button", { name: "Add to bag", exact: true })
          .click()
        await probe.getByText("Stone resist · Black", { exact: true }).waitFor()
        const cart = await probe.evaluate(
          () => JSON.parse(localStorage.getItem("cart-storage")).state.items,
        )
        assert(
          cart.length === 2 &&
            new Set(cart.map((item) => item.lineId)).size === 2,
          `${name}: different fabrics were merged in the bag`,
        )
        await probe.screenshot({
          path: `output/playwright/fabric-${engine}-${name}-bag.png`,
        })
        await context.unroute(/\/api\/fabrics\?/)
      }
      assert(
        errors.length === 0,
        JSON.stringify({ name, errors, accountDownloads }),
      )
      results.push({
        engine,
        name,
        catalog: 14,
        gowns: 5,
        corsets: 2,
        uniformFrames: true,
        colors: true,
        patterns: true,
        alpha: true,
        unavailableBlocked: true,
        originalBag: true,
        fixtureBag: name === "phone" || name === "ipad-pro",
      })
    } catch (error) {
      await probe
        .screenshot({
          path: `output/playwright/fabric-${engine}-${name}-failure.png`,
        })
        .catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
  return results
}
