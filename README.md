# MyBikes

A personal bike collection by Trevor Morris. Twelve illustrated bikes on a shared, scroll-driven stage, with a dark showroom, oversized coloured typography and per-bike editorial details. The 3D prototype remains in the source for future development.

Local development: <https://bikes.trovster.test/>. Production target: <https://bikes.trovster.com/>. Repository: [trovster/bikes](https://github.com/trovster/bikes).

## Development

Requires Node 24+; `.nvmrc` pins Node 24, matching the neighbouring Laceby project.

```sh
npm ci
```

Flock owns the development server and its port. This checkout is linked as `bikes-trovster`, uses the Node site type, and serves HTTPS at `bikes.trovster.test`. For another checkout:

```sh
flock link --domain bikes.trovster.test
flock type node
flock secure
cp .env.example .env.local
```

Open the Flock URL; do not start a second Vite process. `.env.local` is ignored and only affects development host/HMR settings. Without Flock, omit `.env.local`, run `npm run dev` and open `http://127.0.0.1:5196`. `npm run preview` serves a production build on port 5197.

## Explore the collection

Scroll vertically to move through the bikes. The collection picker, chapter marks, previous/next buttons and URL hashes all address the same chapters. Each bike has a shareable URL, such as `/#van-rysel-grvl-af`. Navigation stops at the first and last bikes.

The stage fills the live viewport (`dvh`), while the bike, large title and header use a stable `svh` artboard. When Safari’s toolbar collapses, the background expands and the details/footer follow the visible bottom; the bike keeps its size and position. Chapter spacing stays on the stable artboard height, with a trailing compensation that keeps the last chapter and scroll range unchanged.

The public interface currently shows illustrations only. The 3D switch and controls are removed for now; the model and viewer adapter remain in the source for a later release. Reduced motion skips transitions, and vertical touch gestures scroll the collection. Left/up arrow keys select the previous bike; right/down select the next. These shortcuts leave open dialogs and editable fields alone.

Each bike has a title-case tagline rendered uppercase in CSS, anchored above its details. Individual story links are optional catalogue entries and are currently disabled. When enabled, use dedicated published stories, rather than unpublished or general collection pages.

## Checks

```sh
npm run check
npm test
npm run build
npm run audit -- --dist
npm run test:browser
```

Unit tests check scroll/state boundaries, all 12 transparent assets, model component geometry, repeated exact reassembly, and rejection of unreviewed/private assets. Playwright exercises arrow-key navigation, deep links, taglines and story links, SVG icons, keyboard dialogs, and responsive footer layout, and writes review screenshots to ignored `shots/`.

Local browser tests use installed Google Chrome and Flock. CI pins Ubuntu 24.04 for compatibility with Playwright 1.58, installs Chromium and checks the production build through Vite preview. To test another already-running URL:

```sh
BIKES_BASE_URL=https://bikes.trovster.com npm run test:browser
```

GitHub Actions runs checks for pull requests and `main`; the deployment workflow builds and audits before uploading only `dist/` to Pages.

## Assets and privacy

The original complete bike illustrations have opaque backgrounds. `tools/prepare-images.mjs` combines the transparent frame and wheel layers using the registrations from the original carousel. Each published WebP is 1600 px wide, with transparency and no EXIF metadata.

Regenerate from the neighbouring personal website:

```sh
npm run prepare:images
```

Or supply a directory containing the 12 bike folders:

```sh
npm run prepare:images -- /absolute/path/to/bikes
```

`npm run branding` generates stacked MY / BIKES browser icons (16, 32, 48, 192 and 512 px), a multi-size ICO, an opaque 180 px Apple touch icon and a four-bike social preview on a plain black background, with no logo or text. Icon lettering is outlined directly from the bundled Barlow Condensed font, avoiding system-font fallback. `prepare:images` also calls it. All prepared outputs are committed, so ordinary builds require no sibling checkout, image source files, remote image service or model service. Runtime images, fonts and other public files must be listed in `tools/public-assets.json`.

`npm run cards` renders a square 1000 × 1000 PNG card of each bike on the showroom stage, without the interface, plus a `-text` copy in `text/` with its category below the bike, into ignored `shots/cards/` (or the folder given after `--`). It screenshots the running site, Flock by default or `BIKES_BASE_URL`, so the cards follow the current design.

Social metadata uses an absolute HTTPS image URL with a version query, explicit PNG type and 1200 × 630 dimensions. Bump the image version in `index.html` when changing the preview to refresh cached image fetches. Slack also caches the shared page; after deployment, allow its cache to expire or share a fresh page query such as `/?preview=2` to request a new unfurl.

Keep raw images, downloaded meshes and Blender projects in ignored `artifacts/` or `data/`; screenshots belong in `shots/`. The development server also denies private directories, environment files and key material. Local agent configuration, credentials, dependencies, build output and test artifacts are ignored.

## 3D architecture and next steps

`src/bikes.ts` holds the typed catalogue and display copy. `src/state.ts` owns chapter/mode/separation transitions. `src/main.ts` connects the scroll chapters and illustration controls. The inactive `BikeStage` adapter remains in `src/viewer.ts` for future 3D integration. The generic geometry lives in `src/model.ts`.

The adapter exposes `setBike`, `setActive`, `setExplosion`, `resetView` and `dispose`. A future GLB loader can replace model creation inside the adapter without changing navigation or controls. The component IDs are `frame`, `rearWheel`, `frontWheel`, `fork`, `cockpit`, `saddle` and `drivetrain`. Explosion always interpolates from original local transforms, never from an already-exploded pose.

The next modelling milestone is a Santa Cruz Solo pilot, authored from the existing side-view illustration and additional references for unseen geometry. Build separate components in Blender, preserve named groups during GLB export, optimise textures/geometry, then validate orbiting, framing and explosion before modelling the rest. A flat illustration alone does not supply complete geometry, and a single fused image-to-3D mesh would need component separation before it can explode.

The full scope, acceptance criteria, agreed defaults and model roadmap are in [PLAN.md](PLAN.md).

## Deployment and domain

The target is a public `trovster/bikes` repository with GitHub Pages set to **GitHub Actions**. Pushes to `main` run **Deploy Bikes**. Root/public `CNAME`, canonical/social URLs and package metadata use `bikes.trovster.com`; Vite uses `/` as its base.

Configure the custom domain in repository Pages settings first. Then add this record at the domain’s DNS provider:

| Type  | Name  | Target             |
| ----- | ----- | ------------------ |
| CNAME | bikes | trovster.github.io |

Enable **Enforce HTTPS** after GitHub provisions the certificate. The CNAME files do not configure the custom-domain setting for an Actions deployment. See [GitHub’s domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

The authoritative nameservers are `ns1.phurix.com` and `ns2.phurix.com`. No DNS management connector is available in this workspace; the DNS record must be applied through that provider if it is not already present.

Deployment setup on 11 December 2026: the source is pushed to GitHub, the Pages workflow has deployed successfully, and the custom domain is registered. The DNS record is still absent; public domain access and certificate provisioning depend on adding it.

## Sources and licences

- Bike illustrations and stories: Trevor Morris, [trovster.com](https://www.trovster.com/loves/cycling/bikes). Source code and original artwork are unlicensed unless stated otherwise.
- [Hugeicons](https://hugeicons.com/) — MIT; official SVG paths supply arrows, the dialpad collection icon, info and modal close icons.
- [Three.js](https://threejs.org/) — MIT. All prototype geometry and studio lighting are constructed locally; no purchased model or remote environment map is used.
- Barlow Condensed by Jeremy Tribby — SIL Open Font License 1.1. The self-hosted font and its licence are in `public/fonts/`.
- Design references: [Bike Line-up Configurator](https://motionsites.ai/design/bike-lineup-configurator), [Moto Showroom](https://motionsites.ai/design/moto-showroom), [Superbike Showroom](https://motionsites.ai/design/superbike-showroom), [Café Racer](https://motionsites.ai/design/cafe-racer).
- Future 3D references only: [Meshy example one](https://www.meshy.ai/posts/019ddb83-a31b-7ccb-b20b-2304d69e6829), [Meshy example two](https://www.meshy.ai/posts/019dd2cb-1a5c-713e-905c-9d18d035eaf4), [RenderHub road bicycle](https://www.renderhub.com/ausonian/road-bicycle-rigged). These assets are not included.
