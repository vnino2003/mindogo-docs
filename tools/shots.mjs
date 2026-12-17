// Capture documentation screenshots through the Chrome DevTools Protocol (Edge, headless).
// Usage: npm run dev (port 5190), then: node tools/shots.mjs docs/screenshots
// Needs Microsoft Edge (or set EDGE_PATH to a Chromium-based browser). No npm dependencies.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = process.argv[2]
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const port = 9333
const base = 'http://localhost:5190/'
const profile = join(tmpdir(), 'mindogo-docs-shots')
mkdirSync(out, { recursive: true })

const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))

let targets
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) }
}
const page = targets.find(t => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise(r => ws.addEventListener('open', r, { once: true }))
let id = 0
const pending = new Map()
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
})
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value

await send('Page.enable')
await send('Runtime.enable')

async function shot(name, { w = 1440, h = 900, mobile = false, dark = false, hash, setup, wait = 3500 }) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
  await evaluate(`localStorage.setItem('mindogo-docs-theme', '${dark ? 'dark' : 'light'}'); 1`)
  await send('Page.navigate', { url: base + '?s=' + name + '#/' + hash })
  await sleep(wait)
  if (setup) { await evaluate(`(async () => { ${setup} })()`); await sleep(1800) }
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}

const click = (sel, text) => `[...document.querySelectorAll('${sel}')].find(b => b.textContent.trim() === '${text}')?.click(); await new Promise(r => setTimeout(r, 300));`
const scrollTo = id => `document.getElementById('${id}').scrollIntoView(); await new Promise(r => setTimeout(r, 400));`

await shot('after-overview-desktop', { hash: 'overview' })
await shot('after-overview-dark', { hash: 'overview', dark: true })
await shot('after-explorer-desktop', { hash: 'explorer' })
await shot('after-explorer-xray', { hash: 'explorer', setup: click('.seg button', 'X-ray') + "[...document.querySelectorAll('.part-index button')].find(b => b.textContent.includes('A7670C'))?.click();" })
await shot('after-explorer-exploded', { hash: 'explorer', dark: true, setup: click('.seg button', 'Exploded') })
await shot('after-pcb-desktop', { hash: 'pcb', setup: scrollTo('interactive') })
await shot('after-architecture-desktop', { hash: 'architecture', setup: scrollTo('interconnect') })
await shot('after-power-desktop', { hash: 'power', setup: scrollTo('distribution') })
await shot('after-security-desktop', { hash: 'security', setup: scrollTo('boundaries') })
await shot('after-security-mechanisms', { hash: 'security', dark: true, setup: scrollTo('flow') })
await shot('after-components-desktop', { hash: 'components', setup: `document.querySelector('.bom-row-btn').click(); await new Promise(r => setTimeout(r, 200)); ${scrollTo('bom')}` })
await shot('after-overview-mobile', { hash: 'overview', w: 390, h: 844, mobile: true })
await shot('after-explorer-mobile', { hash: 'explorer', w: 390, h: 844, mobile: true })
await shot('after-nav-mobile', { hash: 'security', w: 390, h: 844, mobile: true, setup: `document.querySelector('.menu-btn').click();` })

ws.close()
edge.kill()
process.exit(0)
