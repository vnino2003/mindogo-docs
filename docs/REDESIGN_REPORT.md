# Device documentation redesign — report

Scope: `device-docs/` (Vue 3 + Vite). Nothing outside this folder was changed, except one dev-server entry
in the repo's `.claude/launch.json`. No firmware, backend or hardware files were modified. Nothing is committed.

## 1. Assessment of the previous site

The previous version (`docs/screenshots/before-*.png`) was one long scrolling page with a static sidebar:

- no search, deep links, breadcrumbs or previous/next navigation
- static SVG diagrams
- no 3D view
- a single light theme
- security content mixed into prose

It was accurate but hard to navigate, and gave no spatial sense of how the device is built.

## 2. Research — disclosure

**No web research or browsing of other documentation sites was done for this redesign.** The design direction comes from widely known documentation and product-page patterns, applied from general knowledge, not from a review of specific sites:

- a grouped left navigation
- a right-hand "on this page" outline
- search on ⌘/Ctrl K
- previous/next links
- a restrained palette with one accent colour

## 3. Design direction and system

- **Direction:** "engineering instrument". The look is quiet and neutral, with one cyan accent for interaction, orange reserved for power, and monospace for labels and values.
- **Tokens** (`src/styles/main.css`):
  - type scale 11–56 px, spacing scale and radii
  - motion durations and easing
  - layout widths (sidebar 264 px, TOC 220 px, prose 780 px)
- **Themes:** light and dark via `[data-theme]`.
  - Defaults to the saved choice, otherwise the system setting.
  - Applied before first paint, so there is no light/dark flash.
- **Status colours:**
  - implemented (green)
  - supported, not enabled (amber)
  - planned (violet)
  - model accuracy: CAD / fab files / approximate

## 4. Information architecture

15 pages in 5 groups (`src/data/pages.js`):

| Group | Pages |
|---|---|
| Product | Overview, 3D explorer, Specifications |
| Hardware | Architecture, Components & BOM, PCB, Power, Enclosure |
| Firmware & data | Firmware, Workflow, Communication |
| Security | Security |
| Operations | Installation, Troubleshooting, Limitations |

Each page has a breadcrumb and an active sidebar marker. Every page except the 3D explorer, which uses the full width, also has an auto-generated table of contents with scroll tracking. Pages end with previous/next links.

- Deep links take the form `#/page/section`. They work from search results and the ¶ anchors next to headings.
- Search covers pages, components, specs, troubleshooting, LEDs, payload fields, protocols, installation steps, firmware facts and security items.
- On narrow screens the sidebar becomes a drawer.

## 5. Pages and interactive features

| Feature | Where | Notes |
|---|---|---|
| Hero with live 3D model | Overview | Auto-rotates (unless reduced motion); key facts strip |
| 3D explorer | Explorer, PCB, Enclosure | See §6 |
| Interactive diagrams | Overview, Architecture, Power, Firmware | Hover traces connections; click shows details and links; zoom and pan; animated flow on data and power lines |
| Sequence diagram | Communication | Step-through playback of one HTTPS telemetry exchange |
| BOM | Components | Text filter, category chips, expandable rows, "3D" button that opens the explorer with the part selected and visible |
| LED patterns | Workflow | Animated the way the device blinks them |
| Security visualisation | Security | See §7 |

## 6. 3D explorer

Built with three.js 0.170, the only dependency added.

**Controls**

| Function | How |
|---|---|
| Rotate / zoom / pan | Mouse or touch |
| Reset | Toolbar button |
| Auto-rotate | Toolbar button |
| Fullscreen | Toolbar button |
| Labels on/off | Toolbar button |
| Lite mode | Toolbar button |
| Camera presets | Isometric, front, rear, left, right, top, bottom, internal, PCB |

**Inspection modes**

| Mode | What it shows |
|---|---|
| Assembled | The closed unit |
| X-ray | Transparent casing; opacity slider |
| No casing | Shell and lid hidden |
| PCB only | Carrier board with headers and passives |
| Exploded | Parts separated; explosion slider |

**Parts**

- Layer toggles per group, plus individual part toggles inside each group.
- Isolate and restore.
- Click or tap selection, synced with the docs: the BOM "3D" button selects the part, and the info card links back to the docs.
- Numbered hotspots. On the closed case, only exterior parts are labelled.
- Hover tooltip with model, power and interface.

**Model accuracy**, labelled on every part:

- **CAD:** shell and lid come from the actual print file `03.stl`. Battery, GPS patch, ports, switch, LEDs and SMA positions come from `natsgo_casing.scad`.
- **Fab files:** the PCB textures are rendered from the Gerber copper, mask, silkscreen and drill files. Header and passive positions come from the pad coordinates.
- **Approximate:** module bodies (modelled from photos), header height, and wire routes.

**Resilience**

- Rendering pauses when the viewer is off-screen or the tab is hidden.
- The viewer adapts to portrait screens so the device is not cropped.
- Lite mode switches on automatically on small touch screens and low-memory devices.
- Without WebGL it falls back to the photo and a component link.
- The 3D code loads lazily in its own chunk.

## 7. Security presentation

The three statuses are kept strictly separate: implemented, supported by the hardware but not enabled, and planned roadmap.

- **Trust boundaries:** four zones (device, mobile network, server, administration), each listing the mechanisms that protect it.
- **Authentication flow:** an animated seven-step stepper.
- **Mechanism explorer:** each mechanism shows what it protects, how it works, the parts involved, where it is implemented, the threats it addresses and its limitation.
- **Also included:** an implementation matrix, the credential lifecycle, the firmware protection chain and the Phase 1–3 roadmap.

Corrections made while building this, checked against the source:

- **HTTPS:** uses the modem's default SSL profile. `configureSslContext()` exists but is never called, so server-certificate checking is not configured. The site now says this instead of implying TLS 1.2/SNI settings.
- **Command reply:** the reply field is `pending_command`. A USSD result is sent in an immediate follow-up message, not at the next 10-second interval.
- **Auth check:** the claim that every request is refused when no key is configured was checked against `backend/controllers/telemetry.controller.js:12`.

No keys, passwords or real device identifiers appear anywhere. The example payload uses placeholder values.

## 8. Motion, responsiveness, accessibility, performance

- **Motion:** page fade-in, scroll reveals, camera tweens, diagram flow and LED blinks. All are disabled under `prefers-reduced-motion`.
- **Responsive:** breakpoints at 1800 / 1279 / 1100 / 960 / 640 px.
  - The sidebar becomes a drawer below 960 px.
  - The explorer panel stacks under the model.
  - BOM secondary columns are hidden on phones.
  - No horizontal overflow on any page at 375 px or 1440 px.
- **Accessibility:**
  - skip link, landmarks, `aria-current`, `aria-pressed` / `aria-expanded` on toggles
  - keyboard-operable diagram blocks
  - search dialog with arrow-key results and Esc
  - visible focus rings, alt text on all images
- **Performance:**

  | Asset | Size |
  |---|---|
  | Main JS | 70 kB gzip |
  | CSS | 8.5 kB gzip |
  | 3D chunk (on demand) | 139 kB gzip |
  | Shell + lid models | 0.7 MB |
  | PCB textures | 0.5 MB |
  | Device photos, WebP 1600 px (were 4.5 MB PNG) | 266 kB |

## 9. QA performed

- `vite build`: passes.
- **Page sweep:** all 15 pages loaded in the browser at 1440 px with no console errors and no overflow. Exactly one WebGL context is alive at a time, so viewers are disposed on navigation.
- **Explorer, tested by hand:**
  - X-ray, PCB only, top view and exploded modes
  - selection from the part list and from the BOM "3D" button
  - isolate and restore, auto-applied X-ray for internal parts
  - hotspots and the info card
- **PCB texture orientation:** checked against the source image (top silkscreen reads correctly).
- **Diagrams:** selecting a block shows the right connections; deep links scroll to the section and highlight it in the TOC.
- **Search:** Ctrl K, typing, Enter opens the result.
- **Theme:** dark and light both checked.
- **Mobile at 375 px:** drawer, explorer layout and BOM.
- **Not tested:**
  - real touch devices (touch was emulated)
  - Safari and Firefox
  - screen readers
  - a machine with WebGL actually unavailable (the fallback path was reviewed in code only)

## 10. Screenshots

`docs/screenshots/`:

- **Before:** `before-desktop.png`, `before-mobile.png`.
- **After:** overview (light, dark, mobile), explorer (default, X-ray with selection, exploded, mobile), PCB, architecture, power, security (boundaries, flow), components, mobile nav.

Captured with `tools/shots.mjs` (headless Edge).

## 11. Limitations

- **3D model:**
  - module bodies, header heights, the CD42 location and wire routes are approximate
  - the GPS antenna arrangement (internal patch vs. external) is not resolved in the project files
- **Environment specs:** no environmental or power measurements exist. Specs say "Not characterized" / "Not tested", and the power budget is a datasheet estimate.
- **Datasheet links:** given only for parts with a known official source.
- **Placeholder screenshots:** none; every screenshot was taken from the running site.

## 12. Files

All paths are relative to `device-docs/`. Changes made in this round:

- **New:**
  - `src/App.vue`, `src/router.js`, `src/store.js`
  - `src/styles/main.css`
  - `src/components/{Icon, Facts, SectionTitle, SearchDialog, InteractiveDiagram, SequenceDiagram}.vue`
  - `src/viewer/{DeviceScene.js, DeviceViewer.vue}`
  - `src/pages/*.vue` (15)
  - `src/data/{parts3d, pages, search, diagrams}.js`
  - `public/models/*`, `public/img/*.webp`
  - `tools/{split_stl.cjs, pcbtex.cjs, shots.mjs}`
  - `README.md`, `docs/REDESIGN_REPORT.md`, `docs/screenshots/after-*.png`
- **Rewritten:** `src/data/device.js`, `src/data/security.js`, `src/main.js`, `index.html`, `vite.config.js`, `package.json` (adds `three`).
- **Removed:** the old single-page section components and `src/styles.css`. The photo PNGs were moved to `docs/source-images/`.

Maintenance instructions for the 3D models and data are in `README.md`.
