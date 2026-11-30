async (page) => {
  const browser = page.context().browser(),
    base = new URL(page.url()).origin
  const engine = browser.browserType().name()
  const only = new URL(page.url()).searchParams.get("qaCase")
  const results = []
  const cases = [
    ["phone", 390, 844, "sunrise-pocket-gown", "Yellow"],
    ["ipad", 1024, 1366, "sunrise-pocket-gown", "Yellow"],
    ["desktop", 1440, 1000, "dara-pocket-gown", "Yellow"],
    ["jorts", 390, 844, "adire-jort", "Blue"],
  ].filter((entry) => !only || only.split(",").includes(entry[0]))
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  for (const [name, width, height, slug, originalColor] of cases) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 1440,
      isMobile: width < 1440,
      deviceScaleFactor: width < 1440 ? 2 : 1,
      reducedMotion: "reduce",
    })
    const probe = await context.newPage()
    let phase = "initial render"
    const errors = []
    probe.on("pageerror", (e) => errors.push({ phase, message: e.message }))
    probe.on("console", (entry) => {
      if (
        entry.type() === "error" &&
        /hydration|server rendered|errors\/418/i.test(entry.text())
      )
        errors.push({ phase, message: entry.text() })
    })
    try {
      await probe.goto(`${base}/shop/products/${slug}`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      })
      await probe.bringToFront()
      await probe.locator(".sf-fabric-picker").waitFor()
      const original = probe.locator(".sf-gallery-main img")
      await original.evaluate((img) => img.decode())
      const source = await original.getAttribute("src")
      phase = "colour preview"
      assert(
        (await probe.locator(".sf-pattern-options").count()) === 0,
        `${name}: pattern controls are still shown`,
      )
      await probe.getByRole("radio", { name: /^Red/ }).click()
      await probe
        .locator(
          '.sf-gallery-main [data-preview-state="ready"][data-preview-mode="recoloured"]',
        )
        .waitFor({ timeout: 30000 })
      const details = await probe
        .locator(".sf-gallery-main canvas")
        .evaluate(async (canvas, photoSource) => {
          const current = canvas
            .getContext("2d")
            .getImageData(0, 0, canvas.width, canvas.height).data
          const imageUrl = new URL(photoSource)
          const asset = imageUrl.pathname.split("/").pop(),
            rect = imageUrl.searchParams.get("rect")
          const image = new Image()
          image.src = `/api/product-texture/${asset}${rect ? "?rect=" + encodeURIComponent(rect) : ""}`
          await image.decode()
          const source = document.createElement("canvas")
          source.width = canvas.width
          source.height = canvas.height
          const ctx = source.getContext("2d", { willReadFrequently: true })
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
          const original = ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height,
          ).data
          let alphaSame = true,
            white = 0,
            whiteSame = 0,
            dyed = 0,
            maxWhiteDelta = 0
          const tones = []
          for (let i = 0; i < original.length; i += 4) {
            if (current[i + 3] !== original[i + 3]) alphaSame = false
            if (original[i + 3] < 220) continue
            const hi = Math.max(original[i], original[i + 1], original[i + 2]),
              lo = Math.min(original[i], original[i + 1], original[i + 2])
            if (hi > 215 && hi - lo < 20) {
              white++
              const delta = Math.max(
                Math.abs(current[i] - original[i]),
                Math.abs(current[i + 1] - original[i + 1]),
                Math.abs(current[i + 2] - original[i + 2]),
              )
              maxWhiteDelta = Math.max(maxWhiteDelta, delta)
              if (delta <= 1) whiteSame++
            }
            if (hi > 60 && hi < 240 && (hi - lo) / hi > 0.5) {
              tones.push(current[i])
              if (
                current[i] > current[i + 1] * 1.8 &&
                current[i] > current[i + 2] * 1.5
              )
                dyed++
            }
          }
          const mean = tones.reduce((s, v) => s + v, 0) / tones.length
          const spread = Math.sqrt(
            tones.reduce((s, v) => s + (v - mean) ** 2, 0) / tones.length,
          )
          return {
            alphaSame,
            white,
            whiteSame,
            maxWhiteDelta,
            dyed,
            spread,
            width: canvas.width,
            height: canvas.height,
            referenceWidth: image.naturalWidth,
            referenceHeight: image.naturalHeight,
          }
        }, source)
      assert(
        details.alphaSame &&
          details.white === details.whiteSame &&
          details.white > 100,
        `${name}: white cloth or transparency changed ${JSON.stringify(details)}`,
      )
      assert(
        details.dyed > 100 && details.spread > 6,
        `${name}: photo folds were flattened`,
      )
      for (const color of ["Black", "Brown", "Blue"]) {
        if (color === originalColor) continue
        await probe
          .getByRole("radio", { name: new RegExp(`^${color}`) })
          .click()
        await probe
          .locator(
            '.sf-gallery-main [data-preview-state="ready"][data-preview-mode="recoloured"]',
          )
          .waitFor()
      }
      phase = "original photo"
      await probe
        .getByRole("radio", { name: new RegExp(`^${originalColor}`) })
        .click()
      await probe.waitForFunction(() => {
        const view = document.querySelector(
          ".sf-gallery-main .sf-garment-preview",
        )
        return !view || view.dataset.previewMode === "original"
      })
      const restored = probe.locator(".sf-gallery-main img")
      await restored.waitFor()
      assert(
        (await restored.getAttribute("src")) === source,
        `${name}: original colour did not restore the exact photograph URL`,
      )
      const visibleCanvas = await probe
        .locator(".sf-gallery-main canvas")
        .evaluateAll((nodes) =>
          nodes.some((c) => !c.hidden && getComputedStyle(c).opacity !== "0"),
        )
      assert(
        !visibleCanvas,
        `${name}: original photo is covered by a rendered tint`,
      )
      phase = "zoom"
      await probe.getByRole("button", { name: /^Zoom photograph of/ }).click()
      const zoom = probe.getByRole("dialog")
      await zoom.waitFor()
      assert(
        (await zoom.locator("img").count()) > 0,
        `${name}: enlarged original photo is missing`,
      )
      assert(
        await zoom
          .locator("canvas")
          .evaluateAll((nodes) => nodes.every((c) => c.hidden)),
        `${name}: zoom recoloured the original`,
      )
      await probe.keyboard.press("Escape")
      if (originalColor === "Yellow")
        assert(
          await probe
            .getByRole("button", { name: "Price on request", exact: true })
            .isDisabled(),
          `${name}: photo reset bypassed unavailable pricing`,
        )
      assert(
        !(await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )),
        `${name}: horizontal overflow`,
      )
      await probe.locator(".sf-fabric-picker").scrollIntoViewIfNeeded()
      await probe.screenshot({
        path: `output/playwright/colour-only-${engine}-${name}-original.png`,
      })
      if (name === "jorts") {
        phase = "original-colour bag"
        // Stocked UI branch only. The actual Sanity material stock stays at zero.
        await context.route(/\/api\/fabrics\?/, async (route) => {
          const response = await route.fetch()
          const data = await response.json()
          data.product.stock = 0
          data.product.fabricRequiredMeters = 1.5
          data.materials = data.materials.map((m) => ({
            ...m,
            stockMeters: 10,
            enabled: true,
          }))
          await route.fulfill({ response, json: data })
        })
        await probe.evaluate(() => window.dispatchEvent(new Event("focus")))
        await probe
          .getByRole("radio", { name: "Red", exact: true })
          .waitFor({ timeout: 60000 })
        await probe.getByRole("radio", { name: "Blue", exact: true }).click()
        await probe
          .locator('.sf-gallery-main [data-preview-mode="original"]')
          .waitFor()
        await probe.getByLabel("Fit", { exact: true }).selectOption("unisex")
        await probe.getByLabel("Natural waist (in)", { exact: true }).fill("32")
        await probe.getByLabel("Hip / seat (in)", { exact: true }).fill("40")
        await probe.getByLabel("Shorts inseam (in)", { exact: true }).fill("12")
        await probe
          .getByRole("region", { name: "Product information" })
          .getByRole("button", { name: "Add to bag", exact: true })
          .click()
        const bag = probe.getByRole("dialog")
        await bag.waitFor()
        await bag.locator('[data-preview-mode="original"] img').waitFor()
        const stored = await probe.evaluate(
          () => JSON.parse(localStorage.getItem("cart-storage")).state.items[0],
        )
        assert(
          stored.customization?.originalColorHex.toLowerCase() === "#24528b",
          "Original-colour photo metadata was lost in the bag",
        )
        await bag
          .getByRole("button", {
            name: "Resolve stock issues to checkout",
            exact: true,
          })
          .waitFor()
        assert(
          await bag
            .getByRole("button", {
              name: "Resolve stock issues to checkout",
              exact: true,
            })
            .isDisabled(),
          "Fixture stock bypassed the actual server inventory",
        )
        await probe.screenshot({
          path: `output/playwright/colour-only-${engine}-original-bag.png`,
        })
        await context.unrouteAll({ behavior: "wait" })
      }
      assert(errors.length === 0, `${name}: ${JSON.stringify(errors)}`)
      results.push({
        engine,
        name,
        patternHidden: true,
        originalRestored: true,
        zoomOriginal: true,
        ...details,
      })
    } catch (error) {
      await probe
        .screenshot({
          path: `output/playwright/colour-only-${engine}-${name}-failure.png`,
        })
        .catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
  return results
}
