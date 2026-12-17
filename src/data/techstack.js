// MindoGo tech stack. Statuses use data/status.js keys.
// The application stack is proposed; only the tracking device exists today.
// The documentation site's own stack is listed separately (docsStack) because it is not part of MindoGo.

// Proposed application stack as a chain, top (people) to bottom (vehicles).
// `link` labels the connection to the next layer; `side` layers are used alongside the chain.
export const layers = [
  { id: 'apps', layer: 'Frontend', note: 'What people use', link: 'HTTPS + WebSocket',
    items: [
      { part: 'Mobile apps (commuter + driver)', tool: 'Flutter (Dart)', status: 'proposed', why: 'One codebase for Android and iOS, runs smoothly on low-cost phones, and has mature plugins for maps and background phone GPS.' },
      { part: 'MindoGo internal admin web', tool: 'Flutter web (Dart)', status: 'proposed', why: 'The MindoGo team can register providers, vehicles and devices, then assign each tracker to a vehicle. A provider dashboard can be added later if needed.' },
    ] },
  { id: 'backend', layer: 'Backend', note: 'Logic and live updates', link: 'SQL',
    items: [
      { part: 'API and device endpoint', tool: 'Node.js + NestJS (TypeScript)', status: 'proposed', why: 'Organized structure for the API, sign-in, permissions, the device endpoint and live updates.' },
      { part: 'Live updates', tool: 'Socket.IO', status: 'proposed', why: 'Pushes each new vehicle location to open apps instantly, and reconnects on weak signal.' },
    ] },
  { id: 'data', layer: 'Database', note: 'Stored state', link: 'Backend and database run on',
    items: [
      { part: 'Database', tool: 'PostgreSQL + PostGIS', status: 'proposed', why: 'Reliable database with map queries, like "vehicles within 1 km of me".' },
    ] },
  { id: 'hosting', layer: 'Hosting', note: 'Where it runs', link: 'Receives each device\'s location over HTTPS, about every 10 s',
    items: [
      { part: 'Server', tool: 'One VPS with Docker + Caddy', status: 'proposed', why: 'Planned to be enough for the pilot; Caddy handles HTTPS certificates automatically.' },
    ] },
  { id: 'field', layer: 'Tracking device', note: 'In the vehicle', link: null,
    items: [
      { part: 'Tracking device', tool: 'ESP32 + NEO-6M GPS + A7670C LTE (Arduino C++)', status: 'existing', why: 'The existing prototype. Planned as required for buses and modern jeepneys, and optional for traditional jeepneys and vans; it sends location over HTTPS about every 10 seconds.' },
    ] },
  { id: 'services', layer: 'External services', note: 'Used by the frontend and backend', link: null, side: true,
    items: [
      { part: 'Maps', tool: 'Mapbox Maps SDK for Flutter', status: 'proposed', why: 'Displays vehicles on Android, iOS and web. Offline map regions are an option on mobile, subject to Mapbox usage and pricing.' },
      { part: 'Map alternative', tool: 'MapLibre + OpenFreeMap (Liberty style)', status: 'verify', why: 'The earlier capstone web app uses MapLibre GL JS with OpenFreeMap tiles instead of Mapbox for map rendering. Reusing this approach in MindoGo needs a suitable Flutter integration and a check of tile-service terms, coverage and reliability. It does not provide Mapbox directions, traffic or terrain by itself.' },
      { part: 'Push notifications', tool: 'Firebase Cloud Messaging', status: 'proposed', why: 'Alerts operators when a device goes offline, and commuters about service updates.' },
    ] },
]

// flat list for search
export const stack = layers.flatMap(l => l.items)

// Decision record: what was chosen, what else was considered, and why.
export const decisions = [
  { topic: 'Mobile framework', status: 'proposed', chosen: 'Flutter (Dart)', considered: 'React Native; Ionic Vue + Capacitor',
    why: 'One codebase for Android and iOS that stays smooth on low-cost phones, with mature map and background-GPS plugins. The framework does not decide whether the backend can receive device data.' },
  { topic: 'Admin web', status: 'proposed', chosen: 'Flutter web (Dart)', considered: 'Vue 3 + Vite',
    why: 'Keeps the admin tools in the same language and codebase as the mobile apps for a small team.' },
  { topic: 'Receiving device data', status: 'proposed', chosen: 'An HTTPS endpoint in the NestJS backend', considered: 'A separate protocol adapter',
    why: 'The prototype already sends JSON by HTTPS POST, so no adapter is needed. An adapter only becomes necessary if a third-party tracker with its own protocol is added.' },
  { topic: 'Map provider', status: 'verify', chosen: 'Mapbox Maps SDK for Flutter (proposed)', considered: 'MapLibre + OpenFreeMap Liberty, as used in the earlier capstone web app',
    why: 'Mapbox offers a Flutter SDK and optional offline regions. MapLibre with OpenFreeMap is an existing web implementation the team knows, but its Flutter integration and required map services need evaluation. Compare coverage, usage terms, cost and offline needs before choosing.' },
]

// Choices that are still open.
export const openChoices = [
  { title: 'Map provider and usage', status: 'verify', text: 'Compare Mapbox with MapLibre + OpenFreeMap Liberty. Check Flutter support, Mindoro coverage, tile-service terms and reliability, offline maps, and expected usage cost before committing.' },
  { title: 'Telemetry volume and retention', status: 'verify', text: 'At one report every 10 s, each device sends about 8,640 reports a day. Database size and how long detailed points are kept still need to be set.' },
  { title: 'Server size for the pilot', status: 'verify', text: 'One VPS is an assumption. It has not been load-tested with real devices or app users.' },
  { title: 'Operator dashboard', status: 'future', text: 'Whether operators get their own web access in the pilot, or the MindoGo team manages vehicles for them at first.' },
]

export const weakSignal = [
  ['Small messages', 'Location reports are only a few hundred bytes.'],
  ['Last known position', 'If a device loses signal, the map keeps its last position with the time it was updated.'],
  ['Device retries', 'The device retries every 30 seconds until the network is back.'],
  ['Offline map option', 'Selected Mapbox map regions can be downloaded on Android and iOS, but not web. Offline maps do not provide live vehicle locations.'],
]

export const later = [
  ['Cashless payment', 'Payment gateway for e-wallets and cards.'],
  ['Ticketing device', 'GPS + RFID + receipt printer for buses and modern jeepneys.'],
  ['Compact tracker', 'Smaller, cheaper tracking device for vans and traditional jeepneys.'],
  ['Tricycle booking', 'Request a tricycle pickup from the app.'],
  ['Ticketing integration', 'Connect to operators\' existing ticketing systems.'],
]

// This documentation site (exists; not part of MindoGo).
export const docsStack = [
  ['Vue 3', 'Pages and components'],
  ['Vite 7', 'Dev server and production build'],
  ['Three.js', '3D device explorer: loads the casing STL files and PCB textures'],
  ['IBM Plex Sans & Mono', 'Typefaces, self-hosted through Fontsource (SIL Open Font License)'],
  ['Plain CSS', 'Design tokens and components in one stylesheet; no UI framework'],
  ['Hash router', 'A small built-in router; no routing library'],
]
