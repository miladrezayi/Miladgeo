const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(base, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(base, 'styles.css'), 'utf8');
const native = fs.readFileSync(path.join(base, 'android/MainActivity.java'), 'utf8');
const wf = fs.readFileSync(path.join(base, '..', '.github/workflows/geopin3d-apk.yml'), 'utf8');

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

test('the game opens directly in Google Street View without a 3D globe mode', () => {
  assert.ok(html.includes('id="streetview-frame"'));
  assert.ok(app.includes("let streetViewMode = true;"));
  assert.ok(app.includes("output=svembed"));
  assert.ok(!html.includes('cesium-viewer'));
  assert.ok(!html.includes('streetview-toggle'));
  assert.ok(!app.includes('await Promise.allSettled([initializeMap(), initialize3D()])'));
});

test('country names are available on the guess map and can focus the map', () => {
  assert.ok(html.includes('id="country-picker"'));
  assert.ok(html.includes('src="countries.js"'));
  assert.ok(app.includes('renderCountryLabels'));
  assert.ok(app.includes('countryLabelLayer = L.layerGroup().addTo(map)'));
  assert.ok(app.includes("map.on('moveend zoomend resize', renderCountryLabels)"));
  assert.ok(app.includes('focusCountry'));
});

test('Street View panorama mode is wired to the current stage coordinates', () => {
  assert.ok(html.includes('id="streetview-frame"'));
  assert.ok(app.includes('output=svembed'));
  assert.ok(app.includes('updateStreetView'));
  assert.ok(app.includes('streetViewMode = true;'));
});

test('stage progress and score are persisted and restored after reopening', () => {
  assert.ok(app.includes("const PROGRESS_STORAGE = 'geopin3d.progress.v5'"));
  assert.ok(app.includes('function saveProgress()'));
  assert.ok(app.includes('function loadProgress()'));
  assert.ok(app.includes('beginStage(saved.stageIndex)'));
  assert.ok(app.includes('saved.answered && saved.guess'));
});


test('the game includes the full anonymous destination set and expanded stages', () => {
  const stages = require(path.join(base, 'stages.js'));
  assert.equal(stages.length, 500)
  assert.ok(stages.every(stage => stage.target && Number.isFinite(stage.target.lat) && Number.isFinite(stage.target.lng)));
  assert.doesNotMatch(html, /intro-line|country-picker-row|map-disclaimer/);
});

test('old panorama is hidden until the new stage panorama has loaded', () => {
  assert.match(app, /frame\.classList\.add\('is-loading'\)/);
  assert.match(app, /frame\.onload = \(\) =>/);
  assert.match(app, /currentStage\(\)\.id !== stage\.id/);
  assert.match(css, /\.streetview-frame\.is-loading\{visibility:hidden\}/);
});

test('MENU and EXIT controls exist and have working handlers', () => {
  for (const id of ['menu-button', 'exit-button', 'game-menu-overlay', 'menu-resume', 'menu-restart', 'menu-exit']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing ' + id);
  }
  assert.ok(html.includes('>منو</button>'));
  assert.ok(html.includes('>خروج</button>'));
  assert.match(app, /initGameMenu\(\)/);
  assert.match(app, /geopin3d:\/\/exit/);
  assert.match(native, /geopin3d/);
});

test('Android system bars define the WebView viewport bounds and bottom controls remain in flow', () => {
  assert.ok(native.includes('FrameLayout root = new FrameLayout(this)'));
  assert.ok(native.includes('root.addView(webView, webViewLayout)'));
  assert.ok(native.includes('ViewCompat.setOnApplyWindowInsetsListener(root'));
  assert.ok(native.includes('WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()'));
  assert.ok(native.includes('params.setMargins(bars.left, bars.top, bars.right, bars.bottom)'));
  assert.ok(native.includes('WindowCompat.setDecorFitsSystemWindows(getWindow(), false)'));
  assert.ok(css.includes('position:relative!important'));
  assert.ok(css.includes('height:100dvh'));
});
 
test('compact single-screen layout has map confirmation and glass score modal', () => {
  assert.ok(html.includes('id="confirm-guess"'));
  assert.ok(html.includes('id="total-earned-score"'));
  assert.ok(!html.includes('id="submit-guess"'));
  assert.match(app, /\$\('confirm-guess'\)\.addEventListener\('click', openResult\)/);
  assert.match(app, /\$\('total-earned-score'\)\.textContent = fa\(runScore\)/);
  assert.match(css, /grid-template-rows:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(css, /overflow:hidden/);
  assert.match(css, /backdrop-filter:blur\(12px\)/);
  assert.match(css, /#ff5aa8/);
  assert.match(css, /#c13cff/);
  assert.match(css, /#game\{flex:1;min-height:0;overflow:hidden\}/);
});

test('play header is simplified and no difficulty or panorama labels remain', () => {
  assert.ok(!html.includes('نمای سه‌بعدی ناشناس'));
  assert.ok(!html.includes('سه‌بعدی زنده'));
  assert.ok(!html.includes('id="difficulty-label"'));
  assert.doesNotMatch(app, /difficulty-label/);
  assert.match(css, /\.score-pill\{[^}]*transform:translateY\(7px\)/);
});

test('bottom menu and exit buttons are inside the viewport shell', () => {
  const shellStart = html.indexOf('<div class="app-shell">');
  const navPos = html.indexOf('<nav class="bottom-actions"');
  const footerPos = html.indexOf('<footer class="app-footer">');
  assert.ok(shellStart >= 0 && navPos > shellStart && navPos < footerPos);
  assert.ok(css.includes('position:relative!important'));
});
 
test('map taps and country labels both reveal the map confirmation check', () => {
  assert.match(app, /map\.on\('click', event => setGuessFromLatLng\(event && event\.latlng\)\)/);
  assert.match(app, /function setGuessFromLatLng\(latlng\)/);
  assert.match(app, /marker\.on\('click', event => \{/);
  assert.match(app, /setGuessFromLatLng\(point\)/);
  assert.match(app, /\$\('confirm-guess'\)\.classList\.remove\('is-hidden'\)/);
  assert.ok(css.includes('z-index:10000!important'));
  assert.ok(css.includes('.map-confirm-button{'));
});


test('map confirmation and next-stage actions are visibly larger and labeled', () => {
  assert.ok(html.includes('<span aria-hidden="true">✓</span><small>تأیید حدس</small>'));
  assert.match(app, /radius: 14/);
  assert.match(app, /fillColor: '#ff4fa6'/);
  assert.match(app, /'مرحله بعدی'/);
  assert.match(css, /width:112px!important;height:60px!important/);
  assert.match(css, /\.result-card #next-stage span\{font-size:17px!important/);
});

test('the 500-stage game includes the eagle guide in the result panel', () => {
  assert.ok(html.includes('src="eagle-mascot.svg"'));
  assert.ok(html.includes('عقاب راهنمای تو'));
  assert.ok(css.includes('.eagle-guide'));
  const stages = require(path.join(base, 'stages.js'));
  assert.equal(stages.length, 500)
  assert.equal(stages[199].id, 200);
  assert.equal(stages[499].id, 500);
  assert.deepEqual(stages.map(stage => stage.id), Array.from({length:500}, (_, i) => i + 1));
});

test('stage overview has a 30-stage five by six grid and page navigation', () => {
  assert.ok(html.includes('id="stage-overview-overlay"'));
  assert.ok(html.includes('id="stage-grid"'));
  assert.ok(html.includes('id="menu-stages"'));
  assert.match(css, /grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(css, /grid-template-rows:repeat\(6,minmax\(0,1fr\)\)/);
  assert.ok(app.includes('STAGE_PAGE_SIZE = 30'));
  assert.ok(app.includes('function stageStars(points)'));
  assert.ok(app.includes('function getUnlockedStageCount()'));
});
test('result panel is mounted in a dedicated viewport overlay, not inside the clipped game layout', () => {
  assert.ok(html.includes('id="result-overlay"'));
  assert.ok(app.includes("$('result-overlay').classList.remove('is-hidden')"));
  assert.ok(css.includes('.result-overlay #result-card'));
});

test('Stage Overview supports horizontal touch swipes without activating a stage tile', () => {
  assert.ok(html.includes('۵۰۰ مرحله · هر صفحه ۳۰ مرحله'));
  assert.ok(html.includes('برای تغییر صفحه، به چپ یا راست بکشید'));
  assert.ok(app.includes("addEventListener('touchstart'"));
  assert.ok(app.includes("addEventListener('touchend'"));
  assert.ok(app.includes('stageOverviewPage + (deltaX < 0 ? 1 : -1)'));
  assert.ok(app.includes('stageOverviewSwipeConsumed'));
  assert.match(css, /\.stage-overview-dialog\{[^}]*touch-action:pan-y/);
});
test('launcher artwork is padded to remain completely visible under round Android icon masks', () => {
  assert.ok(wf.includes('ImageOps.contain'));
  assert.ok(wf.includes('(340, 340)'));
  assert.ok(wf.includes('(512, 512)'));
  assert.ok(wf.includes('ic_geopin.jpg'));
});


test('game menu options are Persian and contain a working two-player mode switch', () => {
  for (const text of ['منوی بازی', 'ادامه بازی', 'فعال‌کردن بازی دونفره', 'نمای کلی مراحل', 'شروع دوباره', 'خروج از بازی', 'رنگ‌بندی و تم بازی']) {
    assert.ok(html.includes(text), 'missing Persian menu text: ' + text);
  }
  assert.ok(html.includes('id="menu-two-player"'));
  assert.ok(html.includes('id="menu-close"'));
  assert.ok(html.includes('aria-label="بستن منو"'));
  assert.ok(html.includes('<details class="appearance-settings">'));
  assert.ok(app.includes("$('menu-close').addEventListener('click', closeGameMenu)"));
  assert.ok(html.includes('id="result-total-label"'));
  assert.ok(html.includes('>منو</button>'));
  assert.ok(html.includes('>خروج</button>'));
  assert.ok(app.includes("function toggleTwoPlayerMode()"));
  assert.ok(app.includes("$('menu-two-player').addEventListener('click', toggleTwoPlayerMode)"));
  assert.ok(css.includes('.two-player-turn-indicator'));
});

test('two-player mode records the first and second map taps before showing one shared result', () => {
  assert.ok(app.includes('twoPlayerGuessMarkers'));
  assert.ok(app.includes('const player = twoPlayerTurn === 2 && twoPlayerRoundGuesses[1] ? 2 : 1'));
  assert.ok(app.includes('twoPlayerRoundGuesses[player] = guess'));
  assert.ok(app.includes("if (player === 1)"));
  assert.ok(app.includes("twoPlayerTurn = 2"));
  assert.ok(app.includes('completeTwoPlayerRound();'));
  assert.ok(app.includes('function showTwoPlayerRoundResult()'));
  assert.ok(html.includes('id="player-1-distance"'));
  assert.ok(html.includes('id="player-2-distance"'));
  assert.ok(app.includes('twoPlayerRoundPoints = { 1: points1, 2: points2 }'));
  assert.ok(app.includes('twoPlayerScores[1] += points1'));
  assert.ok(app.includes('twoPlayerScores[2] += points2'));
  assert.ok(app.includes('if (!stageAnswered) return'));
});

test('the eight MiladGeo theme palettes are available, selectable and persistent', () => {
  for (const id of ['original', 'green', 'sky', 'silver', 'graphiteMarble', 'muddyGreen', 'digital', 'white']) {
    assert.ok(html.includes('data-game-theme-choice="' + id + '"'), 'missing theme option: ' + id);
    assert.ok(app.includes(id), 'missing theme definition: ' + id);
  }
  assert.ok(app.includes("GAME_THEME_STORAGE = 'geopin3d.theme.v2'"));
  assert.ok(app.includes('function applyGameTheme(id)'));
  assert.ok(app.includes("localStorage.setItem(GAME_THEME_STORAGE, selected)"));
  assert.ok(css.includes(':root[data-game-theme="digital"]'));
  assert.ok(css.includes('.theme-swatch[data-preview="digital"]'));
  assert.ok(app.includes("let savedTheme = 'original'"));
  assert.ok(html.includes('دیجیتالی MiladGeo'));
  assert.ok(html.includes('بنفش‌ـ‌قرمز'));
  assert.ok(css.includes('--bg:#160b22;--panel:#24102f;--panel-2:#32133f'));
  assert.ok(css.includes('--cyan:#ff5aa8;--cyan-2:#c13cff'));
  assert.ok(css.includes('rgba(59,76,43,.22)'));
  assert.ok(css.includes('--theme-button-text:#11170f'));
});

test('two-player round totals remain separate and reset only when the next stage begins', () => {
  assert.ok(app.includes('twoPlayerScores = { 1: 0, 2: 0 }'));
  assert.ok(app.includes('twoPlayerRoundPoints = { 1: null, 2: null }'));
  assert.ok(app.includes('twoPlayerRoundGuesses = { 1: null, 2: null }'));
  assert.ok(app.includes("twoPlayerScores[1] + twoPlayerScores[2]"));
  assert.ok(app.includes('twoPlayerAnswerLines'));
});


test('immersive play keeps Street View full-screen and reveals the map only on demand', () => {
  assert.ok(html.includes('id="map-open"'));
  assert.ok(html.includes('id="map-overlay"'));
  assert.ok(html.includes('id="map-close"'));
  assert.ok(html.includes('id="guess-map"'));
  assert.ok(app.includes("function openGuessMap()"));
  assert.ok(app.includes("function closeGuessMap()"));
  assert.ok(app.includes("$('map-open').addEventListener('click', openGuessMap)"));
  assert.ok(app.includes("overlay.classList.remove('is-hidden')"));
});
test('round timer starts after Street View is loaded and stops when the guess is confirmed', () => {
  assert.ok(html.includes('id="round-timer"'));
  assert.ok(app.includes('function startRoundTimer()'));
  assert.ok(app.includes('function stopRoundTimer()'));
  assert.ok(app.includes('startRoundTimer();'));
  assert.ok(app.includes('stopRoundTimer();'));
  assert.ok(app.includes('frame.dataset.loadedPoint = point'));
});
test('the compass displays each stage initial panorama heading', () => {
  assert.ok(html.includes('id="compass-needle"'));
  assert.ok(html.includes('id="compass-degree"'));
  assert.ok(app.includes('function updateCompassHeading(value)'));
  assert.ok(app.includes('updateCompassHeading(stage.heading)'));
});
test('guess map opens on Esri satellite imagery with OpenStreetMap as the alternate', () => {
  assert.ok(html.includes('id="map-layer-standard" type="button" aria-pressed="false">نقشه'));
  assert.ok(html.includes('id="map-layer-satellite" type="button" aria-pressed="true">ماهواره'));
  assert.ok(app.includes("activeMapLayer = 'satellite';"));
  assert.ok(app.includes('https://tile.openstreetmap.org/{z}/{x}/{y}.png'));
  assert.ok(app.includes('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'));
  assert.ok(app.includes('satelliteMapLayer.addTo(map)'));
  assert.ok(app.includes('satelliteTileErrors < 6'));
  assert.ok(app.includes("function setMapLayer(mode)"));
  assert.ok(app.includes('Imagery &copy; Esri, Vantor'));
});

test('result display keeps the guess map visible underneath the result overlay', () => {
  assert.ok(app.includes("$('result-overlay').classList.remove('is-hidden')"));
  assert.ok(app.includes('map.fitBounds(bounds.pad(0.2)'));
  assert.ok(css.includes('.map-overlay.is-hidden{display:none!important}'));
});

test('2.3.2 uses the native inset viewport without duplicate CSS safe-area gaps', () => {
  const tunedLayout = css.slice(css.lastIndexOf('/* 2.3.2'));
  assert.ok(tunedLayout.includes('html,body{'));
  assert.ok(tunedLayout.includes('height:100%!important'));
  assert.ok(tunedLayout.includes('.app-shell{'));
  assert.ok(tunedLayout.includes('padding:6px 8px 4px!important'));
  assert.ok(tunedLayout.includes('.bottom-actions{'));
  assert.ok(tunedLayout.includes('padding:6px 3px 6px!important'));
  assert.ok(!tunedLayout.includes('safe-area-inset'));
});

test('2.4.0 shows four same-width HUD cards and a three-minute countdown', () => {
  for (const id of ['stage-number','round-timer','compass-degree','run-score']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing HUD field: ' + id);
  }
  assert.ok(html.includes('>۰۳:۰۰</strong>'));
  assert.ok(app.includes('const ROUND_LIMIT_SECONDS = 180'));
  assert.ok(app.includes('Math.max(1, ROUND_LIMIT_SECONDS - elapsedSeconds)'));
  assert.ok(app.includes('function handleRoundTimeout()'));
  assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))!important'));
});
test('menu displays live total score, best score and the illustrated eagle', () => {
  assert.ok(html.includes('src="eagle-menu.webp"'));
  assert.ok(html.includes('id="menu-total-score"'));
  assert.ok(html.includes('id="menu-best-score"'));
  assert.ok(html.includes('id="menu-player-scores"'));
  assert.ok(app.includes('function refreshMenuScore()'));
  assert.ok(app.includes('refreshMenuScore();'));
  assert.ok(css.includes('.menu-eagle'));
});
test('timeout overlay advances to the next round without awarding a no-guess score', () => {
  assert.ok(html.includes('id="timeout-overlay"'));
  assert.ok(html.includes('id="timeout-next"'));
  assert.ok(app.includes("$('timeout-next').addEventListener('click'"));
  assert.ok(app.includes("if (!twoPlayerMode && selectedGuess)"));
  assert.ok(css.includes('.timeout-overlay.is-hidden'));
});


test('satellite tile failure falls back to public street tiles and refreshes the map', () => {
  assert.ok(app.includes('satelliteFallbackActivated'));
  assert.ok(app.includes("standardMapLayer.addTo(map)"));
  assert.ok(app.includes("activeMapLayer = 'standard'"));
  assert.ok(app.includes('visibleLayer.redraw()'));
  assert.ok(!app.includes('basemaps.cartocdn.com'));
});

test('three redistributable background tracks are bundled, selectable and playable from the menu', () => {
  for (const id of ['background-music','music-toggle','music-track-select','music-volume','music-status']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing music control ' + id);
  }
  assert.ok(app.includes('const MUSIC_TRACKS'));
  assert.ok(app.includes('01-nocturne-chopin.mp3'));
  assert.ok(app.includes('02-clair-de-lune.mp3'));
  assert.ok(app.includes('03-gymnopedie-no-1.mp3'));
  assert.ok(app.includes('function initBackgroundMusic()'));
  assert.ok(app.includes('audio.play()'));
  assert.ok(app.includes("audio.addEventListener('ended'"));
  assert.ok(wf.includes('Download public-domain and Creative Commons background music'));
  assert.ok(wf.includes('python3 GeoPin3D/scripts/download_music.py app/src/main/assets/music'));
  assert.ok(wf.includes('01-nocturne-chopin.mp3'));
  assert.ok(wf.includes('02-clair-de-lune.mp3'));
  assert.ok(wf.includes('03-gymnopedie-no-1.mp3'));
});

test('Android WebView permits the requested background audio playback', () => {
  assert.ok(native.includes('settings.setMediaPlaybackRequiresUserGesture(false)'));
});

test('the game branding is Geogussr Pro in the page and Android launcher', () => {
  assert.ok(html.includes('<title>Geogussr Pro'));
  assert.ok(html.includes('Geogussr Pro'));
  assert.ok(wf.includes('android:label="Geogussr Pro"'));
  assert.ok(wf.includes("rootProject.name = 'GeogussrPro'"));
});


test('the expanded city destinations contain 500 sequential stages with valid coordinates', () => {
  const allStages = require(path.join(base, 'stages.js'));
  assert.equal(allStages.length, 500);
  assert.deepEqual(allStages.map(stage => stage.id), Array.from({length:500}, (_, i) => i + 1));
  assert.ok(allStages.every(stage =>
    stage.target && Number.isFinite(stage.target.lat) && Number.isFinite(stage.target.lng) &&
    stage.target.lat >= -90 && stage.target.lat <= 90 &&
    stage.target.lng >= -180 && stage.target.lng <= 180 &&
    stage.city && stage.country
  ));
  assert.equal(new Set(allStages.map(stage => stage.id)).size, 500);
  assert.ok(allStages.slice(200).every(stage => stage.name === 'مرکز شهر'));
});


test('Cafe Bazaar release is signed with the established MiladGeo upload keystore', () => {
  assert.ok(wf.includes('secrets.KEYSTORE_BASE64'));
  assert.ok(wf.includes('secrets.KEYSTORE_PASSWORD'));
  assert.ok(wf.includes('secrets.KEY_PASSWORD'));
  assert.ok(wf.includes('geomatic-pro-upload.jks'));
  assert.ok(wf.includes('keyAlias "geometric-upload"'));
  assert.ok(wf.includes('signingConfig signingConfigs.release'));
  assert.ok(wf.includes('assembleRelease'));
  assert.ok(wf.includes('-name apksigner'));
  assert.ok(wf.includes('verify --verbose --print-certs "$APK"'));
  assert.ok(wf.includes('app/build/outputs/apk/release/app-release.apk'));
  assert.ok(!wf.includes('assembleDebug'));
});
