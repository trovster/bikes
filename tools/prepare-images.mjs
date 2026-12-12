import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { bikes, imageWidths } from "../src/bikes.ts";

// These registrations come from the original bike carousel's per-bike CSS.
const registration = {
  "santa-cruz-solo": [0.133, -0.23, 0.685],
  "orbea-wild-fs": [0.115, -0.23, 0.685],
  "canyon-roadlite": [0.136, -0.2, 0.66],
  "van-rysel-grvl-af": [0.115, -0.23, 0.685],
  "timetry-dirt-jump": [0.215, -0.23, 0.685],
  "stanton-slackline": [0.109, -0.23, 0.684],
  "blank-ammo-bmx": [0.255, -0.265, 0.68],
  "charge-plug": [0.158, -0.265, 0.645],
  "lapierre-zesty-silver": [0.135, -0.23, 0.685],
  "lapierre-zesty-black": [0.135, -0.23, 0.685],
  "canyon-nerve-al-fr": [0.152, -0.23, 0.685],
  "mondraker-finalist-pro-sl": [0.13, -0.23, 0.685],
};

const root = path.resolve(import.meta.dirname, "..");
const source = path.resolve(
  process.argv[2] ||
    path.join(root, "../trovster.com/resources/assets/img/bikes"),
);
for (const dir of ["frame", "wheel"])
  await fs.mkdir(path.join(root, "public/bikes", dir), { recursive: true });
const layers = {};
const w = 1100,
  wheel = Math.round(w * 0.6),
  padding = 45;
for (const bike of bikes) {
  const dir = path.join(source, bike.id);
  const [pad, rear, front] = registration[bike.id];
  const metadata = await sharp(path.join(dir, "frame.png")).metadata();
  const frameHeight = Math.round((w * metadata.height) / metadata.width);
  const height = frameHeight + Math.round(pad * w);
  const offset = Math.ceil(-rear * w) + padding;
  const width = Math.ceil((front + 0.6 - rear) * w) + padding * 2;
  const parts = await Promise.all(
    ["wheel-back.png", "wheel-front.png", "frame.png"].map((name, i) =>
      sharp(path.join(dir, name))
        .resize({ width: i === 2 ? w : wheel })
        .png()
        .toBuffer(),
    ),
  );
  const wheelLeft = [rear, front].map((x) => offset + Math.round(x * w));
  const wheelTop = height - wheel + padding;
  const canvasHeight = height + padding * 2;
  const frameLayer = { input: parts[2], left: offset, top: padding };
  const canvas = (layers) =>
    sharp({
      create: {
        width,
        height: canvasHeight,
        channels: 4,
        background: "#00000000",
      },
    })
      .composite(layers)
      .png()
      .toBuffer();
  const composite = await canvas([
    ...wheelLeft.map((left, i) => ({ input: parts[i], left, top: wheelTop })),
    frameLayer,
  ]);
  // The stage draws the frame and wheels as separate layers so the wheels can roll.
  const frame = await canvas([frameLayer]);
  // Sharp resizes its input before compositing, regardless of call order. Start
  // a second pipeline so sprite registration is preserved before downsampling.
  for (const [input, dir] of [
    [composite, "public/bikes"],
    [frame, "public/bikes/frame"],
  ])
    for (const size of [...imageWidths, 1600]) {
      const file = path.join(
        root,
        dir,
        size === 1600 ? `${bike.id}.webp` : `${bike.id}-${size}.webp`,
      );
      await sharp(input)
        .resize({ width: size })
        .webp({ quality: size === 1600 ? 90 : 82, effort: 6 })
        .toFile(file);
      console.log(
        `${path.relative(root, file)}: ${Math.round((await fs.stat(file)).size / 1024)} KB`,
      );
    }
  // One wheel size, matching its scale in the 1600 px frame.
  for (const name of ["back", "front"])
    await sharp(path.join(dir, `wheel-${name}.png`))
      .resize({ width: Math.round((wheel * 1600) / width) })
      .webp({ quality: 82, effort: 6 })
      .toFile(path.join(root, "public/bikes/wheel", `${bike.id}-${name}.webp`));
  const pct = (n, of) => +((n / of) * 100).toFixed(3);
  layers[bike.id] = {
    ratio: +(width / canvasHeight).toFixed(5),
    // [left, top, diameter] as percentages of the frame layer's width/height.
    wheels: wheelLeft.map((left) => [
      pct(left, width),
      pct(wheelTop, canvasHeight),
      pct(wheel, width),
    ]),
  };
}
await fs.writeFile(
  path.join(root, "src/layers.json"),
  JSON.stringify(layers, null, 2) + "\n",
);

// Ordinary builds use the committed images and never need the source collection.
const { renderBranding } = await import("./render-branding.mjs");
await renderBranding();
