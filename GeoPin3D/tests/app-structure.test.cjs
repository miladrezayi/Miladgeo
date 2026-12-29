const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(base, 'app.js'), 'utf8');

test('all literal DOM ids referenced by the game controller exist in the page', () => {
  const ids = [...app.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
  const missing = [...new Set(ids)].filter(id =>
    !html.includes('id="' + id + '"') && !html.includes("id='" + id + "'")
  );
  assert.deepEqual(missing, [], 'missing DOM ids: ' + missing.join(', '));
});

test('the public source does not contain a baked-in Google API key', () => {
  const source = html + '\n' + app;
  assert.doesNotMatch(source, /AIza[0-9A-Za-z_-]{20,}/);
});

test('the game has no API-key or account setup gate', () => {
  assert.doesNotMatch(html, /api-key-input|connect-button|sign[ -]?up|register|login/i);
  assert.doesNotMatch(app, /API_KEY|Maps API Key/i);
});

test('the game starts automatically when the page is ready', () => {
  assert.ok(app.includes("document.addEventListener('DOMContentLoaded', init)"));
  assert.ok(app.includes('startGame();'));
});

test('no-key 3D and map data providers are configured', () => {
  assert.ok(app.includes('https://buildings.reearth.land/tileset.json'));
  assert.ok(app.includes('https://terrain.reearth.land/cesium-mesh/ellipsoid'));
  assert.ok(app.includes('https://tile.openstreetmap.org/{z}/{x}/{y}.png'));
  assert.ok(!app.includes('googleapis.com'));
  assert.ok(!app.includes('tile.googleapis.com'));
});
