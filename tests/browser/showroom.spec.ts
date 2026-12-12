import { expect, test, type Page } from "@playwright/test";
import { bikes } from "../../src/bikes.ts";

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator("#bike-image")
    .evaluate((image: HTMLImageElement) => image.decode());
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
}

test("navigation, native scrolling, deep links and boundaries", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#bike-name")).toHaveText("Santa Cruz Solo");
  await expect(
    page.getByRole("button", { name: "Previous bike", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Next bike", exact: true }).click();
  await expect(page).toHaveURL(/#orbea-wild-fs$/);
  await page
    .getByRole("button", { name: "The Collection", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "My Collection." }),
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

test("arrow keys jump between bikes and leave open dialogs alone", async ({
  page,
}) => {
  await page.goto("/");
  for (const [key, index] of [
    ["ArrowDown", "1"],
    ["ArrowRight", "2"],
    ["ArrowUp", "1"],
    ["ArrowLeft", "0"],
    ["ArrowLeft", "0"],
  ]) {
    await page.keyboard.press(key);
    await expect(page.locator("#stage")).toHaveAttribute("data-index", index);
  }
  await page
    .getByRole("button", { name: "The Collection", exact: true })
    .click();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#stage")).toHaveAttribute("data-index", "0");
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#stage")).toHaveAttribute("data-index", "1");
});

test("taglines and configured story links follow each selected bike", async ({
  page,
}) => {
  // Visits all 12 bikes, each decoding a frame and two wheel layers (plus
  // neighbours): CI's software renderer needs more than the default 30s.
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stories = bikes.map((bike) => bike.story);
  const taglines = new Set<string>();
  for (let i = 0; i < 12; i++) {
    await page.locator("#chapter-track button").nth(i).click();
    await expect(page.locator("#stage")).toHaveAttribute(
      "data-index",
      String(i),
    );
    taglines.add((await page.locator("#side-note").textContent())!);
    if (stories[i]) {
      await expect(page.locator("#story-link")).toBeVisible();
      await expect(page.locator("#story-link")).toHaveAttribute(
        "href",
        `https://www.trovster.com/loves/cycling/${stories[i]}`,
      );
      await expect(page.locator("#story-link svg path")).toHaveCount(1);
    } else {
      await expect(page.locator("#story-link")).toBeHidden();
      await expect(page.locator("#story-link")).not.toHaveAttribute("href");
    }
  }
  expect(taglines.size).toBe(12);
  await expect(page.locator("#side-note")).toHaveCSS(
    "text-transform",
    "uppercase",
  );
});

test("wordmark, Hugeicons and simplified modal content", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".wordmark")).toHaveText("MyBikes.");
  await expect(page.locator(".wordmark")).toHaveCSS(
    "text-transform",
    "uppercase",
  );
  await expect(page.locator(".wordmark")).toHaveCSS(
    "font-family",
    /Barlow Condensed/,
  );
  await expect(
    page.locator(
      ".wordmark svg, .mode-switch, .interaction-hint, canvas, .floor-mark",
    ),
  ).toHaveCount(0);
  const accent = await page
    .locator("#current-number")
    .evaluate((el) => getComputedStyle(el).color);
  await expect(page.locator(".wordmark-my")).toHaveCSS("color", accent);
  await expect(page.locator(".wordmark-dot")).toHaveCSS("color", accent);
  for (const selector of [
    "#previous-bike",
    "#next-bike",
    "#open-collection",
    "#open-about",
    ".close-button",
  ]) {
    for (const button of await page.locator(selector).all())
      expect(
        await button.locator("svg[data-icon] :is(path,circle)").count(),
      ).toBeGreaterThan(0);
  }
  await page.locator(".header-caption a").hover();
  await expect(page.locator(".header-caption a")).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
  await page
    .getByRole("button", { name: "The Collection", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "My Collection." })).toHaveCSS(
    "font-family",
    /Barlow Condensed/,
  );
  await expect(
    page.locator("#collection-dialog .eyebrow, .dialog-footnote"),
  ).toHaveCount(0);
  const close = page.getByRole("button", { name: "Close collection" });
  await close.hover();
  await expect(close).toHaveCSS("border-top-color", accent);
  await expect(close).toHaveCSS("color", accent);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "The Collection", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "About this collection" }).click();
  await expect(
    page.locator("#about-dialog .eyebrow, .about-credits"),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "About this collection" }),
  ).toBeFocused();
});

test("details, pagination and vertical text stay anchored above the footer", async ({
  page,
}) => {
  await page.goto("/");
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
    { width: 375, height: 667 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await settle(page);
    for (const selector of [
      "#bike-image",
      "#bike-details",
      ".navigation",
      "#open-collection",
      ".stage-footer",
    ])
      await expect(page.locator(selector)).toBeInViewport({ ratio: 0.95 });
    const layout = await page.evaluate(() => {
      const footer = document
        .querySelector(".stage-footer")!
        .getBoundingClientRect();
      const details = document
        .querySelector("#bike-details")!
        .getBoundingClientRect();
      const side = document
        .querySelector("#side-note")!
        .getBoundingClientRect();
      return {
        gaps: ["#bike-details", ".navigation"].map(
          (selector) =>
            footer.top -
            document.querySelector(selector)!.getBoundingClientRect().bottom,
        ),
        sideGap: details.top - side.bottom,
      };
    });
    for (const gap of layout.gaps) {
      expect(gap).toBeGreaterThan(8);
      expect(gap).toBeLessThan(36);
    }
    if (viewport.width > 1050) expect(layout.sideGap).toBeCloseTo(20, 0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    for (const dialog of ["collection", "about"]) {
      await page.locator(`#open-${dialog}`).click();
      await expect(page.locator(`#${dialog}-dialog h2`)).toBeInViewport({
        ratio: 0.95,
      });
      await expect(
        page.locator(`#${dialog}-dialog .close-button`),
      ).toBeInViewport({ ratio: 0.95 });
      await page.keyboard.press("Escape");
    }
  }
});

test("mobile titles fit, the collection heading stays on one line and arrows have room", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 390, 650]) {
    await page.setViewportSize({ width, height: 812 });
    for (let i = 0; i < 12; i++) {
      await page.locator("#chapter-track button").nth(i).click();
      const fits = await page.locator("#display-title").evaluate((target) => {
        const range = document.createRange();
        range.selectNodeContents(target);
        const text = range.getBoundingClientRect(),
          available = target.parentElement!.getBoundingClientRect();
        return (
          text.left >= available.left - 1 && text.right <= available.right + 1
        );
      });
      expect(fits, `Bike ${i + 1} must fit at ${width}px`).toBe(true);
    }
    const gap = await page.evaluate(
      () =>
        document.querySelector(".navigation")!.getBoundingClientRect().left -
        document.querySelector("#bike-details")!.getBoundingClientRect().right,
    );
    expect(gap).toBeGreaterThanOrEqual(24);
    await page
      .getByRole("button", { name: "The Collection", exact: true })
      .click();
    const heading = await page
      .locator("#collection-title")
      .evaluate((target) => {
        const range = document.createRange();
        range.selectNodeContents(target);
        return {
          lines: range.getClientRects().length,
          right: range.getBoundingClientRect().right,
          closeLeft: target
            .parentElement!.querySelector(".close-button")!
            .getBoundingClientRect().left,
        };
      });
    expect(heading.lines).toBe(1);
    expect(heading.right).toBeLessThan(heading.closeLeft);
    await page.keyboard.press("Escape");
  }
});

test("Safari toolbar space fills without moving the artwork or changing chapter positions", async ({
  page,
}) => {
  const stableHeight = 812;
  await page.setViewportSize({ width: 390, height: stableHeight });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#stanton-slackline");
  // Headless browsers have no collapsing address bar. Pin svh to its initial
  // value while resizing the live viewport to model Safari's two unit systems.
  await page.evaluate((height) => {
    document.documentElement.style.setProperty(
      "--artboard-height",
      `${height}px`,
    );
    scrollTo({ top: height * 5 + 80, behavior: "instant" });
  }, stableHeight);
  await settle(page);
  const snapshot = () =>
    page.evaluate(() => ({
      scroll: scrollY,
      index: document.getElementById("stage")!.dataset.index,
      maxScroll: document.documentElement.scrollHeight - innerHeight,
      artwork: [".header", ".title-wrap", "#bike-stage", ".bike-floor"].map(
        (selector) => {
          const { x, y, width, height } = document
            .querySelector(selector)!
            .getBoundingClientRect();
          return { x, y, width, height };
        },
      ),
      footer: document.querySelector(".stage-footer")!.getBoundingClientRect()
        .bottom,
      details: document.querySelector("#bike-details")!.getBoundingClientRect()
        .bottom,
      stage: document.getElementById("stage")!.getBoundingClientRect().toJSON(),
      fillsBottom: Boolean(
        document
          .elementFromPoint(innerWidth / 2, innerHeight - 1)
          ?.closest("#stage"),
      ),
      chapterTops: [...document.querySelectorAll(".chapter")].map(
        (chapter) => chapter.getBoundingClientRect().top + scrollY,
      ),
    }));
  const initial = await snapshot();
  await page.screenshot({ path: "shots/mobile-toolbar-visible.png" });
  for (const height of [932, 812, 932]) {
    await page.setViewportSize({ width: 390, height });
    await settle(page);
    const current = await snapshot();
    expect(current.artwork).toEqual(initial.artwork);
    expect(current.scroll).toBe(initial.scroll);
    expect(current.index).toBe(initial.index);
    expect(current.maxScroll).toBe(initial.maxScroll);
    expect(current.chapterTops).toEqual(initial.chapterTops);
    expect(current.stage.y).toBe(0);
    expect(current.stage.height).toBe(height);
    expect(current.fillsBottom).toBe(true);
    expect(current.footer - initial.footer).toBe(height - stableHeight);
    expect(current.details - initial.details).toBe(height - stableHeight);
    if (height === 932)
      await page.screenshot({ path: "shots/mobile-toolbar-collapsed.png" });
  }
  await page.keyboard.press("End");
  await page.locator("#chapter-track button").last().click();
  await expect(page.locator("#stage")).toHaveAttribute("data-index", "11");
  for (const height of [812, 932]) {
    await page.setViewportSize({ width: 390, height });
    await settle(page);
    const last = await snapshot();
    expect(last.scroll).toBe(stableHeight * 11);
    expect(last.stage.y).toBe(0);
    expect(last.stage.height).toBe(height);
    expect(last.fillsBottom).toBe(true);
    await expect(
      page.getByRole("button", { name: "Next bike", exact: true }),
    ).toBeDisabled();
  }
});

test("capture desktop, mobile, collection and about layouts", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  await page.screenshot({ path: "shots/desktop-illustration.png" });
  for (const dialog of ["collection", "about"]) {
    await page.locator(`#open-${dialog}`).click();
    await page.screenshot({ path: `shots/${dialog}.png` });
    await page.keyboard.press("Escape");
  }
  for (const [width, height, name] of [
    [390, 844, "mobile-illustration"],
    [375, 667, "mobile-small"],
    [844, 390, "mobile-landscape"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await settle(page);
    await page.screenshot({ path: `shots/${name}.png` });
    if (width < 650)
      for (const dialog of ["collection", "about"]) {
        await page.locator(`#open-${dialog}`).click();
        await page.screenshot({ path: `shots/${name}-${dialog}.png` });
        await page.keyboard.press("Escape");
      }
  }
});

test("phones and the collection load the smaller image copies", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();
  await page.goto(test.info().project.use.baseURL!);
  await settle(page);
  expect(
    await page
      .locator("#bike-image")
      .evaluate((image: HTMLImageElement) => image.currentSrc),
  ).toMatch(/santa-cruz-solo-800\.webp$/);
  await page.locator("#open-collection").click();
  const card = page.locator(".collection-card img").last();
  await card.evaluate((image: HTMLImageElement) => image.decode());
  expect(
    await card.evaluate((image: HTMLImageElement) => image.currentSrc),
  ).toMatch(/-400\.webp$/);
  await context.close();
});

test.describe("touch navigation", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  test("vertical swipes over the bike scroll to another chapter", async ({
    page,
  }) => {
    await page.goto("/");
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
    await expect
      .poll(() => page.locator("#stage").getAttribute("data-index"))
      .not.toBe("0");
    await session.detach();
  });
  test("horizontal swipes step to the next and previous bike", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const session = await page.context().newCDPSession(page);
    const swipe = async (from: number, to: number) => {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: from, y: 500 }],
      });
      for (let i = 1; i <= 6; i++)
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: from + ((to - from) * i) / 6, y: 500 }],
        });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };
    await swipe(330, 60);
    await expect(page.locator("#stage")).toHaveAttribute("data-index", "1");
    await swipe(60, 330);
    await expect(page.locator("#stage")).toHaveAttribute("data-index", "0");
    await session.detach();
  });
});
