// MindoGo project facts: identity, how the platform works, tracking per vehicle type, and the live tracking flow.

export const project = {
  name: 'MindoGo',
  title: 'MindoGo: A Unified Provincial Transportation Platform',
  region: 'Mindoro',
  docsVersion: 'Technical documentation · December 2026',
  summary: 'MindoGo is a proposed commuter app for tracking buses, jeepneys, vans and tricycles on one map.',
}

export const howItWorks = [
  { title: 'Tracking device', text: 'A GPS/LTE unit required in buses and modern jeepneys, and optional in traditional jeepneys and vans. It sends the vehicle\'s location to the server about every 10 seconds, with no driver action needed.' },
  { title: 'Driver app (phone GPS)', text: 'For tricycles, and for traditional jeepneys or vans without a device. The driver goes on duty and the phone shares its location.' },
  { title: 'Commuter app', text: 'Shows nearby vehicles on a live map, with route, vehicle details and when each location was last updated.' },
  { title: 'Operator & admin web', text: 'Operators manage their vehicles and devices. Admins register devices and monitor which ones are online.' },
]

// Which tracking source each vehicle type uses.
export const trackingByVehicle = [
  ['Bus', 'Tracking device', 'Required'],
  ['Modern jeepney', 'Tracking device', 'Required'],
  ['Traditional jeepney', 'Tracking device or driver phone GPS', 'Device optional'],
  ['Van', 'Tracking device or driver phone GPS', 'Device optional'],
  ['Tricycle', 'Driver phone GPS', 'No device'],
]

// ── System context ──────────────────────────────────────────────────────
export const systemParts = [
  { id: 'device', name: 'Tracking devices', does: 'Required in buses and modern jeepneys; optional in traditional jeepneys and vans. Send position, speed, GPS quality and signal strength about every 10 seconds.' },
  { id: 'driver', name: 'Driver app', does: 'Phone GPS for tricycles and for traditional jeepneys or vans without a device. Shares location only while the driver is on duty.' },
  { id: 'ingest', name: 'Device endpoint', does: 'Receives location reports from devices over HTTPS and checks each device\'s key.' },
  { id: 'api', name: 'Backend', does: 'Puts device and phone locations into one format, links each one to its vehicle, and marks vehicles online or offline.' },
  { id: 'db', name: 'Database', does: 'Vehicles, devices, routes, latest locations and short location history, with map (geospatial) queries.' },
  { id: 'live', name: 'Live updates', does: 'Sends each new location to the commuter apps that have the map open.' },
  { id: 'commuter', name: 'Commuter app', does: 'Live map of vehicles, vehicle and route details, and the time of each vehicle\'s last update.' },
  { id: 'provider', name: 'Operator & admin web', does: 'Register devices, link them to vehicles, manage routes, and see which devices are offline.' },
]

// How one location update travels from the vehicle to the commuter's map.
export const trackingFlow = [
  { title: 'Device reads GPS', text: 'The NEO-6M gets the position. The ESP32 builds a message with the position, speed, GPS time and device ID.' },
  { title: 'Send over LTE', text: 'The A7670C modem sends the message to the MindoGo server over HTTPS, about every 10 seconds.' },
  { title: 'Server checks it', text: 'The server checks the device key, the coordinates and the time, then finds which vehicle the device is installed in.' },
  { title: 'Save the location', text: 'The vehicle\'s latest location is updated in the database.' },
  { title: 'Update the map', text: 'The new location is pushed to every commuter app showing that area, and the vehicle marker moves.' },
]

export const exceptions = [
  { case: 'Device stops reporting', handling: 'After 3 minutes without a message the vehicle is marked offline, hidden from the live map, and the operator and admin are alerted.' },
  { case: 'No GPS fix', handling: 'The device sends its status without coordinates. The map keeps the last known position with "last updated N min ago".' },
  { case: 'Weak mobile signal', handling: 'The device retries every 30 seconds. The map shows the last known position until a new one arrives.' },
  { case: 'Vehicle switched off', handling: 'The device runs on its backup battery for a few hours, then goes offline.' },
  { case: 'Driver phone GPS off', handling: 'A tricycle, traditional jeepney or van using phone GPS disappears from the map until the driver goes on duty again.' },
  { case: 'Device removed or stolen', handling: 'An admin disables the device. Its data is ignored and an alert is raised if it reports again.' },
]

export const roles = [
  ['Commuter', 'Live map of vehicles, routes and vehicle details'],
  ['Driver', 'Their own on-duty status and location (phone GPS users)'],
  ['Operator', 'Their own vehicles, devices and routes'],
  ['Admin', 'Device registration, account verification, overall monitoring'],
]
