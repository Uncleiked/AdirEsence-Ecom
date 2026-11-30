async (page) => {
  const browser = page.context().browser()
  const results = []
  for (const slug of ["adire-jort", "adire-shirt"]) {
    // Inspect the server-rendered controls with browser scripts unavailable.
    const serverContext = await browser.newContext({ javaScriptEnabled: false })
    const serverPage = await serverContext.newPage()
    try {
      await serverPage.goto(
        new URL(`/shop/products/${slug}`, page.url()).href,
        { waitUntil: "domcontentloaded" },
      )
      const serverInput =
        slug === "adire-jort"
          ? serverPage.getByLabel("Fit", { exact: true })
          : serverPage.getByRole("radio", {
              name: "M",
              exact: true,
              includeHidden: true,
            })
      await serverInput.waitFor({ state: "attached" })
      if (!(await serverInput.isDisabled()))
        throw new Error(
          `${slug}: controlled input accepts selections before hydration`,
        )
      if (
        slug === "adire-jort" &&
        !(await serverPage
          .getByLabel("Natural waist (in)", { exact: true })
          .isDisabled())
      )
        throw new Error("Measurements accept values before hydration")
    } finally {
      await serverContext.close()
    }
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    })
    const probe = await context.newPage()
    try {
      await probe.goto(new URL(`/shop/products/${slug}`, page.url()).href, {
        waitUntil: "commit",
      })
      const first =
        slug === "adire-jort"
          ? probe.getByLabel("Fit", { exact: true })
          : probe.getByRole("radio", { name: "M", exact: true })
      await first.waitFor({ timeout: 30000 })
      if (slug === "adire-jort") {
        await first.selectOption("unisex")
        await probe.getByLabel("Natural waist (in)", { exact: true }).fill("32")
        await probe.getByLabel("Hip / seat (in)", { exact: true }).fill("40")
        await probe.getByLabel("Shorts inseam (in)", { exact: true }).fill("12")
      } else await first.tap()
      const info = probe.getByRole("region", { name: "Product information" })
      await info
        .getByRole("button", {
          name: slug === "adire-jort" ? "Add to bag" : "Add size M to bag",
          exact: true,
        })
        .tap()
      const bag = probe.getByRole("dialog")
      await bag.waitFor()
      const cart = await probe.evaluate(
        () => JSON.parse(localStorage.getItem("cart-storage")).state.items,
      )
      const selected = cart[0]
      if (slug === "adire-jort") {
        if (
          selected.sizing.fitProfile !== "unisex" ||
          selected.sizing.waist !== 32 ||
          selected.sizing.hip !== 40 ||
          selected.sizing.length !== 12
        )
          throw new Error("Measurements reset during hydration")
      } else if (selected.alphaSize !== "M")
        throw new Error("Letter size reset during hydration")
      results.push({
        engine: browser.browserType().name(),
        slug,
        disabledBeforeHydration: true,
        selectionPersisted: true,
      })
    } catch (error) {
      await probe
        .screenshot({
          path: `output/playwright/hydration-${browser.browserType().name()}-${slug}-failure.png`,
        })
        .catch(() => {})
      throw error
    } finally {
      await context.close()
    }
  }
  return results
}
