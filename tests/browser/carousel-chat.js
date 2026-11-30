async (page) => {
  const base = new URL(page.url()).origin;
  const browser = page.context().browser();
  const engine = browser.browserType().name();
  const results = [];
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
    });
    const probe = await context.newPage();
    try {
      await probe.goto(new URL("/shop", base).href, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await probe.bringToFront();
      await probe.locator('.sf-featured-slide[data-active="true"]').waitFor();
      await probe
        .getByRole("button", { name: "Pause featured carousel" })
        .waitFor({ timeout: 30000 });
      await probe.waitForFunction(() => document.fonts.status === "loaded");
      await probe.waitForTimeout(700);
      if (
        await probe.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw new Error(`${engine} ${name}: shop overflow`);
      const status = probe.locator('.sf-featured-controls [role="status"]');
      const first = await status.innerText();
      await probe.waitForFunction(
        (value) =>
          document.querySelector('.sf-featured-controls [role="status"]')
            .textContent !== value,
        first,
        { timeout: 7000 },
      );
      const automatic = await status.innerText();
      if (engine === "chromium") {
        // Embla selects the target as autoplay starts. Let that slide settle
        // before asserting a new index from the following finger gesture.
        await probe.waitForTimeout(900);
        const bounds = await probe
          .locator(".sf-featured-viewport")
          .boundingBox();
        const cdp = await context.newCDPSession(probe);
        const x = bounds.x + bounds.width * 0.8,
          y = bounds.y + 120;
        const beforeSwipe = await status.innerText();
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y }],
        });
        for (let i = 1; i <= 10; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: x - i * bounds.width * 0.06, y }],
          });
          await probe.waitForTimeout(20);
        }
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
        await probe.waitForTimeout(650);
        if (beforeSwipe === (await status.innerText()))
          throw new Error(
            `${name}: native swipe did not change the featured slide`,
          );
      }
      await probe.getByRole("button", { name: "Next featured piece" }).tap();
      const afterTap = await status.innerText();
      await probe.waitForFunction(
        (value) =>
          document.querySelector('.sf-featured-controls [role="status"]')
            .textContent !== value,
        afterTap,
        { timeout: 7000 },
      );
      await probe.setViewportSize({ width: height, height: width });
      await probe.waitForTimeout(700);
      const afterRotate = await status.innerText();
      await probe.waitForFunction(
        (value) =>
          document.querySelector('.sf-featured-controls [role="status"]')
            .textContent !== value,
        afterRotate,
        { timeout: 7000 },
      );
      await probe
        .getByRole("button", { name: "Pause featured carousel" })
        .tap();
      await probe.waitForTimeout(700);
      const paused = await status.innerText();
      await probe.waitForTimeout(4800);
      if (paused !== (await status.innerText()))
        throw new Error(`${engine} ${name}: pause did not stop carousel`);
      await probe.getByRole("button", { name: "Play featured carousel" }).tap();
      await probe.waitForFunction(
        (value) =>
          document.querySelector('.sf-featured-controls [role="status"]')
            .textContent !== value,
        paused,
        { timeout: 7000 },
      );
      await probe.setViewportSize({ width, height });
      await probe.evaluate(() => scrollTo(0, 0));
      await probe.getByRole("button", { name: "Open navigation menu" }).click();
      await probe
        .getByRole("button", { name: "Shopping assistant", exact: true })
        .click();
      const dialog = probe.getByRole("dialog", { name: "Shopping Assistant" });
      await dialog.waitFor();
      const pageWidth = await probe.evaluate(
        () => document.documentElement.scrollWidth,
      );
      const input = probe.getByRole("textbox", {
        name: "Message the shopping assistant",
      });
      await input.focus();
      await probe.setViewportSize({ width, height: Math.round(height * 0.6) });
      await probe.waitForTimeout(400);
      const inputBox = await input.boundingBox();
      const viewport = probe.viewportSize();
      if (inputBox.y + inputBox.height > viewport.height + 2)
        throw new Error(
          `${engine} ${name}: keyboard-sized viewport hides composer`,
        );
      if (pageWidth > width)
        throw new Error(
          `${engine} ${name}: opening chat changes viewport width`,
        );
      await probe.screenshot({
        path: `output/playwright/repair-${engine}-${name}-chat.png`,
      });
      await probe
        .getByRole("button", { name: "Close shopping assistant" })
        .click();
      await probe.setViewportSize({ width, height });
      results.push({
        engine,
        name,
        automatic,
        afterTap,
        nativeSwipe: engine === "chromium",
        orientationAutoplay: true,
        pauseResume: true,
        composerVisible: true,
      });
    } catch (error) {
      await probe
        .screenshot({
          path: `output/playwright/repair-${engine}-${name}-carousel-failure.png`,
        })
        .catch(() => {});
      throw error;
    } finally {
      await context.close();
    }
  }
  return results;
}
