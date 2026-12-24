// Search index built from the same data the pages render.
import { pages } from './pages.js'
import { components, specs, troubleshooting, ledStates, payload, protocols, enclosure, installation, firmware, adaptation } from './device.js'
import { devicePlan, current, privacy, boundaries } from './security.js'
import { systemParts, trackingFlow, trackingByVehicle, exceptions, roles } from './project.js'
import { stack, later, decisions, openChoices } from './techstack.js'
import { comparison, lights, componentChanges, powerNeeds, powerBranches, powerParts, returnSteps, openSteps, benchTests, openTests, video } from './v2.js'

export const entries = []
const add = (title, page, anchor, text, kind) => entries.push({ title, page, anchor, text, kind, hay: (title + ' ' + text).toLowerCase() })

for (const p of pages) add(p.title, p.id, '', p.lead, 'Page')
// MindoGo platform
for (const p of systemParts) add(p.name, 'system', 'components', p.does, 'System')
for (const st of trackingFlow) add(st.title, 'system', 'tracking', 'Live tracking: ' + st.text, 'Live tracking')
for (const [v, src, d] of trackingByVehicle) add(v + ': ' + src, 'system', 'vehicles', d, 'Vehicle type')
for (const e of exceptions) add(e.case, 'system', 'exceptions', e.handling, 'Live tracking')
for (const [r, can] of roles) add('Role: ' + r, 'system', 'roles', can, 'Role')
for (const t of stack) add(t.part + ': ' + t.tool, 'techstack', 'stack', t.why, 'Tech stack')
for (const [n, d] of later) add(n, 'techstack', 'later', d, 'Later feature')
for (const d of decisions) add('Decision: ' + d.topic, 'techstack', 'decisions', d.chosen + '. ' + d.why, 'Tech stack')
for (const o of openChoices) add(o.title, 'techstack', 'open', o.text, 'Open choice')
// Security
for (const d of devicePlan) add(d.title, 'security', 'device', d.text, 'Device security')
for (const [n, d] of current) add(n, 'security', 'current', d, 'Device security')
for (const b of boundaries) add('Trust boundary: ' + b.name, 'security', 'boundaries', b.trust + ' ' + b.summary, 'Security')
for (const [n, d] of privacy) add(n, 'security', 'privacy', d, 'Privacy')
// Device
for (const [n, d] of adaptation) add('MindoGo setup: ' + n, 'adaptation', 'changes', d, 'Device setup')
for (const c of components) add(c.name, 'components', c.id, [c.role, c.model, c.ref, c.voltage, c.iface, ...c.specs].join(' '), 'Component')
for (const g of specs) for (const [k, v] of g.rows) add(`${k}: ${v}`, 'specs', '', g.group, 'Specification')
for (const t of troubleshooting) add(t.symptom, 'troubleshooting', '', t.cause + ' ' + t.action, 'Troubleshooting')
for (const l of ledStates) add(`${l.led} — ${l.pattern}`, 'workflow', 'lights', l.meaning, 'Status light')
for (const [f, , d] of payload) add(f, 'communication', 'payload', d, 'Telemetry field')
for (const [link, proto, rate, detail] of protocols) add(link, 'communication', 'links', `${proto} ${rate} ${detail}`, 'Protocol')
for (const [k, v] of enclosure) add(k, 'enclosure', '', v, 'Enclosure')
for (const s of installation) add(s.title, 'installation', '', s.text, 'Installation')
for (const [k, v] of [...firmware.facts, ...firmware.timings]) add(k, 'firmware', '', v, 'Firmware')
// V1 vs V2 (V2 is proposed, so every entry says so)
for (const c of comparison) add('V1 vs V2: ' + c.topic, 'compare', 'differences', `V1: ${c.v1} Proposed V2: ${c.v2}`, 'V1 vs V2')
for (const [k, v1, v2] of lights) add('V2 light: ' + k, 'compare', 'lights', `V1: ${v1}. Proposed V2: ${v2}`, 'V1 vs V2')
for (const [n, change, why] of componentChanges) add(`${n}: ${change.toLowerCase()} in V2`, 'compare', 'components', why, 'V1 vs V2')
for (const [k, v] of powerNeeds) add('Proposed V2 power: ' + k, 'compare', 'power', v, 'V1 vs V2')
for (const [k, v, note] of powerBranches) add('Proposed V2 5 V branch: ' + k, 'compare', 'power', `${v}. ${note}`, 'V1 vs V2')
for (const [k, fitted, why] of powerParts) add('Proposed V2 power part: ' + k, 'compare', 'power', `Fitted: ${fitted}. ${why}`, 'V1 vs V2')
for (const s of openSteps) add('Service V2 tracker: ' + s.title, 'compare', 'return', s.text, 'V1 vs V2')
for (const [t, where, pass] of benchTests) add('V2 bench test: ' + t, 'compare', 'bench', `${where}. Pass: ${pass}`, 'V1 vs V2')
for (const s of returnSteps) add('Remove V2 tracker: ' + s.title, 'compare', 'return', s.text, 'V1 vs V2')
for (const [t, why] of openTests) add('V2 to test: ' + t, 'compare', 'open', why, 'V1 vs V2')
add('V2 3D model', 'explorer', 'v2', 'Turn, open and explode the proposed V2 tracker in the 3D explorer', 'V1 vs V2')
if (video.ready) add('V2 assembly video', 'compare', 'video', 'Assembly and disassembly animation of the proposed V2 tracker, cradle and board', 'V1 vs V2')
add('V2 design files', 'compare', 'files', 'Download STEP, STL, KiCad, Gerber and BOM files for the proposed V2 tracker', 'V1 vs V2')

export function search(q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  return entries
    .map(e => {
      let score = 0
      for (const t of terms) {
        if (!e.hay.includes(t)) return null
        score += e.title.toLowerCase().includes(t) ? 3 : 1
      }
      return { ...e, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
}
