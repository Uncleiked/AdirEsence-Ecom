// Run via Playwright CLI on the local storefront in a clean browser context.
// Only the browser's fabric response is replaced. The database and gateway are untouched.
// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- The Playwright CLI evaluates this function directly.
async (page) => {
  const origin = new URL(page.url()).origin
  page.setDefaultTimeout(10000)
  page.setDefaultNavigationTimeout(60000)
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
    throw Error("Open the local storefront first.")
  const check = (ok, msg) => {
    if (!ok) throw Error(msg)
  }
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 140)))
  const sizes = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"]
  const product = {
    previewPatternId: "p",
    previewPatternName: "Stone resist",
    originalMaterialId: "m0",
    originalColorHex: "#28634a",
    color: "green",
    stock: 2,
    sizeStock: { sizeL: 1, size3XL: 1 },
    price: 60000,
    customizationEnabled: true,
    fabricRequiredMeters: 2.74,
    customOnly: false,
    availableSizes: ["L", "3XL"],
  }
  const materials = ["Green", "Brown", "Yellow", "Blue", "Red"].map(
    (colorName, k) => ({
      _id: "m" + k,
      colorName,
      colorHex: ["#28634a", "#584332", "#ffff00", "#00558f", "#ff0000"][k],
      enabled: true,
      customPrice: k === 1 ? 31000 : 25000,
      stockMeters: [10, 6, 0, 9, 3][k],
      pattern: {
        _id: k === 3 ? "other" : "p",
        enabled: true,
        name: k === 3 ? "Star lattice" : "Stone resist",
      },
      cuts: Object.fromEntries(
        sizes.map((s, i) => [
          s,
          {
            price:
              13000 + (k === 1 ? 6000 : 4000) * [3, 3, 3, 3, 4, 4, 5, 5][i],
            usageCm: [274, 274, 274, 274, 366, 366, 457, 457][i],
          },
        ]),
      ),
    }),
  )
  const handler = (route) => route.fulfill({ json: { product, materials } })
  await page.route("**/api/fabrics?*", handler)
  try {
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(origin + "/shop/products/adire-cargo-pants", {
        waitUntil: "domcontentloaded",
      })
      const section = page.getByRole("region", { name: "Product information" })
      const size = (s) =>
        section
          .getByRole("group", { name: "Garment size" })
          .getByRole("button", { name: s, exact: true })
      const price = section.locator(".sf-product-price")
      const hasPrice = async (value) =>
        check(
          (await price.innerText()).replace(/[^0-9]/g, "").startsWith(value),
          "Wrong price for " + value,
        )
      const colour = (s) =>
        section
          .getByRole("group", { name: "Fabric colour" })
          .getByRole("button", { name: s })
      await colour(/Yellow.*Not available/).waitFor({ timeout: 22000 })
      check(
        await colour(/Yellow/).isDisabled(),
        "Unavailable colour was enabled",
      )
      await size("L").click()
      await hasPrice("25000")
      const buy = section.locator(".sf-purchase")
      check(await buy.isDisabled(), "Trousers sold without height")
      await size("3XL").click()
      await hasPrice("29000")
      check(await buy.isDisabled(), "Old stock bypassed height")
      await size("2XL").click()
      await hasPrice("29000")
      check(await buy.isDisabled(), "Custom piece needs height")
      await size("4XL").click()
      await hasPrice("33000")
      check(
        (await section.innerText()).includes("Fabric for this size · 5 yd"),
        "Tailoring message missing",
      )
      await section.getByPlaceholder("e.g. 168").fill("165")
      check(
        await buy.isEnabled(),
        "Valid height did not unlock custom purchase",
      )
      await colour("Brown").click()
      await hasPrice("43000")
      check(
        !(await section.getByRole("combobox", { name: "Material" }).count()) &&
          !(await colour(/Blue/).count()),
        "A different fabric leaked through",
      )
      await colour(/Red/).click()
      check(
        (await size("4XL").isDisabled()) && (await buy.isDisabled()),
        "Short roll allowed 4XL",
      )
      await size("S").click()
      await hasPrice("25000")
      check(await buy.isEnabled(), "S should fit on the short roll")
      check(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow at " + width,
      )
      check(
        !/on request|as photographed|ask about this piece/i.test(
          await section.innerText(),
        ),
        "Retired purchase flow visible",
      )
      await colour("Green").click()
      await size("5XL").click()
      await hasPrice("33000")
      await size("4XL").click()
      await hasPrice("33000")
      await section.locator("fieldset").first().scrollIntoViewIfNeeded()
      await page.screenshot({
        path: "output/playwright/size-choices-" + width + ".png",
      })
      if (width === 1280) {
        const items = () =>
          page.evaluate(
            () =>
              JSON.parse(localStorage.getItem("cart-storage") || "{}").state
                ?.items || [],
          )
        check(
          !(await items()).length,
          "Run in an isolated browser with an empty bag.",
        )
        await buy.click()
        const [added] = await items()
        check(
          added?.heightCm === 165 &&
            added.alphaSize === "4XL" &&
            added.price === 33000 &&
            added.customization?.materialId === "m0" &&
            added.customization?.fabricUsageCm === 457,
          "Bag did not preserve the cut and price.",
        )
        await page
          .getByRole("button", {
            name: "Remove Forest Adire Cargo Trousers",
            exact: true,
          })
          .first()
          .click()
        check(!(await items()).length, "Could not remove the test item.")
      }
    }
    check(!errors.length, errors.join(" / "))
    return "Size pricing and tailoring checks passed on mobile and desktop."
  } finally {
    await page.unroute("**/api/fabrics?*", handler)
  }
}
