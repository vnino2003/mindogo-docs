// Words used by the guide (the mascot, its tour and its assistant dialog).
// Layout and behaviour live in src/guide/. Ported from the portfolio's companion.

/** Loading-screen stages, in order. Each line shows while that stage is still loading. */
export const bootSteps = {
  fonts: 'Setting the type',
  images: 'Loading the photos',
  scripts: 'Starting the docs',
  ready: 'All set',
}

/**
 * Speech bubbles, chosen by what is on screen. Keys are section ids or page ids;
 * "default" is used everywhere else. Keep them short.
 */
export const whispers = {
  overview: ['Ask me about MindoGo!', 'Psst… the device spins.'],
  status: ['These marks tell you what exists.'],
  techstack: ['Open a layer to see why.', 'Frontend first, then down.'],
  security: ['Select a boundary to see its controls.'],
  simulator: ['Flip the switch!', 'Try 20× speed.'],
  explorer: ['Drag to turn the device.', 'Click a part.'],
  specs: ['Some values still need measuring.'],
  compare: ['V2 is a design, not a device yet.'],
  power: ['It keeps going on battery.'],
  default: ['Ask me!', 'Psst…', 'Need a hand?'],
}

/** One line when a page opens, the first time it is seen in a visit. Keys are page ids. */
export const arrivals = {
  techstack: 'Frontend first, then down the chain.',
  security: 'Start with the trust boundaries.',
  simulator: 'Press the power switch to start.',
  explorer: 'Click a part to learn what it does.',
  compare: 'V1 exists. V2 is still a design.',
  limitations: 'Everything still to verify is here.',
  troubleshooting: 'Find the symptom, then the fix.',
}

/**
 * Instant answers for short questions. `words` are matched against the question; the entry
 * with the most matching words wins, and earlier entries win ties.
 * Every reply repeats what the linked page says; nothing here is new information.
 */
export const destinations = [
  {
    words: /\b(v2|v1|version|versions|redesign|cradle|latch|adhesive|slide\w*)\b/i,
    href: '#/compare',
    reply: 'V2 is a proposed redesign: no battery, a USB-C supply, three front lights and a slide-in cradle. It has not been built yet. V1 is the prototype that exists today.',
    label: 'Open V1 vs V2',
  },
  {
    words: /\b(certificate|cert|tls|ssl|https|verif\w*|encrypt\w*)\b/i,
    href: '#/security/current',
    reply: 'The prototype sends its data over HTTPS, but it does not verify the server certificate yet. The docs list this as a known gap.',
    label: 'See prototype security details',
  },
  {
    words: /\b(simulat\w*|blink\w*|leds?|lights?)\b/i,
    href: '#/simulator',
    reply: 'The simulator lets you switch the prototype on and watch its lights, GPS, network and telemetry messages in real time.',
    label: 'Open the simulator',
  },
  {
    words: /\b(power|supply|battery|batteries|lipo|cd42|charg\w*|usb|runtime)\b/i,
    href: '#/power',
    reply: 'The vehicle’s 5 V USB socket powers the device and charges its LiPo. If that power is lost, the CD42 keeps it running on the battery.',
    label: 'Read Power supply',
  },
  {
    words: /\b(3d|model|explorer|rotate|stl)\b/i,
    href: '#/explorer',
    reply: 'The 3D explorer shows V1, the existing prototype, and the proposed V2. Click a part to see what it does.',
    label: 'Open the 3D explorer',
  },
  {
    words: /\b(flutter|nestjs|nest|node|postgres\w*|postgis|database|mapbox|stack|framework|backend|frontend)\b/i,
    href: '#/techstack',
    reply: 'The proposed stack is Flutter apps on a NestJS backend with PostgreSQL and PostGIS. Only the tracking device exists today.',
    label: 'See the tech stack',
  },
  {
    words: /\b(security|secure|privacy|keys?|secrets?)\b/i,
    href: '#/security',
    reply: 'Security is described by trust boundary, from the device to the apps, with what exists today and what is proposed.',
    label: 'Read Security',
  },
  {
    words: /\b(specs?|specifications?|weight|size|dimensions?)\b/i,
    href: '#/specs',
    reply: 'Key figures for the prototype are on the specifications page. Values that are not measured yet are marked.',
    label: 'See the specifications',
  },
  {
    words: /\b(trouble\w*|broken|fix|not working|errors?|offline)\b/i,
    href: '#/troubleshooting',
    reply: 'Troubleshooting lists each symptom with its likely cause and what to do.',
    label: 'Open Troubleshooting',
  },
  {
    words: /\b(install\w*|mount\w*|setup|set up)\b/i,
    href: '#/installation',
    reply: 'Installation covers mounting the device in a vehicle and checking that it reports.',
    label: 'Read Installation',
  },
  {
    words: /\b(bus|buses|jeep\w*|vans?|tricycles?|puvs?|vehicles?)\b/i,
    href: '#/system/vehicles',
    reply: 'Buses and modern jeepneys must carry a tracking device. Traditional jeepneys and vans can use a device or the driver’s phone GPS, and tricycles use the driver’s phone GPS.',
    label: 'See tracking by vehicle',
  },
]

export const fallbackReply = 'I can point you to the system design, the tech stack, security, the 3D device, the simulator, power, specifications or troubleshooting.'

/** Shown under the reply when no single page fits. */
export const suggestions = [
  ['System context', '#/system'],
  ['Tech stack', '#/techstack'],
  ['Security', '#/security'],
  ['Simulator', '#/simulator'],
  ['3D explorer', '#/explorer'],
  ['Power supply', '#/power'],
]

/**
 * The guided tour, in order.
 *
 * targets  CSS selectors, tried in order; the first one rendered on the current
 *          page and viewport is highlighted. A step whose target is missing is skipped.
 * page     the page id the step lives on. Omit for site-wide elements. When the
 *          tour runs elsewhere, steps for another page become one "bridge" step
 *          with a button to go there and continue.
 * bridge   what the guide says on that bridge step.
 */
export const tourSteps = [
  { id: 'welcome', page: 'overview', targets: ['.hero'], text: 'This is MindoGo: one platform for live public transport tracking in Mindoro.', bridge: 'The tour starts on the overview.', expression: 'happy', gesture: 'wave' },
  { id: 'status', page: 'overview', targets: ['.status-key', '#status'], text: 'Every page carries these marks. Most of MindoGo is still proposed; only the tracking device exists.', expression: 'focus', gesture: 'lean' },
  { id: 'nav', targets: ['[data-tour="nav"]', '[data-tour="menu"]'], text: 'The pages are grouped: the platform, security, the tracking device, its hardware and firmware.', gesture: 'lean' },
  { id: 'search', targets: ['[data-tour="search"]'], text: 'Search everything here. Press Ctrl K or / on any page.', gesture: 'nod' },
  { id: 'techstack', page: 'techstack', targets: ['.chain'], text: 'The proposed stack as a chain. Open a layer to see each tool and why it was picked.', bridge: 'Next: the tech stack.', expression: 'focus', gesture: 'lean' },
  { id: 'gap', page: 'security', targets: ['#gap', '.boundary-map'], text: 'The red mark is the one gap to know: HTTPS is used, but the server certificate is not checked yet.', bridge: 'Security has one thing everyone should know.', expression: 'focus', gesture: 'nod' },
  { id: 'simulator', page: 'simulator', targets: ['.sim-device'], text: 'Switch the prototype on here and watch its lights and messages in real time.', bridge: 'Want to see the device work?', expression: 'happy', gesture: 'hop' },
  { id: 'theme', targets: ['[data-tour="theme"]'], text: 'Light or dark: switch here.', gesture: 'lean' },
  { id: 'assistant', targets: ['[data-tour="assistant"]'], text: 'And me! Click me anytime to ask about MindoGo or the device.', expression: 'happy', gesture: 'hop' },
]

/** The first-visit invitation. The first line is the time-of-day welcome; the last carries the buttons. */
export const tourInvite = {
  lines: ['', 'Want a quick tour? It takes a minute.'],
  start: 'Show me around',
  dismiss: 'No thanks',
}

/** Offered when the tour is reopened after being closed partway. */
export const tourResume = { text: 'Pick up where we left off?', resume: 'Continue', restart: 'Start over' }

export const tourDone = 'That’s the tour! Replay it anytime from my menu.'
