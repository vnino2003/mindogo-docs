// Render PCB top/bottom textures (board area only) from the Gerber files.
// Usage: node tools/pcbtex.cjs <folder with the EasyEDA Gerber + drill files> <outDir>   (writes pcb-top.svg, pcb-bottom.svg)
// Then convert each SVG to PNG at 2048 px wide (e.g. open in Edge headless with --screenshot) and copy to public/models/.
const fs = require('fs');
const X = process.argv[2], out = process.argv[3];
const BOX = [153.035, 5.969, 100, 65], PX = 20.48;
function layer(file, color) {
  const t = fs.readFileSync(file, 'utf8'); const ap = {}; let cur = null, x = 0, y = 0, inReg = false, reg = []; const parts = [];
  for (let c of t.replace(/\r/g, '').split(/\*/)) {
    c = c.replace(/\n/g, '').replace(/^%+/, '').trim(); if (!c) continue; let m;
    if ((m = c.match(/^%?ADD(\d+)([CR]),([\d.]+)(?:X([\d.]+))?/))) { ap[m[1]] = { t: m[2], a: +m[3], b: m[4] ? +m[4] : +m[3] }; continue; }
    if (c.startsWith('G04') || c.startsWith('FS') || c.startsWith('MO') || c.startsWith('LP')) continue;
    if ((m = c.match(/^G54D(\d+)$/)) || (m = c.match(/^D(\d{2,})$/))) { if (+m[1] >= 10) cur = ap[m[1]]; continue; }
    if (c === 'G36') { inReg = true; reg = []; continue; }
    if (c === 'G37') { inReg = false; if (reg.length) parts.push(`<path d="${reg.join(' ')}Z" fill="${color}"/>`); continue; }
    if ((m = c.match(/^(G0[123])/))) c = c.slice(3);
    m = c.match(/^(?:X(-?\d+))?(?:Y(-?\d+))?(?:I(-?\d+))?(?:J(-?\d+))?(D0[123])$/); if (!m) continue;
    const nx = m[1] !== undefined ? +m[1] / 1e5 : x, ny = m[2] !== undefined ? -(+m[2] / 1e5) : y, d = m[5];
    if (inReg) reg.push((d === 'D02' ? 'M' : 'L') + nx + ' ' + ny);
    else if (d === 'D01' && cur) parts.push(`<line x1="${x}" y1="${y}" x2="${nx}" y2="${ny}" stroke="${color}" stroke-width="${cur.a}" stroke-linecap="round"/>`);
    else if (d === 'D03' && cur) parts.push(cur.t === 'C' ? `<circle cx="${nx}" cy="${ny}" r="${cur.a / 2}" fill="${color}"/>` : `<rect x="${nx - cur.a / 2}" y="${ny - cur.b / 2}" width="${cur.a}" height="${cur.b}" fill="${color}"/>`);
    x = nx; y = ny;
  }
  return parts.join('');
}
function drills(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/\r/g, ''); const tools = {}; let cur = 0; const parts = [];
  for (const l of t.split('\n')) {
    let m; if ((m = l.match(/^T(\d+)C([\d.]+)/))) { tools[m[1]] = +m[2]; continue; }
    if ((m = l.match(/^T(\d+)$/))) { cur = tools[m[1]] || 0; continue; }
    if ((m = l.match(/^X(-?[\d.]+)Y(-?[\d.]+)/)) && cur) parts.push(`<circle cx="${+m[1]}" cy="${-m[2]}" r="${cur / 2}" fill="#050505"/>`);
  }
  return parts.join('');
}
function svg(name, layers) {
  const [x0, y0, w, h] = BOX;
  const body = layers.map(([f, c]) => layer(X + '/' + f, c)).join('') + drills(X + '/Drill_PTH_Through.DRL');
  fs.writeFileSync(`${out}/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w * PX}" height="${h * PX}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#0b3b1c"/>${body}</svg>`);
}
svg('pcb-top', [['Gerber_TopLayer.GTL', '#12592b'], ['Gerber_TopSolderMaskLayer.GTS', '#d4aa4a'], ['Gerber_TopSilkscreenLayer.GTO', '#f4f4f0']]);
svg('pcb-bottom', [['Gerber_BottomLayer.GBL', '#12592b'], ['Gerber_BottomSolderMaskLayer.GBS', '#d4aa4a'], ['Gerber_BottomSilkscreenLayer.GBO', '#f4f4f0']]);
console.log('ok');
