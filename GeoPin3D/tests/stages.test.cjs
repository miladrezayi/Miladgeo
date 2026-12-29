const test = require('node:test');
const assert = require('node:assert/strict');
const stages = require('../stages.js');
const app = require('node:fs').readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');

test('game starts in a fixed, progressive 500-stage order', () => {
  assert.equal(stages.length, 500);
  assert.deepEqual(stages.map(stage => stage.id), Array.from({ length: 500 }, (_, index) => index + 1));
  assert.equal(stages[0].name, 'برج ایفل');
  assert.equal(stages[1].name, 'کولوسئوم');
  assert.deepEqual(stages.slice(0,15).map(s=>s.difficulty), Array(15).fill('آسان'));
  assert.deepEqual(stages.slice(15,35).map(s=>s.difficulty), Array(20).fill('متوسط'));
  assert.deepEqual(stages.slice(35,50).map(s=>s.difficulty), Array(15).fill('سخت'));
  assert.deepEqual(stages.slice(50,60).map(s=>s.difficulty), Array(10).fill('حرفه‌ای'));
  assert.deepEqual(stages.slice(60,75).map(s=>s.difficulty), Array(15).fill('متوسط'));
  assert.deepEqual(stages.slice(75,90).map(s=>s.difficulty), Array(15).fill('سخت'));
  assert.deepEqual(stages.slice(90,100).map(s=>s.difficulty), Array(10).fill('حرفه‌ای'));
  assert.deepEqual(stages.slice(100,150).map(s=>s.difficulty), Array(50).fill('حرفه‌ای'));
  assert.deepEqual(stages.slice(150,200).map(s=>s.difficulty), Array(50).fill('حرفه‌ای'));
  assert.deepEqual(stages.slice(200,300).map(s=>s.difficulty), Array(100).fill('متوسط'));
  assert.deepEqual(stages.slice(300,400).map(s=>s.difficulty), Array(100).fill('دشوار'));
  assert.deepEqual(stages.slice(400,500).map(s=>s.difficulty), Array(100).fill('حرفه‌ای'));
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
  assert.match(app, /geopin3d\.progress\.v5/);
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

test('verified landmark coordinates match the named place and country', () => {
  const expected = new Map([
    [1, [48.8584, 2.2945]],
    [2, [41.889373, 12.492438]],
    [4, [52.5163, 13.3777]],
    [11, [29.9792, 31.1342]],
    [12, [29.97528, 31.1376]],
    [21, [22.293214, 114.172475]],
    [23, [31.24033, 121.48604]],
    [25, [35.6818718, 139.7658469]],
    [39, [38.42372, 27.14282]]
  ]);
  for (const [id, coords] of expected) {
    const stage = stages.find(item => item.id === id);
    assert.ok(stage, 'missing stage ' + id);
    assert.ok(Math.abs(stage.target.lat - coords[0]) < 0.000001, 'wrong latitude at stage ' + id);
    assert.ok(Math.abs(stage.target.lng - coords[1]) < 0.000001, 'wrong longitude at stage ' + id);
  }
  assert.equal(stages.find(item => item.id === 25).name, 'ایستگاه توکیو');
  assert.equal(stages.find(item => item.id === 39).name, 'میدان ۹ سپتامبر');
  assert.equal(stages.find(item => item.id === 33).name, 'مرکز شهر');
  assert.equal(stages.find(item => item.id === 34).name, 'مرکز شهر');
  assert.equal(stages.find(item => item.id === 47).name, 'میدان پوئرتا دل سول');
  assert.equal(stages.find(item => item.id === 49).name, 'میدان التحریر');
  assert.equal(stages.find(item => item.id === 57).country, 'نپال و چین');
  assert.equal(stages.find(item => item.id === 57).city, 'قله اورست');
});

test('500 stages are globally unique by id and coordinate pair', () => {
  assert.equal(new Set(stages.map(s => s.id)).size, 500);
  assert.equal(new Set(stages.map(s => s.target.lat + ',' + s.target.lng)).size, 500);
});
