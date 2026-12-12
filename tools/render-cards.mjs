// Square 1000 × 1000 PNG cards of each bike on the showroom stage, without the
// interface, rendered from the running site so they follow the current design.
// Each bike also gets a "-text" card, in text/, with its category below the bike.
//   npm run cards                  writes shots/cards/
//   npm run cards -- /some/folder  writes there instead
// BIKES_BASE_URL picks another running site, as for the browser tests.
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { bikes } from "../src/bikes.ts";

const root = path.resolve(import.meta.dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "shots/cards"));
const base = process.env.BIKES_BASE_URL || "https://bikes.trovster.test";
await fs.mkdir(path.join(out, "text"), { recursive: true });

// The card layout: title and bike fill the square, tyres on one line. Added
// before main.ts runs, so the title fitting sees it.
const css = `
  .header, .chapter-label, .side-note, .bike-info, .navigation, .stage-footer, .skip-link { visibility: hidden !important; }
  .stage .title-wrap { inset: 190px 3% auto; }
  .stage .display-title, .stage .display-title.is-long { font-size: 360px; }
  .stage .bike-stage { inset: 265px 60px auto; height: 513px; align-items: flex-end; }
  .card-text { position: absolute; z-index: 5; inset: 835px 0 auto; text-align: center; font-size: 13px; letter-spacing: 6px; }
`;
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1000, height: 1000 },
  ignoreHTTPSErrors: true,
});
await context.addInitScript((css) => {
  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
  });
}, css);
for (const [i, bike] of bikes.entries()) {
  // A fresh page per bike: changing only the hash would play the roll-in.
  const page = await context.newPage();
  await page.goto(`${base}/#${bike.id}`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll(".bike-art img")].map((img) =>
        img.decode(),
      ),
    );
    // Let the title's colour transition (and any animation) finish.
    await new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    );
    await Promise.all(document.getAnimations().map((a) => a.finished));
  });
  const name = `${String(i + 1).padStart(2, "0")}-${bike.id}`;
  for (const file of [
    path.join(out, `${name}.png`),
    path.join(out, "text", `${name}-text.png`),
  ]) {
    if (file.endsWith("-text.png"))
      await page.evaluate((category) => {
        const text = document.createElement("span");
        text.className = "eyebrow card-text";
        text.textContent = category; // uppercased by .eyebrow
        document.getElementById("stage").append(text);
      }, bike.category);
    await page.screenshot({ path: file });
    console.log(path.relative(process.cwd(), file));
  }
  await page.close();
}
await browser.close();
