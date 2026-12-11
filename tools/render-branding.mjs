import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bikes, bikeImage } from "../src/bikes.ts";
import { loadTypeface } from "./typeface.mjs";

const root = path.resolve(import.meta.dirname, "..");
const pub = (name) => path.join(root, "public", name);
const ORANGE = "#ff713d";
const WHITE = "#eeeae4";
const BACKGROUND = "#111211";

export async function renderBranding() {
  const face = await loadTypeface(pub("fonts/barlow-condensed-extrabold.ttf"));
  const my = face.layout("MY", () => ORANGE);
  const bikesText = face.layout("BIKES", () => WHITE);
  const lineGap = 90;
  const scale = Math.min(
    432 / Math.max(my.width, bikesText.width),
    448 / (my.height + bikesText.height + lineGap),
  );
  const top = (512 - (my.height + bikesText.height + lineGap) * scale) / 2;
  const row = (line, y) =>
    `<g transform="translate(${(512 - line.width * scale) / 2} ${y + line.top * scale}) scale(${scale} ${-scale})">${line.paths}</g>`;
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="MY BIKES"><rect width="512" height="512" fill="${BACKGROUND}"/>${row(my, top)}${row(bikesText, top + (my.height + lineGap) * scale)}</svg>`;
  await fs.writeFile(pub("favicon.svg"), `${iconSvg}\n`);
  const master = await sharp(Buffer.from(iconSvg)).png().toBuffer();
  const pngs = new Map();
  for (const size of [16, 32, 48, 192, 512]) {
    const png = await sharp(master).resize(size, size).png().toBuffer();
    pngs.set(size, png);
    await fs.writeFile(
      pub(size <= 48 ? `favicon-${size}.png` : `icon-${size}.png`),
      png,
    );
  }
  await sharp(master)
    .resize(180, 180)
    .removeAlpha()
    .png()
    .toFile(pub("apple-touch-icon.png"));
  const sizes = [16, 32, 48];
  const header = Buffer.alloc(6 + sizes.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((size, index) => {
    const entry = 6 + index * 16;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(pngs.get(size).length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += pngs.get(size).length;
  });
  await fs.writeFile(
    pub("favicon.ico"),
    Buffer.concat([header, ...sizes.map((size) => pngs.get(size))]),
  );

  const tiles = bikes
    .slice(0, 4)
    .map((bike, i) => ({
      bike,
      x: 32 + (i % 2) * 578,
      y: 28 + Math.floor(i / 2) * 297,
    }));
  const images = await Promise.all(
    tiles.map(async ({ bike, x, y }) => {
      const input = await sharp(pub(bikeImage(bike).slice(1)))
        .resize({ width: 520, height: 245, fit: "inside" })
        .png()
        .toBuffer();
      const { width, height } = await sharp(input).metadata();
      return {
        input,
        left: x + Math.round((558 - width) / 2),
        top: y + Math.round((277 - height) / 2),
      };
    }),
  );
  await sharp({
    create: { width: 1200, height: 630, channels: 3, background: "#000000" },
  })
    .composite(images)
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(pub("og-image.png"));
  console.log(
    "Rendered Barlow Condensed favicons and the four-bike social image on plain black.",
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await renderBranding();
