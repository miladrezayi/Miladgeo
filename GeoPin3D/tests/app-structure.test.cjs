const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(base, 'app.js'), 'utf8');

test('all literal DOM ids referenced by the game controller exist in the page', () => {
  const ids = [...app.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
  const missing = [...new Set(ids)].filter(id => !new RegExp(`\\bid=["']${id}["']`).test(html));
  assert.deepEqual(missing, [], `missing DOM ids: ${missing.join(', ')}`);
});

test('the public source does not contain a baked-in Google API key', () => {
  const source = `${html}\n${app}`;
  assert.doesNotMatch(source, /AIza[0-9A-Za-z_-]{20,}/);
});
