// Playwright CLI smoke test on a local shop. The two existing shirt images stand
// in for tagged colour photos only in this browser. No catalogue writes or payments.
// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- The CLI evaluates the expression.
async (page) => {
  const origin = new URL(page.url()).origin
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
    throw Error("Local test only")
  page.setDefaultTimeout(18000)
  page.setDefaultNavigationTimeout(90000)
  const check = (ok, msg) => {
    if (!ok) throw Error(msg)
  }
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)))
  const go = async (slug) =>
    page.goto(origin + "/shop/products/" + slug, {
      waitUntil: "domcontentloaded",
    })
  const section = page.getByRole("region", { name: "Product information" })
  const shirtImage = page.locator(".sf-gallery-image").first()
  const getUrl = async () =>
    (await shirtImage.getAttribute("src")).split("?")[0]
  await go("vintage-adire-shirt")
  const other = await getUrl()
  await go("adire-shirt")
  const first = await getUrl()
  check(other !== first, "Expected two distinct test URLs")
  const colour = (name) =>
    section
      .getByRole("group", { name: "Fabric colour" })
      .getByRole("button", { name })
  const size = (name) =>
    section
      .getByRole("group", { name: "Garment size" })
      .getByRole("button", { name, exact: true })
  const buy = section.locator(".sf-purchase")
  const height = section.getByPlaceholder("e.g. 168")
  const sizes = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"]
  const product = {
    previewPatternId: "p",
    previewPatternName: "Split sunburst",
    hasPhoto: true,
    material: "cotton",
    color: "green",
    originalMaterialId: "green",
    sampleSize: "L",
    stock: 2,
    sizeStock: { sizeL: 1, sizeXL: 1 },
    availableSizes: ["L", "XL"],
    price: 25000,
    customizationEnabled: true,
    customOnly: false,
    fabricRequiredMeters: 2.74,
  }
  const photos = [
    { _key: "front", asset: { url: first } },
    {
      _key: "other",
      asset: { url: other },
      photoMaterialId: "yellow",
      photoSize: "M",
    },
  ]
  const rolls = ["Green", "Yellow", "Blue", "Red", "Orange"].map(
    (colorName, i) => ({
      _id: colorName.toLowerCase(),
      enabled: true,
      colorName,
      colorHex: ["#005522", "#ffe800", "#0055aa", "#bb0000", "#ff5500"][i],
      stockMeters: i === 2 ? 0 : 6,
      customPrice: 25000,
      pattern: {
        _id: i === 4 ? "blocked" : "p",
        enabled: true,
        name: i === 4 ? "Other" : "Split sunburst",
      },
      cuts: Object.fromEntries(
        sizes.map((s, j) => [
          s,
          { price: 25000 + (j > 3 ? 4000 : 0), usageCm: j > 3 ? 366 : 274 },
        ]),
      ),
    }),
  )
  const withPhotos = true
  let mode = "fixed"
  const handler = (route) =>
    route.fulfill({
      json: {
        product: {
          ...product,
          colourMode: mode,
          ...(withPhotos ? { images: photos } : {}),
        },
        materials: rolls,
      },
    })
  const openStyle = async (slug) => {
    mode = "options"
    await go(slug)
    await colour(/Blue.*Not available/).waitFor({ timeout: 30000 })
    await colour("Yellow").waitFor()
    await section
      .getByText(/Photo shows size L/)
      .first()
      .waitFor()
    check(await colour(/Blue/).isDisabled(), "Blue selectable")
    check(
      (await colour(/Orange/).count()) === 0,
      "Foreign fabric colour exposed",
    )
    check(
      (await section.getByRole("combobox", { name: "Material" }).count()) === 0,
      "Material selector visible",
    )
    check(
      (await section.locator(".sf-size-choice").count()) === 8,
      "Expected eight sizes",
    )
  }
  const readItems = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("cart-storage") || "{}").state?.items ||
        [],
    )
  await page.route("**/api/fabrics?*", handler)
  try {
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      mode = "fixed"
      product.availableSizes = ["L"]
    product.sizeStock = { sizeL: 2 }
      await go("adire-shirt")
      await size("L").click()
      check(
        (await section.locator(".sf-size-choice").count()) === 1 &&
          (await buy.isEnabled()) &&
          !(await height.count()) &&
          !(await section
            .getByRole("group", { name: "Fabric colour" })
            .count()),
        "Top inventory",
      )
      await section
        .getByRole("button", { name: "Size guide", exact: true })
        .first()
        .click()
      check(
        !/height/i.test(await page.getByRole("dialog").innerText()),
        "Height shown in top guide",
      )
      await page.keyboard.press("Escape")
      product.availableSizes = ["L", "XL"]
      await openStyle("contour-adire-corset")
    await size("XL").click()
    check(await buy.isDisabled() && await section.getByRole("heading",{name:"Corset size chart"}).isVisible(), "Corset needs height and chart")
    await height.fill("168")
    check(await buy.isEnabled(), "Tailored corset unavailable")
    await openStyle("crosscurrent-gown")
      await size("2XL").click()
      check(await buy.isDisabled(), "Gown allowed without height")
      await height.fill("167")
      await colour("Yellow").click()
      check((await getUrl()) === other, "Did not show tagged photo")
      check(
        /Photo shows size M.*Yellow, size 2XL.*pattern may vary/.test(
          await section.innerText(),
        ),
        "Sample size or colour not updated",
      )
      await page.getByRole("button", { name: /Zoom photograph/ }).click()
      check(
        (
          await page.getByRole("dialog").locator("img").getAttribute("src")
        ).includes(other),
        "Zoom uses wrong image",
      )
      await page.keyboard.press("Escape")
      await colour("Red").click()
      check(
        (await getUrl()) === first &&
          (await section.innerText()).includes("Photo shows Green, size L"),
        "Wrong fallback",
      )

      await colour("Yellow").click()
      await section
        .locator("fieldset")
        .first()
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        )
      await page.waitForTimeout(450)
      check(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow at " + width,
      )
      if (width === 360)
        check(
          await page
            .getByRole("link", { name: "View Yellow photo" })
            .isVisible(),
          "Mobile colour preview missing",
        )
      await page.screenshot({ path: "output/playwright/top-" + width + ".png" })
      check(!(await readItems()).length, "Run in a clean browser")
      for (const [slug, chart] of [
        ["adire-piece", "Two-piece"],
        ["adire-copper-sunburst-jumpsuit", "Jumpsuit"],
      ]) {
        mode = slug === "adire-piece" ? "fixed" : "options"
        await go(slug)
        await section
          .getByText("Split sunburst", { exact: false })
          .first()
          .waitFor({ state: "visible" })
        const table = section.getByRole("region", {
          name: chart + " size chart",
        })
        await table.getByRole("button", { name: "Select size 5XL" }).click()
        check(
          (await buy.isDisabled()) &&
            (await height.evaluate((el) => el.required)),
          chart + " needs height",
        )
        await height.fill("168")
        check(await buy.isEnabled(), chart + " could not buy")
        if (mode === "fixed")
          check(
            !(await colour("Green").count()) &&
              /top/i.test(await table.innerText()) &&
              /bottoms/i.test(await table.innerText()),
            "Set options",
          )
        await table.evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        )
        await page.screenshot({
          path: "output/playwright/" + chart + "-" + width + ".png",
        })
        check(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "Overflow " + slug,
        )
      }
      mode = "options"
      await go("adire-tie")
      await colour("Yellow").click()
      check(
        !(await height.count()) &&
          !(await section.locator(".sf-size-choice").count()) &&
          (await buy.isEnabled()),
        "Accessory required height or size",
      )
    }
    check(!errors.length, errors.join(" / "))
    return "Verified shirt and corset sizes, tie colours, photos, zoom, fixed designs, height and charts for gowns, jumpsuits and sets."
  } finally {
    await page.unroute("**/api/fabrics?*", handler)
  }
}
