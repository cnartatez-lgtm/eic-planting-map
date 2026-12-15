// Run with Node.js. No network or third-party packages are needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const read = name => {
  const file = fs.readFileSync(path.join(__dirname, 'data', name + '.js'), 'utf8');
  return JSON.parse(file.slice(file.indexOf('=') + 1).trim().replace(/;$/, ''));
};
const churches = read('churches'), places = read('places'), zones = read('zones');
const { region, areas, departments, districts, programs } = read('residents');
const rows = [...churches, ...places, ...areas, ...departments, ...districts, ...programs];
assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
for (const r of rows) {
  assert.ok(r.name && r.source && r.detail !== '' && r.id, r.id);
  assert.match(r.id, /^[a-z0-9-]+$/);
  assert.ok(['http:', 'https:'].includes(new URL(r.url).protocol), r.id);
  assert.ok(r.lat > 48 && r.lat < 49.3 && r.lng > 1.3 && r.lng < 3.6, r.id);
}
assert.equal(churches.length, 48);
assert.equal(new Set(churches.map(r => [r.lng, r.lat].join(','))).size, 46);
assert.equal(churches.filter(c => c.language.includes('English') && !c.language.includes('to confirm')).length, 32);
assert.equal(places.filter(r => r.english).length, 11);
for (const layer of ['work', 'study']) {
  const group = places.filter(r => r.layer === layer);
  assert.equal(group.length, layer === 'work' ? 72 : 30);
  for (const r of group) {
    assert.ok(zones[r.id.split('-')[1]], r.id);
    assert.ok(r.metric <= r.population && r.metric >= (layer === 'work' ? 3000 : 200), r.id);
  }
}
assert.equal(programs.reduce((n, r) => n + r.count, 0), 73);
for (const r of [...departments, ...districts]) {
  assert.equal(r.uk + r.us + r.ca, r.total);
  assert.ok(['Polygon', 'MultiPolygon'].includes(r.geometry.type));
}
for (const k of ['uk', 'us', 'ca']) {
  const sum = departments.reduce((n, r) => n + r[k], 0);
  assert.ok(Math.abs(region[k] - sum) <= departments.length / 2, k + ' outside rounding tolerance');
}
console.log('Verified ' + rows.length + ' map records, references and census subtotals.');
