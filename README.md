# MindoGo — technical documentation

Interactive technical documentation for **MindoGo: A Unified Provincial Transportation Platform**
(working title), a capstone proposal beginning with Mindoro: system context, the barangay tricycle
request flow, tech stack, security and privacy, and the **reused GPS/LTE tracking prototype**
(hardware, 3D explorer, carrier PCB, power, firmware and communication).


```
npm install
npm run dev        # http://localhost:5190
npm run build      # static site in dist/
```

**Live site:** https://mindogo-docs.vercel.app. Vercel builds it from every push to `main`. The build uses
relative paths (`base: './'`), so it also works from any other folder or host. `.github/workflows/deploy.yml`
also publishes `dist/` to the `gh-pages` branch, but GitHub Pages is switched off in the repository settings.
On a static host the assistant answers from the built-in answers only.

Stack of this site: Vue 3 + Vite. The only runtime dependency besides Vue is `three` (3D viewer), which
is loaded lazily — docs pages render without it. This is the documentation-site stack only; the
recommended MindoGo MVP stack is on the Tech stack page (`src/data/techstack.js`).

## Structure

| Path | What it is |
|---|---|
| `src/App.vue` | Shell: top bar, grouped sidebar, breadcrumb, table of contents, previous/next, search (Ctrl/⌘ K) |
| `src/router.js` | Hash router. `#/page` or `#/page/section` (deep link to an `h2`) |
| `src/store.js` | Theme, search/nav state, selected 3D part, reduced-motion flag |
| `src/data/pages.js` | Information architecture: page order, groups, titles |
| `src/data/project.js` | MindoGo summary, how it works, system parts, tricycle pickup flow, roles |
| `src/data/techstack.js` | Tech stack table, weak-signal handling, later features |
| `src/data/device.js` | Prototype hardware/firmware facts (components, pins, nets, specs, LEDs…) and the MindoGo setup changes |
| `src/data/v2.js` | Proposed V2 tracker: comparison with V1, power, board, tests and downloads. Shown on the V1 vs V2 page |
| `src/data/security.js` | Device security plan, current prototype security, privacy, later hardware protections |
| `src/data/diagrams.js` | Interactive diagram definitions (nodes + edges in SVG units) |
| `src/data/parts3d.js` | 3D parts of V1: geometry, positions, groups, accuracy, explode offsets, camera views |
| `src/data/parts3dV2.js` | The same for the proposed V2. `src/viewer/deviceModels.js` registers both |
| `src/viewer/DeviceScene.js` | three.js scene engine (no Vue) |
| `src/viewer/DeviceViewer.vue` | Explorer UI around the engine |
| `src/pages/*.vue` | One component per page (`SystemPage`, `TechStackPage`, `AdaptationPage` are MindoGo-specific) |
| `src/styles/main.css` | Design tokens, light/dark themes and all component styles |
| `public/models/` | V1: `shell.stl`, `lid.stl`, `pcb-top.png`, `pcb-bottom.png`. V2, in `v2/`: `tracker.glb` (case and board meshes, packed by `tools/pack-v2-model.py`) and the two board faces |
| `public/img/` | Device photos as WebP (1600 px); full-size PNG originals are in `docs/source-images/` (not shipped) |
| `public/v2/` | V2 renders, assembly video with captions, board drawings and design files. Sources are in the project's `hardware/v2/` folder, outside this repository |
| `tools/` | Asset and screenshot scripts (Node, no dependencies) |

**Content rule:** every fact lives in `src/data/`. Pages only lay it out. When firmware, PCB or casing
change, update the data file, not the page.

## The guide (mascot, tour and assistant)

Ported from the portfolio's companion. On a first visit a short loading screen shows the guide walking
along a progress line while the fonts and first images load. It then flies to its spot in the bottom-right
corner, where it stays (it blinks, watches the pointer and gives short tips, but does not wander), and offers a short tour on the overview. Clicking it
opens the assistant.

| Path | What it is |
|---|---|
| `src/guide/` | `GuideBoot`, `GuideCompanion`, `GuideTour`, `GuideDialog`, the shared `GuideMascot`, their behaviour (`companion.js`, `tour.js`, `welcome.js`) and `guide.css` |
| `src/data/guide.js` | Everything the guide says: loader lines, speech bubbles, tour steps, instant answers |
| `server/` | `/api/hello` and `/api/ask` for the Vite dev and preview servers (wired in `vite.config.js`) |

**Answers.** Short questions are answered in the browser from `src/data/guide.js` and the docs' search
index. Longer ones go to `/api/ask`, which calls Claude with these docs (built from `src/data/`) as its
only source, when the server has a key. To turn that on, copy `.env.example` to `.env` and set
`ANTHROPIC_API_KEY`; `AI_MODEL` defaults to `claude-haiku-5-5`. The key is read only by the server and is
never sent to the browser; `.env` is ignored by Git. The route accepts same-site JSON only, caps question
and reply length, and rate limits per reader. Questions are not stored or logged.

A static host serving `dist/` alone has no `/api/*` routes: the guide then answers from the built-in
answers only. Hosting the AI elsewhere means porting `server/api.js` to that platform's functions.

The loading screen, wandering and speech are skipped with reduced motion. "Keep me still" in the assistant
pauses the guide for the visit; "Take the tour" (also in the table of contents) replays the tour.


## Accuracy of the 3D model

Each part in `parts3d.js` has an `accuracy` value, shown in the viewer:

- `cad` — from the project's CAD: the shell and lid are the real print file (`hardware/casing/03.stl`);
  battery, GPS patch, USB-C, switch, LED and SMA positions come from `natsgo_casing.scad`.
- `fab` — from the PCB fabrication export: board outline, holes, copper, silkscreen and the position of
  every header, resistor and capacitor.
- `approx` — typical module dimensions; header heights, the CD42 location and wire routes are illustrative.

Keep these labels honest when editing. A part moved by eye must be `approx`.

## Updating the 3D assets

### Casing changed (`natsgo_casing.scad`)

1. Export the print plate (shell + lid side by side) from OpenSCAD as ASCII STL, as `03.stl` is today.
2. `node tools/split_stl.cjs ../hardware/casing/03.stl public/models`
   - Splits by triangle centroid at x = 122.5 mm and moves the lid onto the shell
     (x − 160, z + 40). If `outer_l`, `ext_l` or `body_h` change in the SCAD file, update those two
     numbers in the script (lid offset = `outer_l + ext_l + 15`, lid z = `body_h`).
3. If the cutouts moved, update the matching parts in `src/data/parts3d.js` (`usbc`, `switch`,
   `ledRed/Green/Blue`, `lteAntenna`, `gpsAntenna`, `gpsAdapter`, `battery`).

### PCB changed

1. Export Gerbers + drill files from EasyEDA.
2. `node tools/pcbtex.cjs <gerber folder> <out folder>` → `pcb-top.svg`, `pcb-bottom.svg`.
   The board box `[153.035, 5.969, 100, 65]` (mm) at the top of the script is the board outline in
   Gerber coordinates — change it if the outline moves or the board size changes.
3. Convert both SVGs to 2048-px-wide PNGs (e.g. headless Edge `--screenshot`) and copy them to
   `public/models/`.
4. Pad positions → case coordinates: `bx = mil × 0.0254 − 153.035`, `by = mil × 0.0254 + 70.969`
   (board mm, by = 0 at the front edge); case `X = 7.5 + bx`, `Y = 7.5 + by`; PCB top surface `Z = 22.4`.
   Update `headers`, `r3–r5`, `c1`, `c2` and module positions in `parts3d.js`.

### Coordinate system

`parts3d.js` uses the SCAD frame in millimetres: X along the length (−30 … 115, the 30 mm extension is
negative X), Y from the front wall (0) to the back (80), Z up from the floor (0 … 48).
`DeviceScene` maps it to three.js with one root group (`rotation.x = −π/2`, offset `(−42.5, 0, 40)`).

### Adding a part

Add an entry to `parts` with `id`, `name`, `doc` (component id in `device.js`), `group`, `accuracy`,
`prims` (`box`, `cyl`, `stl`, `pcb`, `model`), `explode` (offset at 100 % explosion) and `anchor` (label point).
Set `hotspot: true` to get a numbered label, `exterior: true` if it is visible on the closed case.

`model` prims place a detailed part from `src/viewer/models.js` (`{ type: 'model', name, c, args }`).
Each builder draws one module (ESP32 DevKit, A7670C breakout, GY-GPS6MV2, CD42, buck, LiPo, round
rocker + crimps, USB-C panel socket, GPS puck, LTE antenna, headers, JST, electrolytic) from simple
shapes plus canvas-drawn silkscreen, in case millimetres with its origin documented above the function.
Layouts follow the interior photos; no third-party 3D models are used.

In dev mode the scene is available as `window.__deviceScene` for camera checks from DevTools.

## Screenshots

`docs/screenshots/before-*.png` show the previous single-page version. To regenerate the `after-*`
set: run the dev server, then `node tools/shots.mjs docs/screenshots` (uses headless Edge through
the DevTools protocol; set `EDGE_PATH` for another Chromium browser).

## Accessibility and performance notes

- Keyboard: skip link, visible focus, `/` or Ctrl/⌘ K for search, arrow keys in search results,
  Enter/Space on diagram blocks, Esc closes search, nav and 3D selection.
- `prefers-reduced-motion` disables camera tweens, reveal animations, LED blinking and auto-rotate.
- 3D: rendering pauses when the viewer is off-screen or the tab is hidden; lite mode (no shadows,
  lower pixel ratio) switches on automatically on small touch devices and low-memory devices.
  Without WebGL the viewer shows the device photo and a link to the component list.
