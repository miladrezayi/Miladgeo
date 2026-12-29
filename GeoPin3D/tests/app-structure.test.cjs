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
  assert.ok(app.includes('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'));
  assert.ok(!app.includes('googleapis.com'));
  assert.ok(!app.includes('tile.googleapis.com'));
});

test('country names are available on the guess map and can focus the map', () => {
  assert.ok(html.includes('id="country-picker"'));
  assert.ok(html.includes('src="countries.js"'));
  assert.ok(app.includes('renderCountryLabels'));
  assert.ok(app.includes('focusCountry'));
});

test('a missing 3D buildings service does not leave the scene hidden behind an error overlay', () => {
  assert.ok(app.includes('hideSceneMessage();'));
  assert.ok(app.includes('images are still active') || app.includes('تصاویر ماهواره‌ای همچنان فعال‌اند'));
});

test('street view panorama mode is wired to the current stage coordinates', () => {
  assert.ok(html.includes('id="streetview-frame"'));
  assert.ok(app.includes('output=svembed'));
  assert.ok(app.includes('updateStreetView'));
});

test('stage progress and score are persisted and restored after reopening', () => {
  assert.ok(app.includes("const PROGRESS_STORAGE = 'geopin3d.progress.v1'"));
  assert.ok(app.includes('function saveProgress()'));
  assert.ok(app.includes('function loadProgress()'));
  assert.ok(app.includes('beginStage(saved.stageIndex)'));
  assert.ok(app.includes('saved.answered && saved.guess'));
});


test('the game includes the full anonymous destination set and expanded stages', () => {
  const stages = require(path.join(base, 'stages.js'));
  assert.equal(stages.length, 37);
  assert.ok(stages.every(stage => stage.target && Number.isFinite(stage.target.lat) && Number.isFinite(stage.target.lng)));
  assert.doesNotMatch(html, /intro-line|country-picker-row|map-disclaimer/);
});
