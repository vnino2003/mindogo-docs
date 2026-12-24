// Information architecture: page order drives the sidebar, breadcrumbs, sheet numbers and previous/next links.
// status: keys of data/status.js shown in the page header. basis: one line on where the page's facts come from.
export const navGroups = [
  { id: 'start', label: 'Start here' },
  { id: 'platform', label: 'MindoGo platform' },
  { id: 'security', label: 'Security' },
  { id: 'prototype', label: 'Tracking device' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'software', label: 'Firmware & data' },
  { id: 'operations', label: 'Operations' },
]

export const pages = [
  { id: 'overview', group: 'start', title: 'MindoGo overview', short: 'Overview', lead: 'What MindoGo is and how the tracking device fits in.' },
  { id: 'system', group: 'platform', title: 'System context', short: 'System context', lead: 'How tracking devices, driver phones, the backend and the apps connect, and how live tracking works.',
    status: ['proposed'], basis: 'Design for the first MindoGo release. Nothing on this page is built yet.' },
  { id: 'techstack', group: 'platform', title: 'Tech stack', short: 'Tech stack', lead: 'The tools proposed for MindoGo, why each was chosen, and what is still undecided.',
    status: ['proposed', 'existing'], basis: 'Proposed MindoGo stack, with the stack of this documentation site listed separately.' },
  { id: 'security', group: 'security', title: 'Security', short: 'Security', lead: 'How the tracking device, its data and the people using MindoGo are protected, boundary by boundary.',
    status: ['existing', 'proposed'], basis: 'What the prototype does today, and the controls proposed for MindoGo.' },
  { id: 'explorer', group: 'prototype', title: '3D device explorer', short: '3D explorer', lead: 'Open the enclosure virtually and inspect every part.', wide: true,
    status: ['existing', 'proposed'], basis: 'V1: casing and PCB from the design files, module bodies modelled from photos. V2: from its design files, not built.' },
  { id: 'simulator', group: 'prototype', title: 'Device simulator', short: 'Simulator', lead: 'Switch the prototype on and watch its lights, GPS, network and telemetry messages in real time.', wide: true,
    status: ['existing', 'verify'], basis: 'Simulates the documented firmware behaviour. A few durations are assumptions, listed at the bottom.' },
  { id: 'compare', group: 'prototype', title: 'V1 vs V2', short: 'V1 vs V2', lead: 'The tracker that exists today beside the proposed slide-in redesign: power, board, lights, casing, mounting and servicing.',
    status: ['existing', 'proposed', 'verify'], basis: 'V1 from the existing prototype. V2 from its design files only; no V2 unit has been built or tested.' },
  { id: 'specs', group: 'prototype', title: 'Technical specifications', short: 'Specifications', lead: 'Physical, electrical, positioning, communication and firmware specifications.',
    status: ['existing'], basis: 'From the firmware, PCB and casing files and module datasheets. Unmeasured values are flagged.' },
  { id: 'adaptation', group: 'prototype', title: 'Using the device with MindoGo', short: 'MindoGo setup', lead: 'Firmware and setup changes so the device reports to MindoGo.',
    status: ['proposed'], basis: 'Changes needed before the prototype can report to a MindoGo server.' },
  { id: 'architecture', group: 'hardware', title: 'Hardware architecture', short: 'Architecture', lead: 'How the prototype\'s modules connect, from satellites to the server it reports to.',
    status: ['existing'], basis: 'From the PCB netlist and the prototype firmware.' },
  { id: 'components', group: 'hardware', title: 'Components & bill of materials', short: 'Components & BOM', lead: 'Every part used in the prototype, with its role, ratings and connections.',
    status: ['existing'], basis: 'From the PCB, photos of built units and team confirmation of passive values.' },
  { id: 'pcb', group: 'hardware', title: 'Carrier PCB', short: 'PCB', lead: 'The custom 2-layer board that connects all modules, rendered from its fabrication files.',
    status: ['existing'], basis: 'Rendered from the EasyEDA fabrication export.' },
  { id: 'power', group: 'hardware', title: 'Power supply', short: 'Power supply', lead: 'How the device gets its power: 5 V USB in → CD42 → switch → 5 V rail, with a battery backup.',
    status: ['existing'], basis: 'Power path from the PCB. Current draw and runtime are estimates.' },
  { id: 'enclosure', group: 'hardware', title: 'Enclosure', short: 'Enclosure', lead: 'The parametric, 3D-printed PETG case and its openings.',
    status: ['existing'], basis: 'From the parametric casing model and the print file.' },
  { id: 'firmware', group: 'software', title: 'Firmware architecture', short: 'Firmware', lead: 'Libraries, timings and the main loop of the prototype\'s ESP32 firmware.',
    status: ['existing'], basis: 'From the prototype ESP32 firmware.' },
  { id: 'workflow', group: 'software', title: 'Operational workflow', short: 'Workflow', lead: 'What the prototype does from power-on to a delivered position, and what the lights mean.',
    status: ['existing'], basis: 'From the prototype ESP32 firmware.' },
  { id: 'communication', group: 'software', title: 'Communication protocols', short: 'Communication', lead: 'Serial links, the HTTPS exchange with the server and the telemetry message.',
    status: ['existing'], basis: 'From the prototype firmware and the server it reported to.' },
  { id: 'installation', group: 'operations', title: 'Installation & setup', short: 'Installation', lead: 'Mounting the device in a vehicle and bringing it online.',
    status: ['existing', 'verify'], basis: 'Procedure for the prototype. Mounting in jeepneys and vans still needs field testing.' },
  { id: 'troubleshooting', group: 'operations', title: 'Maintenance & troubleshooting', short: 'Troubleshooting', lead: 'Symptoms, likely causes and what to do.',
    status: ['existing'], basis: 'Derived from the status lights and retry logic in the firmware.' },
  { id: 'limitations', group: 'operations', title: 'Limitations & open items', short: 'Limitations', lead: 'What is approximate in this documentation and what still needs checking on a built unit.',
    status: ['verify'], basis: 'Everything that still has to be measured, tested or confirmed.' },
]

export const pageById = Object.fromEntries(pages.map(p => [p.id, p]))
export const groupById = Object.fromEntries(navGroups.map(g => [g.id, g]))
// sheet number, like a drawing set: "05 / 18"
export const sheetOf = id => String(pages.findIndex(p => p.id === id) + 1).padStart(2, '0')
export const sheetCount = String(pages.length).padStart(2, '0')
