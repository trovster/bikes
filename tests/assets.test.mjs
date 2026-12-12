import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { stat } from "node:fs/promises";
import {
  bikes,
  bikeImage,
  bikeSrcset,
  imageWidths,
  wheelImage,
} from "../src/bikes.ts";
import layers from "../src/layers.json" with { type: "json" };

test("all twelve bike placeholders are independent, transparent, web-sized images", async () => {
  assert.equal(bikes.length, 12);
  assert.equal(new Set(bikes.map((bike) => bike.id)).size, 12);
  for (const bike of bikes) {
    const file = new URL(`../public${bikeImage(bike)}`, import.meta.url);
    const image = sharp(file.pathname);
    const info = await image.metadata();
    assert.equal(info.format, "webp");
    assert.equal(info.width, 1600);
    assert.equal(
      info.hasAlpha,
      true,
      `${bike.id} must not cover the typography with an opaque background`,
    );
    assert.ok(
      (await stat(file)).size < 350_000,
      `${bike.id} exceeds the placeholder download budget`,
    );
    assert.equal(info.exif, undefined);
    const corner = await image
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .raw()
      .toBuffer();
    assert.equal(corner[3], 0);
    for (const edge of [
      { left: 0, top: 0, width: info.width, height: 1 },
      { left: 0, top: info.height - 1, width: info.width, height: 1 },
      { left: 0, top: 0, width: 1, height: info.height },
      { left: info.width - 1, top: 0, width: 1, height: info.height },
    ]) {
      const pixels = await sharp(file.pathname).extract(edge).raw().toBuffer();
      let maxAlpha = 0;
      for (let i = 3; i < pixels.length; i += 4)
        maxAlpha = Math.max(maxAlpha, pixels[i]);
      assert.equal(
        maxAlpha,
        0,
        `${bike.id} must have transparent margins on every side, without clipped wheels`,
      );
    }
  }
});

test("each bike has smaller srcset copies at their stated widths", async () => {
  for (const bike of bikes) {
    let previous = 0;
    for (const width of imageWidths) {
      const file = new URL(
        `../public/bikes/${bike.id}-${width}.webp`,
        import.meta.url,
      ).pathname;
      const info = await sharp(file).metadata();
      assert.equal(info.format, "webp");
      assert.equal(info.width, width, `${bike.id}-${width}`);
      assert.equal(info.hasAlpha, true);
      const { size } = await stat(file);
      assert.ok(size > previous, `${bike.id}-${width} must grow with width`);
      previous = size;
    }
    assert.match(bikeSrcset(bike), new RegExp(`${bike.id}-400\\.webp 400w`));
  }
});

test("each bike's frame and wheel layers line up with the complete bike", async () => {
  const meta = (src) =>
    sharp(new URL(`../public${src}`, import.meta.url).pathname).metadata();
  for (const bike of bikes) {
    const whole = await meta(bikeImage(bike));
    const frame = await meta(bikeImage(bike, "frame/"));
    assert.deepEqual([frame.width, frame.height], [whole.width, whole.height]);
    const { ratio, wheels } = layers[bike.id];
    assert.ok(Math.abs(frame.width / frame.height - ratio) < 0.005, bike.id);
    assert.equal(wheels.length, 2);
    for (const name of ["back", "front"]) {
      const wheel = await meta(wheelImage(bike, name));
      assert.equal(wheel.hasAlpha, true);
      assert.equal(
        wheel.width,
        wheel.height,
        `${bike.id} ${name} wheel is square`,
      );
    }
  }
});
