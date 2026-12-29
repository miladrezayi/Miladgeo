const test = require('node:test');
const assert = require('node:assert/strict');
const stages = require('../stages.js');
const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');

test('game starts in a fixed, progressive 60-stage order', () => {
  assert.equal(stages.length, 60);
  assert.deepEqual(stages.map(stage => stage.id), Array.from({ length: 60 }, (_, index) => index + 1));
  assert.equal(stages[0].name, 'برج ایفل');
  assert.equal(stages[1].name, 'کولوسئوم');
  assert.deepEqual(stages.slice(0,15).map(s=>s.difficulty), Array(15).fill('آسان'));
  assert.deepEqual(stages.slice(15,35).map(s=>s.difficulty), Array(20).fill('متوسط'));
  assert.deepEqual(stages.slice(35,50).map(s=>s.difficulty), Array(15).fill('سخت'));
  assert.deepEqual(stages.slice(50).map(s=>s.difficulty), Array(10).fill('حرفه‌ای'));
  assert.equal(new Set(stages.map(stage => stage.id)).size, stages.length);
});

test('every stage has answer metadata and valid WGS84 target coordinates', () => {
  for (const stage of stages) {
    assert.ok(stage.name && stage.country && stage.city && stage.difficulty, `missing stage metadata for ${stage.id}`);
    assert.ok(Number.isFinite(stage.target.lat) && stage.target.lat >= -90 && stage.target.lat <= 90);
    assert.ok(Number.isFinite(stage.target.lng) && stage.target.lng >= -180 && stage.target.lng <= 180);
    assert.ok(Number.isFinite(stage.height) && stage.height > 0);
  }
});

test('stage list is deterministic and progress uses a clean versioned key', () => {
  assert.match(app, /geopin3d\.progress\.v2/);
  assert.doesNotMatch(app, /shuffleStages|stageOrder/);
  assert.match(app, /beginStage\(saved\.stageIndex\)/);
  assert.match(app, /beginStage\(0\)/);
});

test('former Osaka station indoor-prone target is moved to an outdoor street area', () => {
  const osaka = stages.find(stage => stage.city === 'اوساکا');
  assert.ok(osaka);
  assert.equal(osaka.name, 'خیابان دوتونبوری');
  assert.ok(Math.abs(osaka.target.lat - 34.6687) < 0.0001);
});
