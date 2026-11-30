async (page) => {
  const base = new URL(page.url()).origin;
  const browser = page.context().browser();
  const engine = browser.browserType().name();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  const probe = await context.newPage();
  try {
    await probe.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (
          type === "webgl" ||
          type === "webgl2" ||
          type === "experimental-webgl"
        )
          return null;
        return original.call(this, type, ...args);
      };
    });
    await probe.goto(base, { waitUntil: "domcontentloaded" });
    await probe.bringToFront();
    await probe.waitForSelector('.sf-jorts[data-scene-state="fallback"]', {
      timeout: 30000,
    });
    const photo = probe.locator(".sf-jorts-photo img");
    await probe.waitForFunction(
      () => document.querySelector(".sf-jorts-photo img")?.naturalWidth > 0,
    );
    await probe.waitForTimeout(1600);
    if (!(await photo.isVisible()))
      throw new Error("Product photo is missing without WebGL");
    const initial = await photo.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    await probe.waitForTimeout(450);
    if (
      initial === (await photo.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Fallback does not float");
    await probe
      .getByRole("button", { name: "Pause motion", exact: true })
      .tap();
    await probe.waitForTimeout(200);
    const paused = await photo.evaluate((el) => getComputedStyle(el).transform);
    await probe.waitForTimeout(450);
    if (
      paused !== (await photo.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Fallback pause does not stop movement");
    await probe.getByRole("button", { name: "Play motion", exact: true }).tap();
    await probe.waitForTimeout(200);
    const played = await photo.evaluate((el) => getComputedStyle(el).transform);
    await probe.waitForTimeout(450);
    if (
      played === (await photo.evaluate((el) => getComputedStyle(el).transform))
    )
      throw new Error("Fallback play does not resume");
    await probe.screenshot({
      path: `output/playwright/repair-${engine}-dark-fallback.png`,
    });
    const chat = await probe.request.post(new URL("/api/chat", base).href, {
      data: { id: "anonymous-check", trigger: "submit-message", messages: [] },
    });
    if (chat.status() !== 401)
      throw new Error("AI sign-in requirement changed");
    await probe
      .getByRole("link", { name: "Shop the jorts", exact: true })
      .tap();
    await probe.waitForURL("**/shop/products/adire-jort");
    return {
      engine,
      noWebGLPhoto: true,
      floatingFallback: true,
      pauseResume: true,
      darkMode: true,
      productLink: true,
      chatRequiresSignIn: true,
    };
  } finally {
    await context.close();
  }
}
