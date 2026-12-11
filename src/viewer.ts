import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Mesh,
  SpotLight,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createPrototype } from "./model.ts";
import type { Bike } from "./bikes.ts";
import { clamp } from "./state.ts";

export interface BikeStage {
  setBike(bike: Bike): void;
  setActive(active: boolean): void;
  setExplosion(amount: number, animate?: boolean): void;
  resetView(): void;
  dispose(): void;
}

export function createBikeStage(
  host: HTMLElement,
  onFailure: () => void,
): BikeStage {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "Generic 3D bike prototype. Drag horizontally to rotate. Arrow keys rotate when focused. Scroll vertically to explore bikes.",
  );
  host.append(canvas);
  const events = new AbortController();
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  const camera = new PerspectiveCamera(32, 1, 0.05, 100);
  scene.add(new HemisphereLight(0xe6ebdf, 0x302a21, 2.2));
  const key = new DirectionalLight(0xfff0d9, 4.0);
  key.position.set(-3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.001;
  scene.add(key);
  const rim = new SpotLight(0xff713d, 45, 20, Math.PI / 3, 1, 1.4);
  rim.position.set(2, 4, -3);
  scene.add(rim);
  const fill = new DirectionalLight(0xdce8f2, 1.5);
  fill.position.set(4, 1, 3);
  scene.add(fill);
  const model = createPrototype();
  scene.add(model.root);
  const assembled = new Box3().setFromObject(model.root);
  const centre = assembled.getCenter(new Vector3());
  model.root.position.sub(centre);
  const floorGeometry = new PlaneGeometry(20, 20);
  const floorMaterial = new ShadowMaterial({ opacity: 0.25 });
  const floor = new Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = assembled.min.y - centre.y - 0.02;
  floor.receiveShadow = true;
  scene.add(floor);
  let active = false,
    disposed = false,
    targetExplosion = 0,
    displayedExplosion = 0;
  let yaw = 0.26,
    phi = 1.29,
    distance = 6,
    targetDistance = 6,
    lastFrame = performance.now();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function fit() {
    const bounds = new Box3().setFromObject(model.root);
    const vertical = (camera.fov * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    const normal = new Vector3(
      Math.sin(phi) * Math.sin(yaw),
      Math.cos(phi),
      Math.sin(phi) * Math.cos(yaw),
    );
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = new Vector3().crossVectors(normal, right);
    let required = 0;
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          const point = new Vector3(x, y - 0.05, z);
          required = Math.max(
            required,
            Math.abs(point.dot(right)) / Math.tan(horizontal) +
              point.dot(normal),
            Math.abs(point.dot(up)) / Math.tan(vertical) + point.dot(normal),
          );
        }
    targetDistance = required * 1.12;
  }
  function cameraPosition() {
    camera.position.set(
      distance * Math.sin(phi) * Math.sin(yaw),
      distance * Math.cos(phi),
      distance * Math.sin(phi) * Math.cos(yaw),
    );
    camera.lookAt(0, 0.05, 0);
  }
  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height || disposed) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    fit();
    distance = targetDistance;
    cameraPosition();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  function render() {
    const now = performance.now(),
      delta = Math.min((now - lastFrame) / 1000, 0.1);
    lastFrame = now;
    const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 10);
    if (Math.abs(displayedExplosion - targetExplosion) > 0.0001) {
      displayedExplosion += (targetExplosion - displayedExplosion) * blend;
      if (Math.abs(displayedExplosion - targetExplosion) < 0.001)
        displayedExplosion = targetExplosion;
      model.setExplosion(displayedExplosion);
      fit();
    }
    distance += (targetDistance - distance) * blend;
    cameraPosition();
    renderer.render(scene, camera);
  }
  function loop() {
    lastFrame = performance.now();
    renderer.setAnimationLoop(
      active && !document.hidden && !disposed ? render : null,
    );
  }
  document.addEventListener("visibilitychange", loop, {
    signal: events.signal,
  });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      onFailure();
    },
    { signal: events.signal },
  );
  let pointer:
    | {
        id: number;
        x: number;
        y: number;
        yaw: number;
        phi: number;
        touch: boolean;
        dragging: boolean;
      }
    | undefined;
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        yaw,
        phi,
        touch: event.pointerType === "touch",
        dragging: false,
      };
      if (event.pointerType !== "touch") {
        canvas.setPointerCapture(event.pointerId);
        canvas.focus({ preventScroll: true });
      }
    },
    { signal: events.signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x,
        dy = event.clientY - pointer.y;
      if (pointer.touch && !pointer.dragging) {
        if (Math.abs(dx) <= 6 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
        pointer.dragging = true;
        canvas.setPointerCapture(event.pointerId);
      }
      yaw = pointer.yaw - dx * 0.006;
      if (!pointer.touch) phi = clamp(pointer.phi - dy * 0.004, 0.55, 1.48);
      fit();
    },
    { signal: events.signal },
  );
  const release = () => {
    pointer = undefined;
  };
  canvas.addEventListener("pointerup", release, { signal: events.signal });
  canvas.addEventListener("pointercancel", release, { signal: events.signal });
  canvas.addEventListener("lostpointercapture", release, {
    signal: events.signal,
  });
  canvas.addEventListener(
    "keydown",
    (event) => {
      if (
        !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
          event.key,
        )
      )
        return;
      event.preventDefault();
      if (event.key === "Home") {
        yaw = 0.26;
        phi = 1.29;
      }
      if (event.key === "ArrowLeft") yaw -= 0.12;
      if (event.key === "ArrowRight") yaw += 0.12;
      if (event.key === "ArrowUp") phi = clamp(phi - 0.08, 0.55, 1.48);
      if (event.key === "ArrowDown") phi = clamp(phi + 0.08, 0.55, 1.48);
      fit();
    },
    { signal: events.signal },
  );
  resize();
  return {
    setBike(bike) {
      model.setColour(bike.paint);
      rim.color.set(bike.accent);
      displayedExplosion = targetExplosion = 0;
      model.setExplosion(0);
      yaw = 0.26;
      phi = 1.29;
      fit();
      distance = targetDistance;
    },
    setActive(value) {
      if (disposed) return;
      active = value;
      if (value) resize();
      loop();
    },
    setExplosion(amount, animate = true) {
      targetExplosion = clamp(amount, 0, 1);
      if (!animate || reducedMotion.matches) {
        displayedExplosion = targetExplosion;
        model.setExplosion(displayedExplosion);
        fit();
        distance = targetDistance;
      }
    },
    resetView() {
      yaw = 0.26;
      phi = 1.29;
      fit();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      events.abort();
      model.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      environment.dispose();
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
