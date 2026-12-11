import "./style.css";
import { bikes, bikeImage, bikeName } from "./bikes.ts";
import {
  nearestChapter,
  updateState,
  type DisplayMode,
  type ShowroomState,
} from "./state.ts";
import type { BikeStage } from "./viewer.ts";

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw Error(`Missing element: ${id}`);
  return result as T;
}
const stage = element("stage");
const image = element<HTMLImageElement>("bike-image");
const modelHost = element("model-host");
const illustrationButton = element<HTMLButtonElement>("illustration-mode");
const prototypeButton = element<HTMLButtonElement>("prototype-mode");
const previousButton = element<HTMLButtonElement>("previous-bike");
const nextButton = element<HTMLButtonElement>("next-bike");
const explosion = element<HTMLInputElement>("explosion");
const explodeButton = element<HTMLButtonElement>("explode-button");
const collection = element<HTMLDialogElement>("collection-dialog");
const about = element<HTMLDialogElement>("about-dialog");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const number = (i: number) => String(i + 1).padStart(2, "0");
const hashIndex = () =>
  bikes.findIndex((bike) => `#${bike.id}` === location.hash);
let state: ShowroomState = {
  index: Math.max(0, hashIndex()),
  mode: "illustration",
  explosion: 0,
};
let viewer: BikeStage | undefined;
let viewerPromise: Promise<void> | undefined;
let disposed = false;
let webglUnavailable = false;
let scrollFrame = 0;
let initialScroll = true;
const events = new AbortController();
const on = <K extends keyof HTMLElementEventMap>(
  el: HTMLElement,
  name: K,
  handler: (event: HTMLElementEventMap[K]) => void,
) => el.addEventListener(name, handler, { signal: events.signal });

element("chapters").innerHTML = bikes
  .map((bike) => `<div class="chapter" id="${bike.id}"></div>`)
  .join("");
const chapters = [...document.querySelectorAll<HTMLElement>(".chapter")];
element("chapter-track").innerHTML = bikes
  .map(
    (bike, i) =>
      `<button type="button" class="chapter-dot" data-bike="${i}" aria-label="Show ${bikeName(bike)}${bike.id.includes("lapierre") ? `, ${bike.category.split(" / ")[1]}` : ""}" title="${bikeName(bike)}"></button>`,
  )
  .join("");
element("collection-grid").innerHTML = bikes
  .map(
    (bike, i) =>
      `<button type="button" class="collection-card" data-bike="${i}" style="--bike-accent:${bike.accent}"><span class="card-number">${number(i)}</span><img src="${bikeImage(bike)}" width="1600" height="980" alt="" loading="lazy" /><span class="card-name">${bikeName(bike)}</span><span class="card-category">${bike.category}</span></button>`,
  )
  .join("");

function navigate(index: number, smooth = true) {
  const next = Math.min(bikes.length - 1, Math.max(0, index));
  const top = chapters[next].getBoundingClientRect().top + window.scrollY;
  window.scrollTo({
    top,
    behavior: smooth && !motion.matches ? "smooth" : "instant",
  });
  if (!smooth || motion.matches) select(next);
}

function select(index: number) {
  const next = updateState(state, { type: "select", index }, bikes.length);
  if (next === state) return;
  state = next;
  renderBike();
  renderControls();
  viewer?.setBike(bikes[state.index]);
  viewer?.setExplosion(0, false);
}

function renderBike(animate = true) {
  const bike = bikes[state.index];
  document.documentElement.style.setProperty("--accent", bike.accent);
  element("brand").textContent = bike.brand;
  const title = element("display-title");
  title.textContent = bike.model;
  title.classList.toggle("is-long", bike.model.length >= 8);
  element("bike-name").textContent = bikeName(bike);
  element("category").textContent = bike.category;
  element("headline").textContent = bike.headline;
  element("description").textContent = bike.description;
  element<HTMLAnchorElement>("story-link").href =
    `https://www.trovster.com/loves/cycling/${bike.source}`;
  element("current-number").textContent = number(state.index);
  element("chapter-label").textContent =
    `${number(state.index)} — THE COLLECTION`;
  element("scroll-hint").textContent =
    state.index === bikes.length - 1
      ? "The last chapter"
      : "Scroll to discover";
  element("announcement").textContent =
    `${state.index + 1} of ${bikes.length}: ${bikeName(bike)}. ${bike.category}.`;
  image.src = bikeImage(bike);
  image.alt = `${bikeName(bike)} bicycle illustration. ${bike.category}.`;
  stage.dataset.index = String(state.index);
  previousButton.disabled = state.index === 0;
  nextButton.disabled = state.index === bikes.length - 1;
  document
    .querySelectorAll<HTMLButtonElement>("[data-bike]")
    .forEach((button) => {
      const active = Number(button.dataset.bike) === state.index;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  if (location.hash !== `#${bike.id}`)
    history.replaceState(null, "", `#${bike.id}`);
  if (animate && !motion.matches) {
    const target = element("bike-stage");
    target.classList.remove("is-changing");
    void target.offsetWidth;
    target.classList.add("is-changing");
  }
  [state.index - 1, state.index + 1].forEach((i) => {
    if (bikes[i]) {
      const next = new Image();
      next.src = bikeImage(bikes[i]);
    }
  });
}

function renderControls() {
  const prototype = state.mode === "prototype";
  stage.dataset.mode = state.mode;
  stage.dataset.explosion = String(state.explosion);
  image.hidden = prototype;
  modelHost.hidden = !prototype;
  element("model-label").hidden = !prototype;
  element("explode-controls").hidden = !prototype;
  element("component-labels").hidden = !prototype || state.explosion < 0.6;
  element("component-labels").setAttribute("aria-hidden", "true");
  element("bike-stage").setAttribute(
    "aria-label",
    `${bikeName(bikes[state.index])}: ${prototype ? "generic 3D bicycle prototype" : "illustration"}`,
  );
  illustrationButton.setAttribute("aria-pressed", String(!prototype));
  prototypeButton.setAttribute("aria-pressed", String(prototype));
  illustrationButton.classList.toggle("is-selected", !prototype);
  prototypeButton.classList.toggle("is-selected", prototype);
  element("interaction-hint").textContent = prototype
    ? "Drag to rotate · Scroll to explore"
    : webglUnavailable
      ? "3D unavailable · Enjoy the illustrations"
      : "An illustration from my collection";
  explosion.value = String(Math.round(state.explosion * 100));
  explosion.setAttribute(
    "aria-valuetext",
    `${Math.round(state.explosion * 100)} percent separated`,
  );
  explodeButton.innerHTML =
    state.explosion > 0
      ? '<span aria-hidden="true">↙</span> Assemble bike'
      : '<span aria-hidden="true">↗</span> Explode bike';
  explodeButton.setAttribute("aria-pressed", String(state.explosion > 0));
  viewer?.setActive(prototype && !collection.open && !about.open);
}

function fail3D() {
  webglUnavailable = true;
  viewer?.dispose();
  viewer = undefined;
  prototypeButton.disabled = true;
  prototypeButton.title =
    "3D is unavailable in this browser. The illustrations remain available.";
  state = updateState(
    state,
    { type: "mode", mode: "illustration" },
    bikes.length,
  );
  renderControls();
  element("loading-message").hidden = true;
  stage.dataset.loading = "false";
  element("interaction-hint").textContent =
    "3D unavailable · Enjoy the illustrations";
  element("announcement").textContent =
    "3D is unavailable in this browser. Showing the bike illustration.";
}

async function setMode(mode: DisplayMode) {
  state = updateState(state, { type: "mode", mode }, bikes.length);
  renderControls();
  if (mode === "illustration") {
    element("loading-message").hidden = true;
    return;
  }
  if (!viewerPromise) {
    element("loading-message").hidden = false;
    stage.dataset.loading = "true";
    viewerPromise = import("./viewer.ts")
      .then(({ createBikeStage }) => {
        if (disposed) return;
        viewer = createBikeStage(modelHost, fail3D);
        viewer.setBike(bikes[state.index]);
      })
      .catch(fail3D)
      .finally(() => {
        element("loading-message").hidden = true;
        stage.dataset.loading = "false";
        renderControls();
      });
  }
  await viewerPromise;
  if (disposed || !viewer || state.mode !== "prototype") return;
  viewer.resetView();
  viewer.setExplosion(state.explosion, false);
  renderControls();
}

function setExplosion(amount: number, animate = true) {
  state = updateState(state, { type: "explode", amount }, bikes.length);
  viewer?.setExplosion(state.explosion, animate && !motion.matches);
  renderControls();
}

document.querySelectorAll<HTMLButtonElement>("[data-bike]").forEach((button) =>
  on(button, "click", () => {
    collection.close();
    navigate(Number(button.dataset.bike));
  }),
);
on(previousButton, "click", () => navigate(state.index - 1));
on(nextButton, "click", () => navigate(state.index + 1));
on(illustrationButton, "click", () => {
  void setMode("illustration");
});
on(prototypeButton, "click", () => {
  void setMode("prototype");
});
on(explodeButton, "click", () => setExplosion(state.explosion > 0 ? 0 : 1));
on(explosion, "input", () =>
  setExplosion(Number(explosion.value) / 100, false),
);
on(element("reset-view"), "click", () => {
  viewer?.resetView();
  setExplosion(0);
});
on(document.querySelector<HTMLElement>(".skip-link")!, "click", (event) => {
  event.preventDefault();
  element("bike-details").focus({ preventScroll: true });
});
on(element("open-collection"), "click", () => {
  collection.showModal();
  renderControls();
});
on(element("open-about"), "click", () => {
  about.showModal();
  renderControls();
});
for (const dialog of [collection, about]) {
  dialog
    .querySelector<HTMLButtonElement>("[data-close]")!
    .addEventListener("click", () => dialog.close(), { signal: events.signal });
  on(dialog, "close", renderControls);
  on(dialog, "click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      dialog.close();
  });
}

window.addEventListener(
  "scroll",
  () => {
    if (scrollFrame || initialScroll) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const tops = chapters.map(
        (chapter) => chapter.getBoundingClientRect().top + window.scrollY,
      );
      select(nearestChapter(window.scrollY, tops));
    });
  },
  { passive: true, signal: events.signal },
);
window.addEventListener(
  "hashchange",
  () => {
    const index = hashIndex();
    if (index >= 0) navigate(index, false);
  },
  { signal: events.signal },
);
let chapterHeight = chapters[0].getBoundingClientRect().height;
window.addEventListener(
  "resize",
  () => {
    const nextHeight = chapters[0].getBoundingClientRect().height;
    if (Math.abs(nextHeight - chapterHeight) > 1) {
      chapterHeight = nextHeight;
      navigate(state.index, false);
    }
  },
  { signal: events.signal },
);
renderBike(false);
renderControls();
history.scrollRestoration = "manual";
navigate(state.index, false);
initialScroll = false;
stage.dataset.ready = "true";

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    disposed = true;
    events.abort();
    cancelAnimationFrame(scrollFrame);
    viewer?.dispose();
  });
