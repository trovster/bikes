import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import type { Material } from "three";
import { clamp } from "./state.ts";

export const componentOffsets = {
  frame: [0, 0, 0],
  rearWheel: [-0.75, -0.12, 0.2],
  frontWheel: [0.75, -0.12, 0.2],
  fork: [0.55, 0.16, -0.4],
  cockpit: [0.3, 0.58, -0.12],
  saddle: [-0.18, 0.65, 0],
  drivetrain: [-0.1, -0.4, 0.55],
} as const;
export type ComponentName = keyof typeof componentOffsets;
export interface BikeModel {
  root: Group;
  parts: Record<ComponentName, Group>;
  setExplosion(amount: number): void;
  setColour(colour: string): void;
  dispose(): void;
}

export function createPrototype(): BikeModel {
  const root = new Group();
  root.name = "bicycle-prototype";
  const paint = new MeshStandardMaterial({
    color: "#ff641b",
    roughness: 0.28,
    metalness: 0.66,
  });
  const rubber = new MeshStandardMaterial({
    color: "#171916",
    roughness: 0.9,
    metalness: 0.02,
  });
  const black = new MeshStandardMaterial({
    color: "#222520",
    roughness: 0.48,
    metalness: 0.4,
  });
  const silver = new MeshStandardMaterial({
    color: "#acb0a5",
    roughness: 0.25,
    metalness: 0.92,
  });
  const gold = new MeshStandardMaterial({
    color: "#bba06e",
    roughness: 0.25,
    metalness: 0.8,
  });
  const parts = Object.fromEntries(
    Object.keys(componentOffsets).map((name) => {
      const group = new Group();
      group.name = name;
      root.add(group);
      return [name, group];
    }),
  ) as Record<ComponentName, Group>;
  const v = (p: readonly number[]) => new Vector3(p[0], p[1], p[2] || 0);
  function mesh(group: Group, geometry: Mesh["geometry"], material: Material) {
    const item = new Mesh(geometry, material);
    item.castShadow = true;
    item.receiveShadow = true;
    group.add(item);
    return item;
  }
  function tube(
    group: Group,
    start: readonly number[],
    end: readonly number[],
    radius: number,
    material: Material,
  ) {
    const a = v(start),
      b = v(end),
      direction = b.clone().sub(a);
    const item = mesh(
      group,
      new CylinderGeometry(radius, radius, direction.length(), 10),
      material,
    );
    item.position.copy(a.add(b).multiplyScalar(0.5));
    item.quaternion.setFromUnitVectors(
      new Vector3(0, 1, 0),
      direction.normalize(),
    );
    return item;
  }
  function curved(
    group: Group,
    points: number[][],
    radius: number,
    material: Material,
    closed = false,
  ) {
    return mesh(
      group,
      new TubeGeometry(
        new CatmullRomCurve3(points.map(v), closed),
        closed ? 80 : 24,
        radius,
        6,
        closed,
      ),
      material,
    );
  }
  const rear = [-1.15, 0.64, 0],
    front = [1.18, 0.64, 0],
    bb = [-0.3, 0.57, 0],
    seat = [-0.58, 1.57, 0],
    head = [0.64, 1.62, 0],
    lowerHead = [0.75, 1.32, 0];
  tube(parts.frame, bb, seat, 0.043, paint);
  tube(parts.frame, seat, head, 0.044, paint);
  tube(parts.frame, bb, lowerHead, 0.06, paint);
  tube(parts.frame, head, lowerHead, 0.053, paint);
  for (const z of [-0.105, 0.105]) {
    tube(parts.frame, [-1.15, 0.64, z], [-0.3, 0.57, z * 0.7], 0.025, paint);
    tube(parts.frame, [-1.15, 0.64, z], [-0.58, 1.57, z * 0.25], 0.022, paint);
  }
  for (const [name, point] of [
    ["rearWheel", rear],
    ["frontWheel", front],
  ] as const) {
    const wheel = parts[name];
    const tyre = mesh(wheel, new TorusGeometry(0.557, 0.062, 12, 80), rubber);
    tyre.position.copy(v(point));
    for (const z of [-0.04, 0.04]) {
      const rim = mesh(wheel, new TorusGeometry(0.5, 0.014, 6, 72), silver);
      rim.position.set(point[0], point[1], z);
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        tube(
          wheel,
          [point[0], point[1], z * 1.8],
          [
            point[0] + Math.cos(angle) * 0.5,
            point[1] + Math.sin(angle) * 0.5,
            z,
          ],
          0.0027,
          silver,
        );
      }
    }
    tube(
      wheel,
      [point[0], point[1], -0.12],
      [point[0], point[1], 0.12],
      0.043,
      silver,
    );
    const rotor = mesh(wheel, new TorusGeometry(0.125, 0.009, 5, 40), silver);
    rotor.position.set(point[0], point[1], 0.11);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      tube(
        wheel,
        [point[0], point[1], 0.11],
        [point[0] + Math.cos(a) * 0.125, point[1] + Math.sin(a) * 0.125, 0.11],
        0.008,
        silver,
      );
    }
  }
  for (const z of [-0.105, 0.105]) {
    tube(parts.fork, [0.75, 1.32, z], [1.18, 0.64, z], 0.034, black);
    tube(parts.fork, [0.75, 1.32, z], [0.95, 1.0, z], 0.025, gold);
  }
  tube(parts.fork, [0.75, 1.31, -0.12], [0.75, 1.31, 0.12], 0.035, black);
  tube(parts.cockpit, head, [0.58, 1.86, 0], 0.033, black);
  tube(parts.cockpit, [0.58, 1.86, 0], [0.82, 1.88, 0], 0.032, black);
  curved(
    parts.cockpit,
    [
      [0.82, 1.88, -0.42],
      [0.78, 1.86, -0.22],
      [0.82, 1.88, 0],
      [0.78, 1.86, 0.22],
      [0.82, 1.88, 0.42],
    ],
    0.023,
    black,
  );
  for (const z of [-1, 1])
    tube(
      parts.cockpit,
      [0.82, 1.88, z * 0.31],
      [0.82, 1.88, z * 0.46],
      0.032,
      rubber,
    );
  curved(
    parts.cockpit,
    [
      [0.8, 1.86, 0.23],
      [1.0, 1.6, 0.25],
      [0.81, 1.28, 0.12],
    ],
    0.006,
    rubber,
  );
  tube(parts.saddle, seat, [-0.71, 1.94, 0], 0.027, black);
  tube(parts.saddle, [-0.84, 1.94, -0.05], [-0.5, 1.94, -0.05], 0.009, silver);
  const shape = new Shape();
  shape.moveTo(-0.25, -0.105);
  shape.quadraticCurveTo(-0.31, 0, -0.25, 0.105);
  shape.lineTo(-0.08, 0.1);
  shape.lineTo(0.22, 0.035);
  shape.quadraticCurveTo(0.28, 0, 0.22, -0.035);
  shape.lineTo(-0.08, -0.1);
  shape.closePath();
  const saddle = mesh(
    parts.saddle,
    new ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.016,
      bevelThickness: 0.012,
    }),
    rubber,
  );
  saddle.rotation.x = -Math.PI / 2;
  saddle.position.set(-0.75, 1.975, 0);
  const ring = mesh(
    parts.drivetrain,
    new CylinderGeometry(0.17, 0.17, 0.024, 40),
    black,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(-0.3, 0.57, 0.15);
  const sprocket = mesh(
    parts.drivetrain,
    new CylinderGeometry(0.11, 0.11, 0.06, 32),
    silver,
  );
  sprocket.rotation.x = Math.PI / 2;
  sprocket.position.set(-1.15, 0.64, 0.16);
  curved(
    parts.drivetrain,
    [
      [-0.3, 0.74, 0.17],
      [-1.15, 0.75, 0.17],
      [-1.26, 0.64, 0.17],
      [-1.15, 0.53, 0.17],
      [-0.3, 0.4, 0.17],
      [-0.13, 0.57, 0.17],
    ],
    0.009,
    silver,
    true,
  );
  tube(parts.drivetrain, [-0.3, 0.57, 0.2], [-0.13, 0.37, 0.2], 0.02, silver);
  tube(parts.drivetrain, [-0.3, 0.57, -0.2], [-0.47, 0.77, -0.2], 0.02, silver);
  for (const [x, y, z] of [
    [-0.13, 0.37, 0.29],
    [-0.47, 0.77, -0.29],
  ]) {
    const pedal = mesh(
      parts.drivetrain,
      new BoxGeometry(0.16, 0.035, 0.16),
      black,
    );
    pedal.position.set(x, y, z);
  }
  const rest = Object.fromEntries(
    Object.entries(parts).map(([name, group]) => [
      name,
      group.position.clone(),
    ]),
  ) as Record<ComponentName, Vector3>;
  return {
    root,
    parts,
    setExplosion(amount) {
      const value = clamp(amount, 0, 1);
      for (const name of Object.keys(parts) as ComponentName[])
        parts[name].position
          .copy(rest[name])
          .addScaledVector(v(componentOffsets[name]), value);
      root.updateMatrixWorld(true);
    },
    setColour(colour) {
      paint.color.set(colour);
    },
    dispose() {
      const geometries = new Set<Mesh["geometry"]>();
      root.traverse((child) => {
        if (child instanceof Mesh) geometries.add(child.geometry);
      });
      geometries.forEach((geometry) => geometry.dispose());
      [paint, rubber, black, silver, gold].forEach((material) =>
        material.dispose(),
      );
    },
  };
}
