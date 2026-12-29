const test = require('node:test');
const assert = require('node:assert/strict');
const stages = require('../stages.js');

test('expanded game has 37 sequential stages with unique ids', () => {
  assert.equal(stages.length, 37);
  assert.deepEqual(stages.map(stage => stage.id), Array.from({ length: 37 }, (_, index) => index + 1));
  assert.equal(new Set(stages.map(stage => stage.id)).size, stages.length);
});

test('every stage has answer metadata and valid WGS84 target coordinates', () => {
  for (const stage of stages) {
    assert.ok(stage.name && stage.country && stage.city, `missing answer fields for stage ${stage.id}`);
    assert.ok(Number.isFinite(stage.target.lat) && stage.target.lat >= -90 && stage.target.lat <= 90);
    assert.ok(Number.isFinite(stage.target.lng) && stage.target.lng >= -180 && stage.target.lng <= 180);
    assert.ok(Number.isFinite(stage.height) && stage.height > 0);
  }
});
