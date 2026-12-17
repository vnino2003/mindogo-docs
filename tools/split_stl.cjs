// Split the print-plate STL (shell + lid side by side) into two binary STLs in assembly coordinates.
// Usage: node tools/split_stl.cjs ../hardware/casing/03.stl public/models   (writes shell.stl and lid.stl)
const fs = require('fs');
const [src, outDir] = process.argv.slice(2);
const t = fs.readFileSync(src, 'utf8');
const v = [...t.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].map(m => [+m[1], +m[2], +m[3]]);
const shell = [], lid = [];
for (let i = 0; i < v.length; i += 3) {
  const tri = [v[i], v[i + 1], v[i + 2]];
  const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
  if (cx < 122.5) shell.push(tri);
  else lid.push(tri.map(p => [p[0] - 160, p[1], p[2] + 40])); // lid print offset (outer_l+ext_l+15) -> assembled on body_h=40
}
function write(tris, file) {
  const b = Buffer.alloc(84 + tris.length * 50);
  b.write('NatsGo casing (from natsgo_casing.scad export)', 0);
  b.writeUInt32LE(tris.length, 80);
  tris.forEach((tri, i) => {
    const o = 84 + i * 50;
    const [a, c, d] = tri;
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    n.forEach((x, k) => b.writeFloatLE(x, o + k * 4));
    tri.forEach((p, j) => p.forEach((x, k) => b.writeFloatLE(x, o + 12 + j * 12 + k * 4)));
  });
  fs.writeFileSync(file, b);
  const mn = [0, 1, 2].map(k => Math.min(...tris.flat().map(p => p[k]))), mx = [0, 1, 2].map(k => Math.max(...tris.flat().map(p => p[k])));
  console.log(file, tris.length, 'tris', 'min', mn.map(x => x.toFixed(2)).join(','), 'max', mx.map(x => x.toFixed(2)).join(','));
}
write(shell, outDir + '/shell.stl');
write(lid, outDir + '/lid.stl');
