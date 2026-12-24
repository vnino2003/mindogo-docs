// The two devices the 3D viewer can show. Each has its parts, camera views and texts.
import * as v1 from '../data/parts3d.js'
import * as v2 from '../data/parts3dV2.js'
import { componentById } from '../data/device.js'

export const deviceModels = {
  v1: {
    ...v1, id: 'v1', orient: 'floor', shellId: 'shell',
    hideNoCase: ['shell', 'lid', 'lidScrews'],
    compactCamera: [[230, 150, 250], [14, 26, 0]],
    docOf: p => (p?.doc ? componentById[p.doc] : null),
    linkOf: p => (p?.doc ? ['components', p.doc] : null),
    accuracyTags: [['cad', 'Casing CAD'], ['fab', 'PCB fab files'], ['approx', 'Approximate']],
    accuracyNote: "Casing, PCB and part positions come from the project's CAD and fabrication files. Module bodies, the switch, USB-C socket and antennas are modelled from photos; wire routes are approximate. Modes here are visual only.",
  },
  v2: {
    ...v2, id: 'v2', orient: 'wall', shellId: 'v2Base', glb: 'models/v2/tracker.glb',
    hideNoCase: ['v2Base', 'v2Lid', 'v2LidScrews', 'v2Cradle', 'v2Latch', 'v2LatchScrews'],
    compactCamera: [[165, 80, 330], [18, 22, 5]],
    compactMinFov: 46, // keeps both antennas in view
    explodeCamera: [[-420, 190, 330], [8, 2, 42]],
    docOf: p => p?.info || null,
    linkOf: p => (p?.info ? ['compare', p.info.section] : null),
    accuracyTags: [['cad', 'Case CAD'], ['fab', 'Board files'], ['approx', 'Estimated']],
    accuracyNote: 'Proposed design, not built. The case and board come from the V2 design files. Module and antenna sizes are estimates, and wire routes are illustrative. Modes here are visual only.',
  },
}
