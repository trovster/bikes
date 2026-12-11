import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { bikes } from "../src/bikes.ts";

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
  await sharp(composite)
    .resize({ width: 1600 })
    .webp({ quality: 90, effort: 6 })
    .toFile(out);
  console.log(`${bike.id}: ${Math.round((await fs.stat(out)).size / 1024)} KB`);
}

// Rendered assets are committed. Normal builds never need the source collection.
const hero = await sharp(path.join(root, "public/bikes/santa-cruz-solo.webp"))
  .resize({ width: 860 })
  .toBuffer();
const backdrop = Buffer.from(
  `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g"><stop stop-color="#49251c"/><stop offset="1" stop-color="#111211"/></radialGradient></defs><rect width="1200" height="630" fill="#111211"/><ellipse cx="600" cy="400" rx="620" ry="340" fill="url(#g)"/><text x="55" y="65" fill="#f2eee8" font-family="Arial,sans-serif" font-weight="bold" font-size="25" letter-spacing="5">TROVSTER / BIKES</text><text x="600" y="327" fill="#ff713d" font-family="Arial,sans-serif" font-weight="900" font-size="235" text-anchor="middle" letter-spacing="-12">SOLO</text><text x="55" y="590" fill="#d0c9be" font-family="Arial,sans-serif" font-size="18" letter-spacing="3">TWELVE BIKES. COUNTLESS MILES.</text></svg>`,
);
await sharp(backdrop)
  .composite([{ input: hero, left: 170, top: 155 }])
  .png()
  .toFile(path.join(root, "public/og-image.png"));
