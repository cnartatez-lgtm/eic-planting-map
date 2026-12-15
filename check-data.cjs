// Run with Node.js. No network or third-party packages are needed.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => {
  const file = fs.readFileSync(path.join(__dirname, 'data', name + '.js'), 'utf8');
  return JSON.parse(file.slice(file.indexOf('=') + 1).trim().replace(/;$/, ''));
};
const churches = read('churches'), places = read('places'), zones = read('zones');
const rail = read('rail'), residents = read('residents');
const { region, areas, departments, districts, programs } = residents;
const rows = [...churches, ...places, ...areas, ...departments, ...districts, ...programs];
const inRegion = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) &&
  lat > 48 && lat < 49.3 && lng > 1.3 && lng < 3.6;
const checkSource = r => assert.ok(['http:', 'https:'].includes(new URL(r.url).protocol), r.url);
function checkGeometry(geometry, id) {
  assert.ok(['Polygon', 'MultiPolygon'].includes(geometry.type), id);
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  assert.ok(polygons.length, id);
  for (const polygon of polygons) {
    assert.ok(polygon.length, id);
    for (const ring of polygon) {
      assert.ok(ring.length >= 4, id);
      assert.deepEqual(ring[0], ring.at(-1), id);
      for (const [lng, lat] of ring) assert.ok(inRegion(lat, lng), id);
    }
  }
}
for (const r of rows) {
  assert.ok(r.name && r.source && r.detail !== '' && r.id, r.id);
  assert.match(r.id, /^[a-z0-9-]+$/);
  checkSource(r);
  assert.ok(inRegion(r.lat, r.lng), r.id);
}
assert.equal(churches.length, 43);
assert.equal(new Set(churches.map(r => [r.lng, r.lat].join(','))).size, 41);
assert.equal(churches.filter(c => c.language.includes('English') && !c.language.includes('to confirm')).length, 29);
for (const c of churches) {
  assert.ok(c.tradition && c.address && c.language, c.id);
  assert.doesNotMatch(c.tradition + ' ' + c.name, /catholi|cat[oó]li/i, c.id);
}
assert.equal(places.length, 102);
for (const layer of ['work', 'study']) {
  const group = places.filter(r => r.layer === layer);
  assert.equal(group.length, layer === 'work' ? 72 : 30);
  assert.equal(group.filter(r => r.english).length, layer === 'work' ? 5 : 6);
  for (const r of group) {
    if (r.english) {
      assert.ok(r.english.label && r.english.text, r.id);
      checkSource(r.english);
    }
    assert.ok(r.metric <= r.population && r.metric >= (layer === 'work' ? 3000 : 200), r.id);
  }
}
assert.equal(programs.length, 31);
assert.equal(programs.reduce((n, r) => n + r.count, 0), 73);
for (const r of programs) assert.equal(r.uk + r.us, r.count, r.id);
assert.equal(departments.length, 8);
assert.equal(districts.length, 7);
for (const r of [...departments, ...districts]) {
  assert.equal(r.uk + r.us + r.ca, r.total);
  checkGeometry(r.geometry, r.id);
}
for (const k of ['uk', 'us', 'ca']) {
  const sum = departments.reduce((n, r) => n + r[k], 0);
  assert.ok(Math.abs(region[k] - sum) <= departments.length / 2, k + ' outside rounding tolerance');
}

// Check the full list of active Métro, RER and Transilien lines.
const { lines, stations } = rail;
const routes = new Map(lines.map(line => [line.id, line]));
assert.equal(lines.length, 30);
assert.equal(stations.length, 715);
const networks = {
  metro: ['M', '1 2 3 3bis 4 5 6 7 7bis 8 9 10 11 12 13 14', 321],
  rer: ['RER', 'A B C D E', 236],
  train: ['T', 'H J K L N P R U V', 212]
};
for (const [mode, [prefix, codes]] of Object.entries(networks)) {
  for (const code of codes.split(' ')) {
    const id = prefix + code, line = routes.get(id);
    assert.equal(line?.mode, mode, id);
    assert.equal(line.code, code, id);
    assert.match(line.color, /^#[0-9a-f]{6}$/i, id);
    assert.ok(line.name && line.paths.length, id);
    for (const points of line.paths) {
      assert.ok(points.length >= 2, id);
      for (const [lat, lng] of points) assert.ok(inRegion(lat, lng), id);
    }
    assert.ok(stations.some(s => s.lines.includes(id)), id);
  }
}
// The interchange marker averages the positions of platforms on different lines.
function nearPath(s, points) {
  const dx = 111200 * Math.cos(s.lat * Math.PI / 180);
  let x = (points[0][1] - s.lng) * dx, y = (points[0][0] - s.lat) * 111200;
  for (let i = 1; i < points.length; i++) {
    const u = (points[i][1] - s.lng) * dx - x, v = (points[i][0] - s.lat) * 111200 - y;
    const t = Math.max(0, Math.min(1, -(x*u + y*v) / (u*u + v*v || 1)));
    if (Math.hypot(x + t*u, y + t*v) <= 250) return true;
    x += u;
    y += v;
  }
  return false;
}
for (const s of stations) {
  assert.match(s.id, /^s\d+$/);
  assert.ok(s.name && inRegion(s.lat, s.lng) && s.lines.length, s.id);
  assert.equal(new Set(s.lines).size, s.lines.length, s.id);
  for (const id of s.lines) {
    assert.ok(routes.get(id)?.paths.some(path => nearPath(s, path)), s.name + ' / ' + id);
  }
}
assert.equal(stations.reduce((n, s) => n + s.lines.length, 0), 884);
assert.equal(stations.filter(s => s.lines.length > 1).length, 114);

// Run the actual study logic without loading the map UI. Supply spherical distances in km.
function distance(a, b) {
  const rad = Math.PI / 180, lat = a.lat * rad, other = b.lat * rad;
  const dot = Math.sin(lat)*Math.sin(other) + Math.cos(lat)*Math.cos(other)*Math.cos((a.lng-b.lng)*rad);
  return 6371 * Math.acos(Math.min(1, Math.max(-1, dot)));
}
const context = vm.createContext({ RAIL: rail, CHURCHES: churches, RESIDENTS: residents, ZONES: zones, distance, URLSearchParams });
for (const filename of ['cartography.js', 'study.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, filename), 'utf8'), context, { filename });
}
for (const [mode, [, , count]] of Object.entries(networks)) {
  context.filter = new URLSearchParams({ modes: mode });
  const view = vm.runInContext('setRailFilter(filter); stationView', context);
  assert.equal(view.length, count, mode);
  for (const s of view) assert.ok(s.routeIds.every(id => routes.get(id).mode === mode), s.id);
}
for (const id of routes.keys()) {
  context.filter = new URLSearchParams({ line: id });
  const view = vm.runInContext('setRailFilter(filter); stationView', context);
  assert.equal(view.length, stations.filter(s => s.lines.includes(id)).length, id);
  assert.ok(view.every(s => s.routeIds.length === 1 && s.routeIds[0] === id), id);
  const { nearest, routes: nearby } = context.railAccess(view[0], view);
  assert.ok(nearest.km < 0.001 && nearby.length === 1 && nearby[0] === id, id);
}
for (const [code, geometry] of Object.entries(zones)) checkGeometry(geometry, code);
for (const r of [...programs, ...places]) {
  const geometry = zones[r.id.split('-')[1]];
  assert.ok(geometry && context.containsPoint(geometry, [r.lng, r.lat]), r.id);
}
const candidates = context.buildCandidates();
assert.ok(candidates.length > 0);
assert.ok(candidates.every(c => c.layer === 'plant' && programs.includes(c.programme)));
assert.equal(new Set(candidates.map(c => c.programme.id)).size, candidates.length);
const ids = [...rows, ...stations, ...candidates].map(r => r.id);
assert.equal(new Set(ids).size, ids.length);
for (const p of programs) {
  const code = p.id.split('-')[1], boundary = zones[code];
  const nearby = churches.some(c => context.containsPoint(boundary, [c.lng, c.lat]));
  const nearest = Math.min(...churches.map(c => distance(c, p)));
  const candidate = candidates.find(r => r.id === 'plant-' + code);
  assert.equal(Boolean(candidate), nearest >= 3 && !nearby, p.id);
  if (!candidate) continue;
  const { census, rank, evidence } = candidate;
  assert.equal(candidate.programme, p, p.id);
  assert.equal(candidate.geometry, boundary, p.id);
  assert.equal(candidate.nearest.km, nearest, p.id);
  assert.ok(churches.some(c => c.id === candidate.nearest.id && distance(c, p) === nearest), p.id);
  assert.equal(census, [...districts, ...departments].find(c => context.containsPoint(c.geometry, [p.lng, p.lat])), p.id);
  const signals = Number(census.total / census.population >= region.total / region.population) + Number(p.count >= 2);
  assert.equal(rank, 3 - signals, p.id);
  if (evidence) {
    checkSource(evidence);
    assert.ok(evidence.codes.includes(code) && evidence.text && evidence.label, p.id);
  }
}
console.log('Verified', rows.length, 'map records,', candidates.length, 'planting areas,', stations.length, 'stations and', lines.length, 'rail lines.');
