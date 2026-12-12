import "./style.css";
import { bikes, bikeImage, bikeName, bikeSrcset, wheelImage } from "./bikes.ts";
import layerData from "./layers.json";
import { nearestChapter, updateState, type ShowroomState } from "./state.ts";
import { mountIcons } from "./icons.ts";

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw Error(`Missing element: ${id}`);
  return result as T;
}
const stage = element("stage");
const image = element<HTMLImageElement>("bike-image");
const art = element("bike-art");
const bikeStage = element("bike-stage");
const wheels = [...art.querySelectorAll<HTMLImageElement>(".bike-wheel")];
// Wheel [left, top, diameter] in % of the frame layer, from tools/prepare-images.mjs.
const layers: Record<string, { ratio: number; wheels: number[][] }> = layerData;
const previousButton = element<HTMLButtonElement>("previous-bike");
const nextButton = element<HTMLButtonElement>("next-bike");
const collection = element<HTMLDialogElement>("collection-dialog");
const about = element<HTMLDialogElement>("about-dialog");
const details = element("bike-details");
const displayTitle = element("display-title");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const number = (i: number) => String(i + 1).padStart(2, "0");
const hashIndex = () =>
  bikes.findIndex((bike) => `#${bike.id}` === location.hash);
let state: ShowroomState = {
  index: Math.max(0, hashIndex()),
  mode: "illustration",
  explosion: 0,
};
let scrollFrame = 0;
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
// Chapter offsets only change on resize: cache them so scrolling never forces layout.
let chapterTops: number[] = [];
const measureChapters = () =>
  (chapterTops = chapters.map(
    (chapter) => chapter.getBoundingClientRect().top + window.scrollY,
  ));
const sameName = (bike: (typeof bikes)[number]) =>
  bikes.filter((other) => bikeName(other) === bikeName(bike)).length > 1;
element("chapter-track").innerHTML = bikes
  .map(
    (bike, i) =>
      `<button type="button" class="chapter-dot" data-bike="${i}" aria-label="Show ${bikeName(bike)}${sameName(bike) ? `, ${bike.category.split(" / ")[1]}` : ""}" title="${bikeName(bike)}"></button>`,
  )
  .join("");
element("collection-grid").innerHTML = bikes
  .map(
    (bike, i) =>
      `<button type="button" class="collection-card" data-bike="${i}" style="--bike-accent:${bike.accent}"><span class="card-number">${number(i)}</span><img src="${bikeImage(bike)}" srcset="${bikeSrcset(bike)}" sizes="170px" width="1600" height="980" alt="" loading="lazy" decoding="async" /><span class="card-name">${bikeName(bike)}</span><span class="card-category">${bike.category}</span></button>`,
  )
  .join("");

function navigate(index: number, smooth = true) {
  const next = Math.min(bikes.length - 1, Math.max(0, index));
  window.scrollTo({
    top: chapterTops[next],
    behavior: smooth && !motion.matches ? "smooth" : "instant",
  });
  if (!smooth || motion.matches) select(next);
}

// A horizontal swipe's target: that bike follows the finger in, so the next
// one arrives from the right (rolling backwards).
let swipedTo = -1;

function select(index: number) {
  const direction =
    Math.sign(index - state.index) * (index === swipedTo ? -1 : 1);
  const next = updateState(state, { type: "select", index }, bikes.length);
  if (next === state) return;
  state = next;
  swipedTo = -1;
  renderBike(direction);
}

const preload = (src: string, srcset = "") => {
  const next = new Image();
  next.sizes = image.sizes;
  next.srcset = srcset;
  next.src = src;
  next.decode().catch(() => {});
};

// direction: 1 rolls the bike in forwards from the left, -1 backwards from the right, 0 is still.
function renderBike(direction: number) {
  const bike = bikes[state.index];
  document.documentElement.style.setProperty("--accent", bike.accent);
  element("brand").textContent = bike.brand;
  displayTitle.textContent = bike.model;
  displayTitle.classList.toggle("is-long", bike.model.length >= 8);
  element("bike-name").textContent = bikeName(bike);
  element("category").textContent = bike.category;
  element("headline").textContent = bike.headline;
  element("description").textContent = bike.description;
  element("side-note").textContent = bike.tagline;
  const story = element<HTMLAnchorElement>("story-link");
  story.hidden = !bike.story;
  if (bike.story)
    story.href = `https://www.trovster.com/loves/cycling/${bike.story}`;
  else story.removeAttribute("href");
  bikeStage.setAttribute("aria-label", `${bikeName(bike)}: illustration`);
  element("current-number").textContent = number(state.index);
  element("chapter-label").textContent =
    `${number(state.index)} — The Collection`;
  element("scroll-hint").textContent =
    state.index === bikes.length - 1
      ? "The last chapter"
      : "Scroll to discover";
  element("announcement").textContent =
    `${state.index + 1} of ${bikes.length}: ${bikeName(bike)}. ${bike.category}.`;
  const layout = layers[bike.id];
  const [, wheelTop, wheelSize] = layout.wheels[0];
  bikeStage.style.setProperty("--ratio", String(layout.ratio));
  // Tyres fill their wheel images, so the bottom of a wheel is the ground line.
  bikeStage.style.setProperty(
    "--ground",
    `${wheelTop + wheelSize * layout.ratio}%`,
  );
  wheels.forEach((wheel, i) => {
    const [left, top, size] = layout.wheels[i];
    Object.assign(wheel.style, {
      left: `${left}%`,
      top: `${top}%`,
      width: `${size}%`,
    });
    wheel.src = wheelImage(bike, i ? "front" : "back");
  });
  image.srcset = bikeSrcset(bike, "frame/");
  image.src = bikeImage(bike, "frame/");
  image.alt = `${bikeName(bike)} bicycle illustration. ${bike.category}.`;
  fitTitles();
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
  // The first bike lives at the bare URL, so bookmarks and home-screen web apps start at "/".
  const hash = state.index ? `#${bike.id}` : "";
  if (location.hash !== hash)
    history.replaceState(null, "", hash || location.pathname + location.search);
  // Web Animations restart without forcing a reflow; transform/opacity stay on the compositor.
  if (direction && !motion.matches) {
    // The wheels turn exactly as far as the bike travels (angle = distance / radius),
    // on the same timing, so they roll rather than slide.
    const travel = 8; // % of the artwork's width
    const turn =
      ((-direction * travel * 2) / layout.wheels[0][2]) * (180 / Math.PI);
    const roll = { duration: 650, easing: "cubic-bezier(0.25, 0.6, 0.3, 1)" };
    art.animate(
      {
        opacity: [0, 1],
        transform: [`translateX(${-direction * travel}%)`, "none"],
      },
      roll,
    );
    for (const wheel of wheels)
      wheel.animate({ transform: [`rotate(${turn}deg)`, "none"] }, roll);
    details.animate(
      { opacity: [0.2, 1], transform: ["translateY(6px)", "none"] },
      { duration: 400, easing: "ease" },
    );
  }
  // Fetch and decode neighbours off the main thread so the next swap is instant.
  for (const i of [state.index - 1, state.index + 1])
    if (bikes[i]) {
      preload(bikeImage(bikes[i], "frame/"), bikeSrcset(bikes[i], "frame/"));
      preload(wheelImage(bikes[i], "back"));
      preload(wheelImage(bikes[i], "front"));
    }
}

function measureDetails() {
  stage.style.setProperty("--details-height", `${details.offsetHeight}px`);
}

function fitSingleLine(target: HTMLElement, available: number) {
  target.style.removeProperty("font-size");
  const range = document.createRange();
  range.selectNodeContents(target);
  const width = range.getBoundingClientRect().width;
  if (width > available && available > 0) {
    const size = parseFloat(getComputedStyle(target).fontSize);
    target.style.fontSize = `${(size * available) / width}px`;
  }
}

function fitTitles() {
  fitSingleLine(displayTitle, displayTitle.parentElement!.clientWidth * 0.98);
  if (collection.open) {
    const header = collection.querySelector<HTMLElement>(".dialog-header")!;
    const close = header.querySelector<HTMLElement>(".close-button")!;
    const gap = parseFloat(getComputedStyle(header).columnGap) || 0;
    fitSingleLine(
      element("collection-title"),
      header.clientWidth - close.offsetWidth - gap,
    );
  }
}
const detailsObserver = new ResizeObserver(measureDetails);
detailsObserver.observe(details);

document.querySelectorAll<HTMLButtonElement>("[data-bike]").forEach((button) =>
  on(button, "click", () => {
    collection.close();
    navigate(Number(button.dataset.bike));
  }),
);
on(previousButton, "click", () => navigate(state.index - 1));
on(nextButton, "click", () => navigate(state.index + 1));
on(document.querySelector<HTMLElement>(".wordmark")!, "click", (event) => {
  event.preventDefault();
  navigate(0);
});
on(document.querySelector<HTMLElement>(".skip-link")!, "click", (event) => {
  event.preventDefault();
  element("bike-details").focus({ preventScroll: true });
});
on(element("open-collection"), "click", () => {
  collection.showModal();
  collection.focus(); // the dialog, not its close button
  fitTitles();
});
on(element("open-about"), "click", () => {
  about.showModal();
  about.focus();
});
for (const dialog of [collection, about]) {
  on(dialog.querySelector<HTMLElement>("[data-close]")!, "click", () =>
    dialog.close(),
  );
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
  "keydown",
  (event) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      collection.open ||
      about.open
    )
      return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('input, textarea, select, [contenteditable="true"]')
    )
      return;
    const direction = (
      { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as Record<
        string,
        number
      >
    )[event.key];
    if (!direction) return;
    event.preventDefault();
    if (!event.repeat) navigate(state.index + direction, false);
  },
  { signal: events.signal },
);
window.addEventListener(
  "scroll",
  () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      select(nearestChapter(window.scrollY, chapterTops));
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
// Horizontal touch swipes step through bikes; vertical ones stay native scrolling
// (touch-action: pan-y cancels the pointer as soon as the browser scrolls).
// The home-screen app turns native scrolling off (touch-action: none), so a
// vertical swipe pages exactly one bike, however hard it is flicked.
const standalone = matchMedia("(display-mode: standalone)");
let swipe: { id: number; x: number; y: number } | undefined;
on(stage, "pointerdown", (event) => {
  if (event.pointerType === "touch" && event.isPrimary)
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
on(stage, "pointercancel", () => (swipe = undefined));
on(stage, "pointerup", (event) => {
  if (!swipe || event.pointerId !== swipe.id) return;
  const dx = event.clientX - swipe.x,
    dy = event.clientY - swipe.y;
  swipe = undefined;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    swipedTo = state.index - Math.sign(dx); // swipe left for the next bike
    navigate(swipedTo);
  } else if (
    standalone.matches &&
    Math.abs(dy) > 40 &&
    Math.abs(dy) > Math.abs(dx) * 1.5
  )
    navigate(state.index - Math.sign(dy));
});
// Safari fires resize as its toolbars collapse mid-scroll: only a width change
// re-fits the titles, and only a changed chapter height (svh) moves the scroll.
let viewportWidth = innerWidth;
let chapterHeight = chapters[0].getBoundingClientRect().height;
window.addEventListener(
  "resize",
  () => {
    const widthChanged = innerWidth !== viewportWidth;
    if (widthChanged) {
      viewportWidth = innerWidth;
      fitTitles();
    }
    const nextHeight = chapters[0].getBoundingClientRect().height;
    if (Math.abs(nextHeight - chapterHeight) > 1) {
      chapterHeight = nextHeight;
      measureChapters();
      // Realign only on rotation/window resizes. A home-screen web app launches
      // with svh a status bar short and corrects it on the first touch: snapping
      // back then would pin every scroll to the current bike.
      if (widthChanged) navigate(state.index, false);
    }
  },
  { signal: events.signal },
);
measureChapters();
renderBike(0);
mountIcons();
history.scrollRestoration = "manual";
navigate(state.index, false);
stage.dataset.ready = "true";
void document.fonts.ready.then(fitTitles);
// The web-app loading screen (CSS, standalone only) lifts once the first bike can paint.
void Promise.all([
  ...[image, ...wheels].map((layer) => layer.decode()),
  document.fonts.ready,
])
  .catch(() => {})
  .then(() => (document.documentElement.dataset.loaded = "true"));
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js");
document.fonts.addEventListener("loadingdone", fitTitles, {
  signal: events.signal,
});

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    events.abort();
    detailsObserver.disconnect();
    cancelAnimationFrame(scrollFrame);
  });
