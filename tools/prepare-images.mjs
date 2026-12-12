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
await fs.mkdir(path.join(root, "public/bikes"), { recursive: true });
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
  const out = path.join(root, "public/bikes", `${bike.id}.webp`);
  const composite = await sharp({
    create: {
      width,
      height: height + padding * 2,
      channels: 4,
      background: "#00000000",
    },
  })
    .composite([
      {
        input: parts[0],
        left: offset + Math.round(rear * w),
        top: height - wheel + padding,
      },
      {
        input: parts[1],
        left: offset + Math.round(front * w),
        top: height - wheel + padding,
      },
      { input: parts[2], left: offset, top: padding },
    ])
    .png()
    .toBuffer();
  // Sharp resizes its input before compositing, regardless of call order. Start
  // a second pipeline so sprite registration is preserved before downsampling.
  for (const size of [...imageWidths, 1600]) {
    const file = size === 1600 ? out : out.replace(".webp", `-${size}.webp`);
    await sharp(composite)
      .resize({ width: size })
      .webp({ quality: size === 1600 ? 90 : 82, effort: 6 })
      .toFile(file);
    console.log(
      `${path.basename(file)}: ${Math.round((await fs.stat(file)).size / 1024)} KB`,
    );
  }
}

// Ordinary builds use the committed images and never need the source collection.
const { renderBranding } = await import("./render-branding.mjs");
await renderBranding();
