const test = require('node:test');
const assert = require('node:assert/strict');
const { distanceKm, scoreFromDistance, formatDistance } = require('../geo-core.js');

test('distance is zero for the same coordinate', () => {
  assert.equal(distanceKm({ lat: 48.85837, lng: 2.294481 }, { lat: 48.85837, lng: 2.294481 }), 0);
});

test('distance uses great-circle distance (Paris to Rome is about 1,105 km)', () => {
  const km = distanceKm({ lat: 48.85837, lng: 2.294481 }, { lat: 41.89021, lng: 12.492231 });
  assert.ok(km > 1090 && km < 1120, `unexpected distance: ${km}`);
});

test('distance handles crossing the antimeridian by the short path', () => {
  const km = distanceKm({ lat: 0, lng: 179.9 }, { lat: 0, lng: -179.9 });
  assert.ok(km > 22 && km < 23, `unexpected distance: ${km}`);
});

test('distance rejects invalid coordinates instead of silently scoring them', () => {
  assert.throws(() => distanceKm({ lat: 91, lng: 0 }, { lat: 0, lng: 0 }), /latitude/i);
  assert.throws(() => distanceKm({ lat: 0, lng: NaN }, { lat: 0, lng: 0 }), /longitude/i);
});

test('score is 5,000 at the exact point and decreases monotonically with distance', () => {
  assert.equal(scoreFromDistance(0), 5000);
  assert.ok(scoreFromDistance(100) < scoreFromDistance(50));
  assert.ok(scoreFromDistance(1000) < scoreFromDistance(100));
});

test('score is bounded and accepts only finite non-negative distances', () => {
  assert.equal(scoreFromDistance(100000), 0);
  assert.equal(scoreFromDistance(0, 3000), 3000);
  assert.throws(() => scoreFromDistance(-1), /distance/i);
  assert.throws(() => scoreFromDistance(Infinity), /distance/i);
});

test('distance formatting uses metres for sub-kilometre distances', () => {
  assert.equal(formatDistance(0.42), '۴۲۰ متر');
  assert.equal(formatDistance(12.345), '۱۲٫۳ کیلومتر');
});

test('distance and score reject null or empty numeric inputs', () => {
  assert.throws(() => distanceKm({ lat: null, lng: 0 }, { lat: 0, lng: 0 }), /latitude/i);
  assert.throws(() => distanceKm({ lat: 0, lng: '' }, { lat: 0, lng: 0 }), /longitude/i);
  assert.throws(() => scoreFromDistance(null), /distance/i);
  assert.throws(() => formatDistance(''), /distance/i);
});
