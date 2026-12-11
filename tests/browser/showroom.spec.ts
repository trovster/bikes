import { expect, test } from "@playwright/test";

test("collection navigation, native scrolling, deep links and boundaries", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Santa Cruz Solo", exact: true }),
  ).toBeAttached();
  await expect(
    page.getByRole("button", { name: "Previous bike", exact: true }),
  ).toBeDisabled();
  await expect(page.locator("#bike-image")).toHaveJSProperty(
    "naturalWidth",
    1600,
  );
  await page.getByRole("button", { name: "Next bike", exact: true }).click();
  await expect(page).toHaveURL(/#orbea-wild-fs$/);
  await page.getByRole("button", { name: /The collection/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Every bike has a story." }),
  ).toBeVisible();
  await expect(page.locator(".collection-card")).toHaveCount(12);
  await page.locator(".collection-card").last().click();
  await expect(page).toHaveURL(/#mondraker-finalist-pro-sl$/);
  await expect(
    page.getByRole("button", { name: "Next bike", exact: true }),
  ).toBeDisabled();
  await page.reload();
  await expect(page.locator("#bike-name")).toHaveText("Mondraker Finalist");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator("#bike-name")).toHaveText("Santa Cruz Solo");
  expect(errors).toEqual([]);
});

test("3D stays in one canvas, explodes, resets and retains mode across bikes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "3D prototype", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("#stage")).toHaveAttribute("data-loading", "false");
  await page.getByRole("button", { name: "Explode bike" }).click();
  await expect(page.locator("#stage")).toHaveAttribute("data-explosion", "1");
  await expect(page.locator("#component-labels")).toBeVisible();
  await page.getByRole("button", { name: "Assemble bike" }).click();
  await expect(page.locator("#explosion")).toHaveValue("0");
  await page.getByRole("slider").fill("45");
  await expect(page.locator("#stage")).toHaveAttribute(
    "data-explosion",
    "0.45",
  );
  await page.getByRole("button", { name: "Next bike", exact: true }).click();
  await expect(page.locator("#bike-name")).toHaveText("Orbea Wild FS");
  await expect(
    page.getByRole("button", { name: "3D prototype", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#explosion")).toHaveValue("0");
  await page.getByRole("button", { name: "Illustration", exact: true }).click();
  await expect(page.locator("#bike-image")).toBeVisible();
  await page.getByRole("button", { name: "3D prototype", exact: true }).click();
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.getByRole("button", { name: "Explode bike" }).click();
  await page.getByRole("button", { name: "Reset the 3D view" }).click();
  await expect(page.locator("#explosion")).toHaveValue("0");
});

test("WebGL failure leaves illustrations and bike navigation available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith("webgl")) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "3D prototype", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "3D prototype", exact: true }),
  ).toBeDisabled();
  await expect(page.locator("#bike-image")).toBeVisible();
  await expect(page.locator("#interaction-hint")).toContainText(
    "3D unavailable",
  );
  await page.getByRole("button", { name: "Next bike", exact: true }).click();
  await expect(page.locator("#bike-name")).toHaveText("Orbea Wild FS");
});

test("mobile portrait and landscape keep controls in view and preserve selected bike", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#van-rysel-grvl-af");
  await expect(page.locator("#bike-name")).toHaveText("Van Rysel GRVL AF");
  for (const id of [
    "#bike-image",
    "#illustration-mode",
    "#prototype-mode",
    "#next-bike",
    "#open-collection",
  ]) {
    await expect(page.locator(id)).toBeInViewport({ ratio: 0.95 });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "3D prototype", exact: true }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCSS("touch-action", "pan-y");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#bike-name")).toHaveText("Van Rysel GRVL AF");
  await expect(page.locator("#prototype-mode")).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#prototype-mode")).toBeInViewport();
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(page.locator("#prototype-mode")).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator("#explosion")).toBeInViewport({ ratio: 0.95 });
});

test("dialogs support keyboard dismissal and return focus", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "About this collection" }).click();
  await expect(page.getByRole("dialog", { name: /A life on/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: /A life on/ }),
  ).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "About this collection" }),
  ).toBeFocused();
});

test("capture desktop and mobile states for visual review", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#bike-image")).toHaveJSProperty(
    "naturalWidth",
    1600,
  );
  await page.screenshot({ path: "shots/desktop-illustration.png" });
  await page.getByRole("button", { name: "3D prototype", exact: true }).click();
  await expect(page.locator("#stage")).toHaveAttribute("data-loading", "false");
  await expect(page.locator("canvas")).toBeVisible();
  await page.screenshot({ path: "shots/desktop-prototype.png" });
  await page.getByRole("button", { name: "Explode bike" }).click();
  await page.screenshot({ path: "shots/desktop-exploded.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "shots/mobile-exploded.png" });
  await page.getByRole("button", { name: "Illustration", exact: true }).click();
  await page.screenshot({ path: "shots/mobile-illustration.png" });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.screenshot({ path: "shots/mobile-small.png" });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.screenshot({ path: "shots/mobile-landscape.png" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: /The collection/ }).click();
  await page.screenshot({ path: "shots/collection.png" });
});

test.describe("touch navigation", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  test("vertical touch swipes over the 3D canvas scroll to another bike", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "3D prototype", exact: true })
      .click();
    await expect(page.locator("canvas")).toBeVisible();
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 195, y: 600 }],
    });
    for (let i = 1; i <= 9; i++) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 195, y: 600 - i * 60 }],
      });
      await page.waitForTimeout(20);
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await expect
      .poll(() => page.locator("#stage").getAttribute("data-index"))
      .not.toBe("0");
    await session.detach();
  });
});
