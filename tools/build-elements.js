// Rebuilds elements.js from the Rebrickable catalog.
// Download elements.csv.gz from https://rebrickable.com/downloads/ then run:
//   node tools/build-elements.js path/to/elements.csv.gz
const fs = require('fs'), zlib = require('zlib'), path = require('path');
require('../engine.js');
const B = globalThis.Bricks, found = {};
for (const line of zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString().trim().split(/\r?\n/).slice(1)) {
  const [element, part, color] = line.split(',');
  for (const p of B.PARTS) if ((p.id === part || p.alt.includes(part)) && B.colorById.has(+color)) (found[p.id + '|' + color] ??= new Set()).add(element);
}
const seven = e => e.length >= 7 ? 1 : 0, rows = []; // seven-digit numbers are newer than six-digit ones
for (const p of B.PARTS) for (const c of B.COLORS) {
  const k = p.id + '|' + c.id;
  if (found[k]) rows.push(`  "${k}": "${[...found[k]].sort((a, b) => seven(b) - seven(a) || b - a).join(' ')}"`);
}
fs.writeFileSync(path.join(__dirname, '..', 'elements.js'), '// LEGO element numbers from the Rebrickable catalog (rebrickable.com/downloads), newest first.\n// ELEMENTS["design number|Rebrickable color id"] = "id id id"\nwindow.ELEMENTS = {\n' + rows.join(',\n') + '\n};\n');
