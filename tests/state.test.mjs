import test from "node:test";
import assert from "node:assert/strict";
import { nearestChapter, updateState } from "../src/state.ts";

test("bike navigation clamps at either end, preserves display mode and clears explosion", () => {
  const previous = { index: 2, mode: "prototype", explosion: 0.8 };
  assert.deepEqual(updateState(previous, { type: "select", index: 99 }, 12), {
    index: 11,
    mode: "prototype",
    explosion: 0,
  });
  assert.deepEqual(updateState(previous, { type: "select", index: -1 }, 12), {
    index: 0,
    mode: "prototype",
    explosion: 0,
  });
  assert.equal(
    updateState(previous, { type: "select", index: 2 }, 12),
    previous,
    "scrolling inside the same chapter must not reset the explosion",
  );
});

test("changing display mode clears explosion and invalid slider input remains bounded", () => {
  const state = { index: 4, mode: "prototype", explosion: 1 };
  assert.deepEqual(
    updateState(state, { type: "mode", mode: "illustration" }, 12),
    { index: 4, mode: "illustration", explosion: 0 },
  );
  for (const [amount, expected] of [
    [NaN, 0],
    [Infinity, 0],
    [-1, 0],
    [0.47, 0.47],
    [2, 1],
  ])
    assert.equal(
      updateState(state, { type: "explode", amount }, 12).explosion,
      expected,
    );
});

test("native scroll selects the nearest real chapter, including resized and short viewports", () => {
  assert.equal(nearestChapter(-100, [0, 800, 1600]), 0);
  assert.equal(nearestChapter(401, [0, 800, 1600]), 1);
  assert.equal(nearestChapter(1201, [0, 800, 1600]), 2);
  assert.equal(nearestChapter(1800, [0, 720, 1440, 2160]), 2);
  assert.equal(nearestChapter(9999, [0, 480, 960]), 2);
});
