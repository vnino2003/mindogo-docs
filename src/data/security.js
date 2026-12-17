// Device and data security for MindoGo. No keys, SIM credentials or personal location data appear here.
// `current` is what the existing prototype does. `devicePlan` and `privacy` are proposed for MindoGo and not built.
// `boundaries` groups both by trust boundary; it refers to entries by their name so each fact is written once.

// What the existing prototype has today.
export const current = [
  ['HTTPS transport', 'The prototype sends data over HTTPS, but it does not yet verify the server certificate. This leaves the connection vulnerable to a server-impersonation attack.'],
  ['API key', 'Every request carries a key. Right now all units share the same key.'],
  ['Device ID', 'Each message includes the ESP32\'s factory MAC address and a device code.'],
  ['No open ports', 'The device only sends data out. It runs no server, and Wi-Fi and Bluetooth are off.'],
  ['Secrets file', 'The key and server address are kept in secrets.h, which is not uploaded to git.'],
]

// Proposed controls for device identity, telemetry and the receiving API.
export const devicePlan = [
  { title: 'Register and assign every device', text: 'A MindoGo admin registers each unit and assigns it to one vehicle. Unknown, disabled or unassigned devices cannot update a vehicle on the commuter map.' },
  { title: 'One key per device', text: 'Each unit gets its own secret key. The server stores only a hash of it, so a leaked database does not leak keys.' },
  { title: 'Check the server certificate', text: 'Load the server\'s root certificate into the A7670C modem and turn on certificate checking, so the device only talks to the real MindoGo server.' },
  { title: 'Disable lost or stolen units', text: 'An admin can turn off a single device instantly. Its data is ignored and an alert is raised if it reports again.' },
  { title: 'Reject bad or repeated data', text: 'The server checks coordinate ranges, message format, GPS time and device identity. A sequence number or other replay check must be added to the firmware before repeated reports can be reliably rejected.' },
  { title: 'Limit traffic and request size', text: 'Apply limits per device and per network source, cap telemetry payload size, and set request timeouts. These reduce abuse and resource exhaustion but do not guarantee protection against a large DDoS attack.' },
  { title: 'No secrets in code', text: 'No fallback key in the firmware, and keys are never printed to the serial log.' },
  { title: 'Monitor suspicious reports', text: 'Log rejected keys, repeated failures and implausible telemetry for admin review without logging secret keys.' },
]

// How a location report is protected, step by step (proposed flow).
export const telemetryFlow = [
  { step: 'Send', text: 'The proposed firmware builds a report with device identity, position, GPS time and a replay-check value.' },
  { step: 'Secure connection', text: 'The device opens an HTTPS connection and verifies the server certificate; certificate checking still needs to be added to the prototype.' },
  { step: 'Verify key', text: 'The server checks the device\'s own key. Unknown or disabled devices are refused.' },
  { step: 'Check report', text: 'The server checks size, format, coordinates, time, replay value, rate limits and the assigned vehicle.' },
  { step: 'Save', text: 'Only an accepted report updates the assigned vehicle\'s latest location.' },
]

// Apps and personal data (proposed).
export const privacy = [
  ['Sign-in', 'Drivers, operators and admins have accounts. Drivers and operators are verified by an admin. Admins use two-factor sign-in.'],
  ['Permissions', 'Each role sees only what it needs: commuters see the live map and vehicle details, drivers their own duty status, operators only their own fleet.'],
  ['Location sharing', 'A driver\'s phone location is shared only while the driver is on duty. The live map shows vehicles, not commuters.'],
  ['Consent', 'Drivers agree to location sharing in the app and can go off duty at any time. The Data Privacy Act of 2012 (RA 10173) applies.'],
  ['Data retention', 'Detailed location points are kept only for a limited period. The exact period is still to be decided.'],
  ['Activity log', 'Sign-ins, device registration and admin actions are recorded.'],
]

// Trust boundaries, from the vehicle to the people using MindoGo.
// now: names from `current`; plan: titles from `devicePlan` or names from `privacy`; gap: a known weakness today.
export const boundaries = [
  { id: 'device', name: 'Tracking device', trust: 'In the vehicle. Anyone with physical access can open it.',
    summary: 'The unit itself, its firmware and the secrets stored on it.',
    now: ['Device ID', 'No open ports', 'Secrets file'], plan: ['No secrets in code', 'Disable lost or stolen units'] },
  { id: 'network', name: 'Mobile network', trust: 'Public LTE. Not controlled by MindoGo.',
    summary: 'The path between the modem and the server. Anything sent here must be encrypted and sent to the right server.',
    now: ['HTTPS transport'], plan: ['Check the server certificate'], gap: 'HTTPS transport' },
  { id: 'edge', name: 'Device endpoint', trust: 'Reachable from the internet.',
    summary: 'The server address that receives location reports. It must decide which reports to believe.',
    now: ['API key'], plan: ['Register and assign every device', 'One key per device', 'Reject bad or repeated data', 'Limit traffic and request size'] },
  { id: 'backend', name: 'Backend & database', trust: 'Run by MindoGo.',
    summary: 'Where vehicles, devices and locations are stored and where admins act.',
    now: [], plan: ['Monitor suspicious reports', 'Data retention', 'Activity log'] },
  { id: 'people', name: 'Apps & people', trust: 'Commuters, drivers, operators and admins.',
    summary: 'Who can sign in, and what each role is allowed to see.',
    now: [], plan: ['Sign-in', 'Permissions', 'Location sharing', 'Consent'] },
]
