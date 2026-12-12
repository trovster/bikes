import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { bikes, bikeImage } from "../src/bikes.ts";
import { loadTypeface } from "./typeface.mjs";

const root = path.resolve(import.meta.dirname, "..");
const pub = (name) => path.join(root, "public", name);
const WHITE = "#eeeae4";
const BACKGROUND = "#111211";

export async function renderBranding() {
  const face = await loadTypeface(pub("fonts/barlow-condensed-extrabold.ttf"));
  const my = face.layout("MY", () => WHITE);
  const bikesText = face.layout("BIKES", () => WHITE);
  // MY is scaled up to the width of BIKES, so it stands taller above it.
  const ink = (line) => line.right - line.left;
  const grow = ink(bikesText) / ink(my);
  const lineGap = 90;
  const scale = Math.min(
    432 / ink(bikesText),
    448 / (my.height * grow + bikesText.height + lineGap),
  );
  const top =
    (512 - (my.height * grow + bikesText.height + lineGap) * scale) / 2;
  const row = (line, y, s = scale) =>
    `<g transform="translate(${(512 - ink(line) * s) / 2 - line.left * s} ${y + line.top * s}) scale(${s} ${-s})">${line.paths}</g>`;
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="MY BIKES"><rect width="512" height="512" fill="${BACKGROUND}"/>${row(my, top, scale * grow)}${row(bikesText, top + (my.height * grow + lineGap) * scale)}</svg>`;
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

  const twelve = bikes
    .map((bike) => bike.id)
    .filter((id) => id !== "santa-cruz-solo");
  twelve.splice(6, 0, "santa-cruz-solo");
  // Wheels apart: the step is wider than the (trimmed) bike.
  await renderSocial("og-image.png", ["santa-cruz-solo", "orbea-wild-fs"], {
    width: 560,
    step: 580,
    ground: 596,
  });
  await renderSocial("og-image-alt.png", twelve, {
    width: 560,
    step: 64,
    ground: 580,
    front: "santa-cruz-solo",
  });
  console.log(
    "Rendered white MY / BIKES favicons and the two- and twelve-bike social images.",
  );
}

// A 1200 × 630 social image: the TROVSTER label and MYBIKES title, as on the
// stage, behind a row of bikes standing on one ground line. Overlapping bikes
// stack towards the centre, with `front` on top.
async function renderSocial(file, ids, { width, step, ground, front }) {
  const [W, H, M] = [1200, 630, 400]; // M: margin for bikes running off the edge
  const face = await loadTypeface(pub("fonts/barlow-condensed-extrabold.ttf"));
  let x = 0,
    glyphTop = 0,
    paths = "";
  for (const character of "MYBIKES") {
    const glyph = face.layout(character, () => WHITE);
    paths += `<g transform="translate(${x} 0)">${glyph.paths}</g>`;
    x += glyph.width - 25; // the stage title's -0.025em tracking
    glyphTop = Math.max(glyphTop, glyph.top);
  }
  const titleWidth = 1080,
    titleTop = 78,
    s = titleWidth / (x + 25);
  // ponytail: the small label uses a system sans (as the stage's .brand does); outline it if it ever renders differently.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}"/>
    <text x="${W / 2 + 4.5}" y="${titleTop - 20}" text-anchor="middle" font-family="Helvetica Neue, Arial, sans-serif" font-weight="500" font-size="13" letter-spacing="9" fill="#b6b4aa">TROVSTER</text>
    <g transform="translate(${(W - titleWidth) / 2} ${titleTop + glyphTop * s}) scale(${s} ${-s})">${paths}</g></svg>`;
  const total = (ids.length - 1) * step;
  const placed = ids
    .map((id, i) => ({
      id,
      cx: W / 2 - total / 2 + i * step,
      d: Math.abs(i - (ids.length - 1) / 2),
    }))
    .sort((a, b) => (a.id === front) - (b.id === front) || b.d - a.d);
  const layers = [];
  for (const { id, cx } of placed) {
    const input = await sharp(pub(`bikes/${id}-1200.webp`))
      .trim({ threshold: 1 })
      .resize({ width })
      .png()
      .toBuffer();
    const { height } = await sharp(input).metadata();
    const shadow = await sharp(input)
      .extend({ top: 30, bottom: 30, left: 30, right: 30, background: "#0000" })
      .linear([0, 0, 0, 0.6], [0, 0, 0, 0])
      .blur(11)
      .png()
      .toBuffer();
    const left = Math.round(cx - width / 2) + M,
      top = Math.round(ground - height) + M;
    layers.push(
      { input: shadow, left: left - 30, top: top - 12 },
      { input, left, top },
    );
  }
  const canvas = await sharp(Buffer.from(svg))
    .extend({ top: M, bottom: M, left: M, right: M, background: "#000" })
    .composite(layers)
    .png()
    .toBuffer();
  await sharp(canvas)
    .extract({ left: M, top: M, width: W, height: H })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(pub(file));
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await renderBranding();
