// Facts about the proposed V2 tracker, for the V1 vs V2 page and the search index.
// V1 facts live in device.js. V2 sources: hardware/v2/interface.md, hardware/v2/electronics/ and
// hardware/v2/mechanical/. V2 has not been built: keep every claim here "proposed" until a physical test supports it.

// ── Comparison ──────────────────────────────────────────────────────────
// Each topic is a section row: what V1 does today, what V2 proposes.
export const comparison = [
  {
    id: 'power', topic: 'Power',
    v1: '5 V USB into a CD42 charge and boost module, through a rocker switch to the 5 V rail.',
    v2: 'An external vehicle USB adapter supplies regulated 5 V through a USB-C socket in the case. The 5 V rail branches to the ESP32, the modem and the GPS buck converter. No switch: the tracker starts when power arrives.',
  },
  {
    id: 'battery', topic: 'Battery and outages',
    v1: '2000 mAh LiPo backup. Tracking continues when input power drops, for an estimated 4–5 hours (not measured).',
    v2: 'No battery. Tracking stops when power is lost and restarts by itself when it returns. First position on the server about 1–2 minutes later (estimate).',
  },
  {
    id: 'board', topic: 'Carrier PCB',
    v1: '100 × 65 mm through-hole board on 18 mm posts above the battery, with the CD42 and buck converter on top.',
    v2: '92 × 65 mm carrier shaped to the smaller case. It holds the same plug-in modules as V1 and shares out 5 V, ground and the serial connections. No battery or CD42.',
  },
  {
    id: 'lights', topic: 'Lights',
    v1: 'Three 5 mm LEDs: red power, green GPS, blue network.',
    v2: 'Three flush windows, top to bottom: PWR, LTE, GSM. The LEDs sit on a circuit board and shine through light pipes in the lid, so no wires cross to the lid. There is no GPS light; GPS state is still in every message.',
  },
  {
    id: 'casing', topic: 'Casing',
    v1: '145 × 80 × 48 mm box with a 30 mm extension for the switch. The lid is fixed with four screws from the front.',
    v2: '104 × 74 × 32 mm charcoal case with cut corners. The lid is fixed with four screws from the rear, so none show.',
  },
  {
    id: 'mounting', topic: 'Mounting',
    v1: 'No mounting feature in the case design.',
    v2: 'Slides down into a separate cradle held by two adhesive strips. A green latch at the bottom locks it. No drilling.',
  },
  {
    id: 'material', topic: 'Material',
    v1: '3D-printed PETG.',
    v2: 'PETG (Polymaker PolyLite) for fit prototypes. ASA (PolyLite ASA) is the candidate for vehicle trials because it softens at a higher temperature.',
  },
  {
    id: 'installation', topic: 'Installation',
    v1: 'Place the unit, attach the antennas, plug in USB, then switch it on.',
    v2: 'Stick the cradle to a clean, flat panel and slide the tracker down until it clicks. Screw on the LTE and GPS antennas, then plug in USB-C.',
  },
  {
    id: 'servicing', topic: 'Servicing',
    v1: 'Open the lid in place. The battery and switch are wired to the board.',
    v2: 'Remove the tracker from its cradle, then open it on a bench. The power lead unplugs from the board and the modules lift off their headers.',
  },
]

// Home page strip under the 3D model
export const heroStats = [
  { value: '104 × 74 × 32', label: 'Case, mm' },
  { value: '5 V USB-C', label: 'From a vehicle adapter, no battery' },
  { value: '4G LTE', label: 'Same modem as V1, with 2G fallback' },
  { value: 'Slide-in cradle', label: 'Adhesive mount, no drilling' },
]

export const lights = [
  ['PWR', 'Red LED, steady: switched on', 'Steady: 5 V is present on the board. It does not prove the firmware is running'],
  ['LTE', 'No separate light. One blue network LED covers every mode', 'Registered on an LTE network. Needs new firmware; stays off with V1 firmware'],
  ['GSM', 'No separate light. The same blue LED', 'Registered on a 2G (GSM) network. Needs new firmware; stays off with V1 firmware'],
  ['GPS', 'Green LED: steady = fix, fast blink = searching, slow blink = no data', 'No outside light. GPS state is in every message'],
]

export const componentChanges = [
  ['ESP32 DevKit V1', 'Kept', 'Powered from the 5 V rail at VIN'],
  ['SIMCom A7670C modem board', 'Kept', 'Powered from the 5 V rail at VIN, same header order as V1'],
  ['NEO-6M GPS board', 'Kept', 'Powered at 3.3 V, as in V1'],
  ['GPS buck converter', 'Kept', 'Turns 5 V into 3.3 V for the GPS board only'],
  ['C1, 1000 µF, and C2, 100 nF', 'Kept', 'Beside the modem power header, to support transmit bursts'],
  ['LTE and GPS antennas', 'Kept', 'Both screw onto jacks on the right side, GPS above LTE. The LTE antenna is drawn in black; the V1 units in the photos have a white one'],
  ['LiPo battery and its cradle', 'Removed', 'V2 has no battery'],
  ['CD42 charge and boost module', 'Removed', 'It only served the battery'],
  ['Rocker switch', 'Removed', 'Unplugging is the off switch'],
  ['Soft start for C1', 'Added', 'Limits the current surge when the tracker is plugged in'],
  ['Three wired 5 mm LEDs', 'Replaced', 'Three LEDs on a circuit board, seen through light pipes'],
  ['2-pin USB-C socket', 'Replaced', 'A socket rated 3 A with built-in 5.1 kΩ USB-C pull-downs'],
]

// ── Power source ────────────────────────────────────────────────────────
export const powerNeeds = [
  ['Adapter', 'Regulated USB-C vehicle adapter, 5 V at 3 A, with its own input fuse and surge protection'],
  ['Voltage at the adapter', '4.9 to 5.2 V while supplying 3 A'],
  ['Cable', 'USB-C to USB-C, 1 m or less, heavy power wires (20 AWG)'],
  ['Current while sending', 'About 0.7–1.0 A average, about 2.7 A in short 2G bursts (calculated)'],
  ['Not suitable without testing', 'An ordinary USB outlet in the bus, or a USB-A adapter'],
]

// Each branch of the common 5 V rail.
export const powerBranches = [
  ['ESP32 DevKit V1', '5 V to VIN', 'The board makes its own 3.3 V'],
  ['A7670C modem board', '5 V to VIN (header pin 1)', 'C1 and C2 sit beside this header'],
  ['GPS buck converter', '5 V to IN+', 'Set to 3.3 V before the GPS board is fitted. Feeds the GPS board only'],
  ['PWR light', '5 V through a resistor', 'Works without firmware'],
]

// Why each support part is on the board, and why others are not.
export const powerParts = [
  ['C1, 1000 µF electrolytic', 'Yes', 'Supplies the modem during transmit bursts. Beside VIN and GND, polarity marked with + on the board'],
  ['C2, 100 nF ceramic', 'Yes', 'Filters fast noise at the same two pins'],
  ['Input capacitor, 4.7 µF', 'Yes', 'USB expects 1 to 10 µF at the inlet'],
  ['Soft start: one MOSFET and four small parts', 'Yes', 'C1 is 100 times the 10 µF that USB allows at connection. Without control the surge is calculated at up to 20 A; with it, about 0.2 A'],
  ['5.1 kΩ USB-C pull-downs', 'Inside the socket', 'They tell a USB-C adapter to switch on its 5 V'],
  ['Fuse, surge protector, electronic fuse', 'No', 'The adapter must provide these. The board has no protection of its own against a faulty adapter'],
  ['Diode between the rail and the ESP32', 'No', 'Replaced by a rule: unplug the ESP32 board from the carrier before connecting it to a laptop'],
]

// ── User steps ──────────────────────────────────────────────────────────
export const returnSteps = [
  { title: 'Unplug USB-C', text: 'Pull the plug straight out to the left. The lights go out and tracking stops.' },
  { title: 'Unscrew both antennas', text: 'The GPS puck cable is on the upper connector. Straighten the LTE whip to the right before unscrewing it; this needs about 125 mm of free space beside the case.' },
  { title: 'Press the green latch', text: 'Push it toward the wall and hold it. This presses the cradle onto its adhesive instead of peeling it.' },
  { title: 'Slide the tracker up', text: 'Slide it about 60 mm until it clears the cradle. The cradle stays on the wall.' },
  { title: 'Return it', text: 'Return the tracker. If the cradle goes back too, pull its two adhesive tabs. Use two new strips the next time the cradle is mounted.' },
]

export const openSteps = [
  { title: 'Open the case', text: 'Remove four M3 screws from the back and lift off the lid. No wires are attached to it.' },
  { title: 'Take out the light board', text: 'Unplug the light lead, then lift out the USB keeper with the light board on it.' },
  { title: 'Unplug the inside leads', text: 'Unplug the USB lead and both antenna pigtails, and lay them clear of the board.' },
  { title: 'Take out the board', text: 'Remove four short M3 screws and lift the carrier straight out.' },
  { title: 'Refit in reverse', text: 'Slide the tracker down until the latch clicks, then reconnect LTE, GPS and power.' },
]

// ── Board ───────────────────────────────────────────────────────────────
export const boardFigures = [
  { src: 'v2/board/placement.webp', w: 1650, h: 1925, alt: 'Labelled drawing of the V2 carrier inside the case, from the front and from the side, with the ESP32 at the centre, GPS at the upper right, modem at the lower right and the light board at the lower left', caption: 'Placement inside the case, in millimetres. Amber marks module sizes and gaps that are estimates.' },
  { src: 'v2/board/board-bare.webp', w: 1314, h: 946, alt: 'V2 carrier with the ESP32, modem and GPS boards removed, showing their headers, the buck converter pads, and C1 and C2 beside the modem header', caption: 'Carrier without its modules. C1 and C2 stand beside the modem VIN and GND pins at the lower right.' },
]

export const boardFacts = [
  ['Size', '92 × 65 mm, 1.6 mm thick, two copper layers, with cut-outs for the USB socket and antenna jacks'],
  ['Modules', 'ESP32 DevKit V1, A7670C modem and NEO-6M GPS on headers. The buck converter is soldered under the ESP32'],
  ['Modem header', 'VIN, GND, TX, RX in the V1 order. The other three pins stay open, as in V1'],
  ['Serial pins', 'Unchanged from V1: modem on GPIO 5 and 18, GPS on GPIO 16 and 17'],
  ['Lights', 'Separate small board above the USB socket. LTE on GPIO 26, GSM on GPIO 27'],
  ['Antennas', 'Two SMA jacks on the right side. A short cable runs from each to the matching module'],
]

// ── Bench plan and open items ───────────────────────────────────────────
export const benchTests = [
  ['GPS supply, before fitting the GPS', 'Buck output', '3.25 to 3.35 V'],
  ['Startup current from C1', 'USB lead inside the case, 5 cold starts and 5 quick replugs', 'Peak under 1 A, and the adapter never restarts'],
  ['Modem VIN while sending on LTE', 'Scope at the test points beside C1', 'Never below 4.5 V, no reset in 30 minutes'],
  ['Modem VIN while sending on 2G', 'Same points, weak signal', 'Never below 4.0 V, no reset or lost registration'],
  ['Unplugging while sending', '200 times', 'The modem and SIM start and register every time'],
]

export const openTests = [
  ['Modem board markings', 'V1 wiring shows 5 V on header pin 1. Read VIN and GND on the breakout itself before ordering boards'],
  ['Module sizes', 'The smallest gaps, about 0.3 mm, depend on estimated sizes of the ESP32 and modem boards'],
  ['Buck converter', 'V1 pads match a 22 × 17 mm MP1584EN-type board. Check its holes on a full-size print'],
  ['Antenna plugs', 'They must be standard SMA with a centre pin. An RP-SMA plug screws on but does not connect'],
  ['USB-C socket', 'Its panel cut-out and pull-out strength are not on the maker’s drawing'],
  ['LTE and GSM lights', 'V1 firmware cannot tell LTE from 2G. Both lights stay off until a firmware update reads the mode and it is tested'],
  ['Cutting power', 'SIMCom warns that cutting the supply can damage the modem’s memory. V2 does this at every unplug'],
  ['Inside leads', 'The drawn GPS pigtail uses almost all of its length and both pigtails bend tightly. Try longer ones. The USB lead should be about 80 mm, not 150 mm'],
  ['Heat, vibration and adhesive', 'Latch, plastic and strips need tests at real cabin temperatures and on real panels'],
]

// ── Media ───────────────────────────────────────────────────────────────
export const video = {
  ready: false, // set to true once public/v2/assembly.mp4 and its poster exist
  src: 'v2/assembly.mp4', poster: 'v2/assembly-poster.webp', captions: 'v2/assembly.vtt', w: 1280, h: 720,
  text: 'Animation of the V2 CAD model, 71 seconds, no sound. It unplugs USB-C and both antennas, presses the latch and slides the tracker up out of its cradle. It then removes the rear screws, the lid, the light board, the inside leads and the carrier, and puts everything back.',
}

export const hero = {
  src: 'v2/installed.webp', w: 1600, h: 1200,
  alt: 'Charcoal V2 tracker in its wall cradle with a USB-C cable on the left, a black LTE antenna and the GPS antenna cable on the right, three front lights labelled PWR, LTE and GSM, and a green latch below',
  caption: 'Proposed V2 in its cradle, rendered from the CAD model. Antenna sizes are estimates.',
}

export const renders = [
  { src: 'v2/open.webp', w: 1600, h: 1000, alt: 'V2 case with the lid off and labels on the ESP32, GPS module, LTE modem, C1, C2, light board, USB lead, antenna cables and jacks', caption: 'Lid off. The buck converter is under the ESP32, and C2 is under the edge of the modem. Module sizes are estimates.' },
  { src: 'v2/exploded.webp', w: 1600, h: 900, alt: 'Exploded view from the cradle to the lid. A thin cable runs from the GPS jack to the GPS module and another from the LTE jack to the modem', caption: 'Exploded view. Each antenna jack has its own cable to its module.' },
  { src: 'v2/usb-section.webp', w: 1600, h: 800, alt: 'Cut through the left wall showing the USB-C plug, the socket held by a printed keeper, its wires and the plug on the carrier', caption: 'Cut through the left wall, front face at the top. The keeper holds the USB-C socket against the wall.' },
  { src: 'v2/photo-comparison.webp', w: 1600, h: 580, alt: 'Reference picture of the cradle design beside the V2 model from the same angle', caption: 'Selected reference picture beside the V2 model. The model has three lights instead of two and thinner antenna jacks.' },
]

// ── Checks on the model ─────────────────────────────────────────────────
export const fitChecks = [
  ['Circuit rules (ERC), both boards', 'No errors or warnings'],
  ['Layout rules (DRC) and match to the schematic, both boards', 'No violations, no unconnected items, no mismatches'],
  ['Closed case with boards, wires and antenna cables', 'No overlapping parts'],
  ['Lifting out the lid, light board and carrier', 'No collisions'],
  ['Plugging and unplugging USB-C in the cradle, sliding out, and the latch', 'No collisions. The tracker cannot slide out until the latch is pressed'],
  ['Smallest gap', '0.3 mm, between a screwdriver and the modem board (estimated size)'],
  ['Print files', 'All closed and valid'],
]

export const downloads = [
  { href: 'v2/files/mindogo-v2-assembly-step.zip', name: 'Complete assembly', type: 'STEP, zipped', size: '1.6 MB', text: 'Case, cradle and both circuit boards. Leads, coax and the USB cable are not included.' },
  { href: 'v2/files/mindogo-v2-case-step.zip', name: 'Case and cradle parts', type: 'STEP, zipped', size: '850 KB', text: 'One file for each printed part, for editing in CAD.' },
  { href: 'v2/files/mindogo-v2-case-stl.zip', name: 'Print files', type: 'STL, zipped', size: '1.1 MB', text: 'Base, lid, cradle, latch, USB keeper, light pipes and trim.' },
  { href: 'v2/files/mindogo-v2-kicad.zip', name: 'Circuit board source', type: 'KiCad 10, zipped', size: '343 KB', text: 'Schematics and layouts of the carrier and light board, with their libraries.' },
  { href: 'v2/files/mindogo-v2-gerbers.zip', name: 'Fabrication files', type: 'Gerber, zipped', size: '129 KB', text: 'Gerbers, drill files, parts lists, placement and rule-check reports. Do not order before the measurements above.' },
  { href: 'v2/files/mindogo-v2-carrier-schematic.pdf', name: 'Carrier schematic', type: 'PDF', size: '123 KB', text: 'The full carrier circuit on one sheet.' },
  { href: 'v2/files/mindogo-v2-carrier-bom.csv', name: 'Carrier parts list', type: 'CSV', size: '2 KB', text: 'Every part on the carrier.' },
]

export const revision = 'Proposed design, 24 December 2026: case ENV-B / MECH-B1, boards S-2, interface IF-2. Not built or tested.'
