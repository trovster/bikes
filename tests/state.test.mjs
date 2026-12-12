import test from "node:test";
import assert from "node:assert/strict";
import { nearestChapter, updateState } from "../src/state.ts";

test("bike navigation clamps at either end and ignores the current or invalid chapter", () => {
  const previous = { index: 2 };
  assert.deepEqual(updateState(previous, { type: "select", index: 99 }, 12), {
    index: 11,
  });
  assert.deepEqual(updateState(previous, { type: "select", index: -1 }, 12), {
    index: 0,
  });
  assert.deepEqual(updateState(previous, { type: "select", index: NaN }, 12), {
    index: 0,
  });
  assert.equal(
    updateState(previous, { type: "select", index: 2 }, 12),
    previous,
    "scrolling inside the same chapter must not re-render the bike",
  );
});

test("native scroll selects the nearest real chapter, including resized and short viewports", () => {
  assert.equal(nearestChapter(-100, [0, 800, 1600]), 0);
  assert.equal(nearestChapter(401, [0, 800, 1600]), 1);
  assert.equal(nearestChapter(1201, [0, 800, 1600]), 2);
  assert.equal(nearestChapter(1800, [0, 720, 1440, 2160]), 2);
  assert.equal(nearestChapter(9999, [0, 480, 960]), 2);
});
