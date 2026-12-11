import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Mesh } from "three";
import { createPrototype, componentOffsets } from "../src/model.ts";

test("the prototype contains seven separate, visible component groups", () => {
  const bike = createPrototype();
  try {
    assert.equal(Object.keys(bike.parts).length, 7);
    for (const [name, part] of Object.entries(bike.parts)) {
      assert.equal(part.name, name);
      assert.ok(part.children.length > 0);
      const bounds = new Box3().setFromObject(part);
      assert.ok(!bounds.isEmpty());
      assert.ok(
        [...bounds.min.toArray(), ...bounds.max.toArray()].every(
          Number.isFinite,
        ),
      );
    }
    let meshes = 0;
    bike.root.traverse((item) => {
      if (item instanceof Mesh) meshes++;
    });
    assert.ok(
      meshes > 100,
      "wheels, spokes, frame tubes and controls must contain real geometry",
    );
  } finally {
    bike.dispose();
  }
});

test("exploding is deterministic and repeated assembly restores every original transform exactly", () => {
  const bike = createPrototype();
  try {
    const original = Object.fromEntries(
      Object.entries(bike.parts).map(([name, part]) => [
        name,
        part.matrix.toArray(),
      ]),
    );
    for (let i = 0; i < 100; i++) {
      bike.setExplosion(1);
      for (const [name, part] of Object.entries(bike.parts))
        assert.deepEqual(part.position.toArray(), componentOffsets[name]);
      bike.setExplosion(0.5);
      bike.setExplosion(0);
      for (const [name, part] of Object.entries(bike.parts))
        assert.deepEqual(part.matrix.toArray(), original[name]);
    }
    bike.setExplosion(NaN);
    assert.ok(
      bike.root.children.every((part) =>
        part.position.toArray().every(Number.isFinite),
      ),
    );
  } finally {
    bike.dispose();
  }
});
