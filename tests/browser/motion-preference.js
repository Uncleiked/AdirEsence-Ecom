async (page) => {
  const base = new URL(page.url()).origin;
  const browser = page.context().browser();
  const engine = browser.browserType().name();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const probe = await context.newPage();
  try {
    await probe.goto(base, { waitUntil: "domcontentloaded" });
    await probe.bringToFront();
    await probe
      .getByRole("button", { name: "Play motion", exact: true })
      .waitFor();
    await probe.waitForTimeout(900);
    if (await probe.locator(".pin-spacer").count())
      throw new Error("Reduced motion pins the hero");
    await probe.locator(".sf-values").scrollIntoViewIfNeeded();
    const ribbon = probe.locator(".sf-values-track");
    const first = await ribbon.evaluate((el) => getComputedStyle(el).transform);
    await probe.waitForTimeout(450);
    if (
      first !== (await ribbon.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Reduced motion did not start static");
    await probe.getByRole("button", { name: "Play moving ribbon" }).tap();
    await probe.waitForTimeout(250);
    const playing = await ribbon.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    await probe.waitForTimeout(450);
    if (
      playing ===
      (await ribbon.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Explicit play did not override reduced motion");
    await probe.reload({ waitUntil: "domcontentloaded" });
    await probe
      .getByRole("button", { name: "Pause motion", exact: true })
      .waitFor();
    await probe
      .getByRole("button", { name: "Pause motion", exact: true })
      .tap();
    await probe.locator(".sf-values").scrollIntoViewIfNeeded();
    const paused = await ribbon.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    await probe.waitForTimeout(450);
    if (
      paused !== (await ribbon.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Global pause did not stop ribbon");
    await probe.reload({ waitUntil: "domcontentloaded" });
    await probe
      .getByRole("button", { name: "Play motion", exact: true })
      .waitFor();
    await probe.goto(new URL("/shop", base).href, {
      waitUntil: "domcontentloaded",
    });
    await probe
      .getByRole("button", { name: "Play featured carousel" })
      .waitFor();
    const status = probe.locator('.sf-featured-controls [role="status"]');
    const slide = await status.innerText();
    await probe.waitForTimeout(4800);
    if (slide !== (await status.innerText()))
      throw new Error("Global pause did not stop autoplay");
    await probe.getByRole("button", { name: "Play featured carousel" }).tap();
    await probe.waitForFunction(
      (value) =>
        document.querySelector('.sf-featured-controls [role="status"]')
          .textContent !== value,
      slide,
      { timeout: 7000 },
    );
    return {
      engine,
      reducedStartsStatic: true,
      explicitPlayOverrides: true,
      pausePersists: true,
      autoplayFollowsPreference: true,
    };
  } finally {
    await context.close();
  }
}
