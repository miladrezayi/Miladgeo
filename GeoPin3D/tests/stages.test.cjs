const test = require('node:test');
const assert = require('node:assert/strict');
const stages = require('../stages.js');

test('first release has ten sequential stages with unique ids', () => {
  assert.equal(stages.length, 10);
  assert.deepEqual(stages.map(stage => stage.id), [1,2,3,4,5,6,7,8,9,10]);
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
