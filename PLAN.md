# Bikes showroom: skeleton website and 3D foundation

## Summary

Build a static bike showcase using Laceby’s Vite, TypeScript, Three.js, and GitHub Pages setup. The first release will feature all 12 existing bike illustrations and one reusable procedural 3D bicycle.

The agreed direction is a dark showroom with dramatic lighting, a centred stage, and enormous typography behind the bike. Typography and accent lighting will follow each bike’s colour.

## Website and interactions

- Use native vertical scrolling to move through 12 chapters while one shared stage stays pinned. Add a bike picker, previous/next buttons, position indicator, and shareable URL hashes. Navigation stops at either end.
- Start with Santa Cruz Solo, followed by Orbea Wild FS, Canyon Roadlite, Van Rysel GRVL AF, Timetry Dirt Jump, Stanton Slackline, Blank Ammo BMX, Charge Plug, both Lapierre Zesty variants, Canyon Nerve AL FR, and Mondraker Finalist Pro SL.
- Use uppercase Barlow Condensed ExtraBold for the oversized bike names and a system sans-serif for controls. Lighten dark bike colours where necessary for readable typography.
- Centre each bike above a subtle illuminated plinth, with a short description and category. Use existing cycling content without inventing specifications.
- Generate transparent WebP placeholders by composing the existing frame and wheel layers. This avoids the opaque backgrounds in the complete illustrations. Commit the prepared images so builds work independently of the neighbouring website.
- Default to illustration mode. A **3D prototype** toggle replaces the illustration with the generic bicycle, recoloured for the selected bike and clearly identified as a placeholder.
- Preserve the selected display mode when changing bikes; reset the camera and explosion. Keep vertical touch scrolling available during model interaction.
- Support small screens, keyboard navigation, visible focus, reduced motion, and an illustration fallback when WebGL fails.

## 3D foundation and interfaces

- Create a simple bicycle from Three.js geometry with independently grouped frame, front wheel, rear wheel, fork, cockpit, saddle/seatpost, and drivetrain.
- Provide drag-to-orbit, **Explode / Assemble**, an explosion slider, and **Reset view**. Explosion moves components from saved original transforms, allowing repeated assembly without drift.
- Fit both assembled and exploded states within the available stage. Keep typography behind the transparent canvas and controls above it.
- Create one renderer lazily when 3D mode opens. Reuse it, cap pixel density, pause it while hidden, and dispose resources during teardown.
- Add a typed bike catalogue containing identity, display copy, colours, and illustration assets. Keep model creation behind a shared stage adapter so later GLB models can replace the prototype without changing navigation or controls.
- No backend or external application API is required.

## Project setup, deployment, and documentation

- Match Laceby’s Node 24 configuration, strict TypeScript, npm lockfile, development settings, and relevant dependency versions.
- Mirror its ignore rules for dependencies, builds, environment files, local agent configuration, raw assets, screenshots, logs, and processing output. Retain the example environment configuration.
- Adapt its public-asset audit to reject unreviewed assets, private files, image metadata, and incorrect production domains. Publish only the built output.
- Configure Flock for HTTPS development at `bikes.trovster.test`, with standalone development/preview ports 5196 and 5197.
- Create the public `trovster/bikes` repository. Add pull-request checks and deployment from `main` through GitHub Actions.
- Set canonical metadata and domain files to `bikes.trovster.com`. Configure the Pages custom domain explicitly; Actions deployments do not use CNAME files to configure that setting. Then add DNS `CNAME bikes → trovster.github.io` and enable HTTPS when available. [GitHub custom-domain documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- Create a committed `PLAN.md` containing this scope, decisions, acceptance criteria, references, and later modelling milestones. Add a `README.md` covering development, checks, deployment, asset preparation, and attribution.
- If DNS-provider access is unavailable, report the exact outstanding record rather than treating deployment as complete.

## Validation and later milestones

- Run TypeScript checks, meaningful unit tests, the production build, and the deployment asset audit. Test navigation boundaries, mode changes, component explosion, and exact restoration after repeated assembly.
- Review all 12 illustrations for alignment and transparency. Check desktop, mobile portrait/landscape, touch scrolling, keyboard controls, reduced motion, and WebGL failure.
- Confirm a clean checkout builds without sibling-project files. Verify GitHub Actions, the production domain, HTTPS, and asset loading after deployment.
- Document the next milestone: build one accurate Santa Cruz Solo model from the illustrations, author separate components in Blender, and export an optimised GLB with named component groups. Validate rotation and explosion before expanding to the remaining bikes.
- Detailed conversion of the actual bikes, purchased models, and image-to-3D services are outside this first release. Meshy and RenderHub examples remain references.

## Implementation record

- The skeleton uses transparent, locally prepared illustration composites and a procedural Three.js model. No third-party bike model has been purchased or embedded.
- The stage adapter exposes `setBike`, `setActive`, `setExplosion`, `resetView` and `dispose`; future GLB models should implement the same interface.
- Preserve component groups named `frame`, `rearWheel`, `frontWheel`, `fork`, `cockpit`, `saddle` and `drivetrain` in the Santa Cruz pilot. Keep wheel axles and attachment points as sensible local origins; save the original transforms before applying explosion offsets.
- For the pilot, use Blender to reconstruct the illustration’s silhouette, gather references for unseen geometry, separate the components, then export and optimise a GLB. Test the original and exploded poses before rolling the process out across the collection.
- Runtime assets and font files are self-hosted and committed. Normal builds do not require the original image directory, Blender, or any image-to-3D service.
- Domain prerequisite: `CNAME bikes → trovster.github.io` at the authoritative Phurix DNS provider. Configure the GitHub Pages custom domain first; enable HTTPS when its certificate is ready.

## Current interface refinement

- Brand the page MyBikes in the display font, with My and the full stop in the active bike accent. Use a shorter divider and link Trevor Morris to the personal website.
- Show illustrations only for now; retain the model, tests and viewer adapter in the source for future 3D integration.
- Give each bike a title-case tagline rendered uppercase in CSS and anchored above its details. Link only to dedicated published bike stories.
- Keep details and compact pagination just above the footer. All four arrow keys navigate between bikes, except in dialogs and editable fields.
- Use official Hugeicons SVG arrows, dialpad-circle-01, info and close icons. Remove stage plus signs and modal eyebrows, guidance and footer credits.
- Export stacked MY / BIKES icons with fixed Solo orange for MY, using genuine Barlow Condensed glyph outlines. The social preview places four bikes and a centred, accented MYBIKES. logo over the showroom’s atmospheric gradients and grain, with no individual panels, labels or numbers.
- Keep mobile wordmark, bike descriptions and popover headings readable. Bike 11 uses the requested muted #a5a5a5 accent.
- Fit My Collection on one line at every width, keep large bike titles inside their available space after font loading and resizing, and separate mobile pagination from the bike copy.
- Fill Safari’s dynamic viewport with the stage/background and bottom controls, while keeping the hero artboard and chapter spacing on stable `svh`. Compensate the trailing scroll space so expanding browser chrome never shifts chapter anchors or strands the final bike.
