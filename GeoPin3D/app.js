(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const Core = window.GeoPinCore;
  const stages = window.GEOPIN_STAGES || [];
  const BEST_RUN_STORAGE = 'geopin3d.bestRunScore';

  let map = null;
  let viewer = null;
  let buildings = null;
  let buildingsAvailable = false;
  let guessMarker = null;
  let answerMarker = null;
  let answerLine = null;
  let selectedGuess = null;
  let currentStageIndex = 0;
  let runScore = 0;
  let stageAnswered = false;
  let initializationStarted = false;

  const fa = value => Number(value || 0).toLocaleString('fa-IR');
  const currentStage = () => stages[currentStageIndex];

  function setStatus(message, type = '') {
    const el = $('game-status');
    el.textContent = message;
    el.className = `game-status ${type}`.trim();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function showSceneMessage(message, detail = '') {
    const overlay = $('scene-loading');
    overlay.innerHTML = `<b>${escapeHtml(message)}</b>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}`;
    overlay.classList.remove('is-hidden');
  }

  function hideSceneMessage() {
    $('scene-loading').classList.add('is-hidden');
  }

  async function initializeMap() {
    if (!window.L) throw new Error('کتابخانه نقشه بارگذاری نشد؛ اتصال اینترنت را بررسی کن.');
    if (map) return map;
    map = L.map('guess-map', {
      zoomControl: true,
      attributionControl: true,
      worldCopyJump: true,
      minZoom: 2,
      maxZoom: 19,
      zoomSnap: 0.5
    }).setView([20, 0], 2);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      crossOrigin: true
    }).addTo(map);

    map.on('click', event => {
      if (stageAnswered || !event.latlng) return;
      selectedGuess = { lat: event.latlng.lat, lng: event.latlng.lng };
      if (!guessMarker) {
        guessMarker = L.circleMarker(event.latlng, {
          radius: 8,
          color: '#ffffff',
          weight: 2,
          fillColor: '#f5c36b',
          fillOpacity: 1
        }).addTo(map);
      } else {
        guessMarker.setLatLng(event.latlng);
      }
      $('submit-guess').disabled = false;
      $('map-instruction').textContent = `حدس تو: ${selectedGuess.lat.toFixed(3)} ، ${selectedGuess.lng.toFixed(3)}`;
    });
    return map;
  }

  async function initialize3D() {
    if (!window.Cesium) throw new Error('موتور سه‌بعدی بارگذاری نشد؛ اینترنت را بررسی کن.');
    if (viewer) return viewer;
    const Cesium = window.Cesium;

    viewer = new Cesium.Viewer('cesium-viewer', {
      animation: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      timeline: false,
      infoBox: false,
      selectionIndicator: false,
      scene3DOnly: true,
      imageryProvider: new Cesium.UrlTemplateImageryProvider({
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        maximumLevel: 19,
        credit: new Cesium.Credit('© OpenStreetMap contributors')
      }),
      terrainProvider: new Cesium.EllipsoidTerrainProvider(),
      shouldAnimate: false
    });

    viewer.scene.globe.show = true;
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#152c3b');
    viewer.scene.screenSpaceCameraController.enableCollisionDetection = false;
    viewer.scene.globe.depthTestAgainstTerrain = false;

    try {
      setStatus('در حال بارگذاری زمین سه‌بعدی…');
      const terrain = await Cesium.CesiumTerrainProvider.fromUrl(
        'https://terrain.reearth.land/cesium-mesh/ellipsoid',
        { requestVertexNormals: true, requestWaterMask: true }
      );
      viewer.terrainProvider = terrain;
    } catch (error) {
      console.warn('GeoPin terrain fallback:', error);
      setStatus('زمین سه‌بعدی در دسترس نیست؛ کره زمین همچنان قابل استفاده است.', 'warning');
    }

    try {
      setStatus('در حال دریافت مدل ساختمان‌های سه‌بعدی جهان…');
      const tiles = await Cesium.Cesium3DTileset.fromUrl('https://buildings.reearth.land/tileset.json', {
        maximumScreenSpaceError: 12,
        showCreditsOnScreen: true
      });
      viewer.scene.primitives.add(tiles);
      buildings = tiles;
      buildingsAvailable = true;
      tiles.errorEvent.addEventListener(error => {
        console.warn('GeoPin buildings tile error:', error);
        buildingsAvailable = false;
        const reason = String(error && (error.message || error) || '').replace(/\\s+/g, ' ').slice(0, 150);
        showSceneMessage('دریافت مدل ساختمان‌ها متوقف شد.', reason || 'سرویس سه‌بعدی پاسخ نداد.');
        setStatus('بارگذاری مدل سه‌بعدی با خطا روبه‌رو شد.', 'warning');
      });
    } catch (error) {
      console.warn('GeoPin buildings fallback:', error);
      buildings = null;
      buildingsAvailable = false;
      const reason = String(error && (error.message || error) || '').replace(/\\s+/g, ' ').slice(0, 150);
      showSceneMessage('مدل ساختمان‌ها بارگذاری نشد.', reason || 'اتصال به سرویس سه‌بعدی برقرار نشد.');
      setStatus('نقشه پایه آماده است؛ بارگذاری ساختمان‌های سه‌بعدی ناموفق بود.', 'warning');
    }

    return viewer;
  }

  function flyToCurrentStage() {
    if (!viewer || !window.Cesium) return;
    const stage = currentStage();
    const Cesium = window.Cesium;
    const heading = Cesium.Math.toRadians(stage.heading || 0);
    const pitch = Cesium.Math.toRadians(stage.pitch || -48);
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(stage.target.lng, stage.target.lat, stage.height || 1800),
      orientation: {
        heading,
        pitch,
        roll: 0
      },
      duration: 1.6
    });
  }

  function clearMapOverlays() {
    if (map && guessMarker) map.removeLayer(guessMarker);
    if (map && answerMarker) map.removeLayer(answerMarker);
    if (map && answerLine) map.removeLayer(answerLine);
    guessMarker = null;
    answerMarker = null;
    answerLine = null;
    selectedGuess = null;
  }

  function beginStage(index) {
    currentStageIndex = index;
    stageAnswered = false;
    clearMapOverlays();
    const stage = currentStage();
    $('stage-number').textContent = fa(stage.id);
    $('stage-count').textContent = fa(stages.length);
    $('progress-bar').style.width = `${((index + 1) / stages.length) * 100}%`;
    $('run-score').textContent = fa(runScore);
    $('submit-guess').disabled = true;
    $('result-card').classList.add('is-hidden');
    $('finish-card').classList.add('is-hidden');
    $('map-instruction').textContent = 'روی نقشه لمس کن تا نشانگر حدست ثبت شود.';
    if (map) {
      map.setView([20, 0], 2, { animate: false });
      setTimeout(() => map.invalidateSize(), 80);
    }
    flyToCurrentStage();
  }

  function updateBestScore() {
    $('best-score').textContent = fa(Number(localStorage.getItem(BEST_RUN_STORAGE) || 0));
  }

  function greatCirclePoints(from, to, segments = 48) {
    const toRadians = degrees => degrees * Math.PI / 180;
    const toDegrees = radians => radians * 180 / Math.PI;
    const lat1 = toRadians(from.lat), lon1 = toRadians(from.lng);
    const lat2 = toRadians(to.lat), lon2 = toRadians(to.lng);
    const delta = Core.distanceKm(from, to) / Core.EARTH_MEAN_RADIUS_KM;
    if (delta < 1e-10) return [[from.lat, from.lng], [to.lat, to.lng]];
    const sinDelta = Math.sin(delta);
    const points = [];
    let previousLongitude = from.lng;
    for (let index = 0; index <= segments; index++) {
      const fraction = index / segments;
      const a = Math.sin((1 - fraction) * delta) / sinDelta;
      const b = Math.sin(fraction * delta) / sinDelta;
      const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
      const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
      const z = a * Math.sin(lat1) + b * Math.sin(lat2);
      const latitude = toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y)));
      let longitude = toDegrees(Math.atan2(y, x));
      while (longitude - previousLongitude > 180) longitude -= 360;
      while (longitude - previousLongitude < -180) longitude += 360;
      previousLongitude = longitude;
      points.push([latitude, longitude]);
    }
    return points;
  }

  function openResult() {
    if (!selectedGuess || stageAnswered) return;
    const stage = currentStage();
    const distance = Core.distanceKm(selectedGuess, stage.target);
    const points = Core.scoreFromDistance(distance);
    stageAnswered = true;
    runScore += points;

    $('earned-points').textContent = fa(points);
    $('distance-value').textContent = Core.formatDistance(distance);
    $('country-value').textContent = stage.country;
    $('city-value').textContent = stage.city;
    $('result-title').textContent = distance < 5 ? 'فوق‌العاده! خیلی نزدیک بودی' : distance < 100 ? 'عالی حدس زدی!' : distance < 1000 ? 'حدس خوبی بود!' : 'این یکی سخت بود!';
    $('result-note').textContent = `مکان این مرحله «${stage.name}» است. نقطه فیروزه‌ای محل واقعی و نشانگر طلایی حدس تو را نشان می‌دهد.`;
    $('run-score').textContent = fa(runScore);
    $('map-instruction').textContent = `فاصله حدس تو تا محل واقعی: ${Core.formatDistance(distance)}`;
    $('submit-guess').disabled = true;

    answerMarker = L.circleMarker([stage.target.lat, stage.target.lng], {
      radius: 9,
      color: '#ffffff',
      weight: 2,
      fillColor: '#38d4cb',
      fillOpacity: 1
    }).addTo(map);
    const answerPath = greatCirclePoints(selectedGuess, stage.target);
    answerLine = L.polyline(answerPath, {
      weight: 3,
      color: '#f5c36b',
      opacity: 0.95
    }).addTo(map);

    const bounds = L.latLngBounds(answerPath);
    if (distance < 0.5) map.setView([stage.target.lat, stage.target.lng], 13);
    else map.fitBounds(bounds.pad(0.22), { maxZoom: 12 });

    $('result-card').classList.remove('is-hidden');
    $('next-stage').querySelector('span').textContent = currentStageIndex === stages.length - 1 ? 'دیدن نتیجه نهایی' : 'مرحله بعد';

    const previousRun = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
    if (runScore > previousRun) localStorage.setItem(BEST_RUN_STORAGE, String(runScore));
    updateBestScore();
    setStatus('پاسخ ثبت شد؛ حالا نتیجه مرحله را ببین.', 'success');
  }

  function finishGame() {
    $('result-card').classList.add('is-hidden');
    $('finish-card').classList.remove('is-hidden');
    $('final-score').textContent = fa(runScore);
    $('final-best').textContent = `بهترین رکورد ثبت‌شده: ${fa(Number(localStorage.getItem(BEST_RUN_STORAGE) || runScore))} امتیاز`;
    setStatus('مسابقه به پایان رسید. می‌توانی دوباره بازی کنی.');
  }

  function nextStage() {
    if (currentStageIndex >= stages.length - 1) finishGame();
    else {
      beginStage(currentStageIndex + 1);
      setStatus('مرحله بعد آماده است. محل را روی نقشه حدس بزن.');
    }
  }

  function restartGame() {
    runScore = 0;
    beginStage(0);
    $('finish-card').classList.add('is-hidden');
    setStatus('بازی از مرحله اول شروع شد.');
  }

  async function startGame() {
    if (initializationStarted) return;
    initializationStarted = true;
    $('restart-button').disabled = true;
    setStatus('در حال آماده‌سازی نقشه و دنیای سه‌بعدی…');
    try {
      const results = await Promise.allSettled([initializeMap(), initialize3D()]);
      const mapReady = results[0].status === 'fulfilled';
      const globeReady = results[1].status === 'fulfilled';
      if (!mapReady) throw results[0].reason;
      if (!globeReady) {
        showSceneMessage('نمای سه‌بعدی بارگذاری نشد.', 'بازی نقشه‌ای قابل اجراست؛ اتصال اینترنت را بررسی کن.');
        setStatus('نقشه آماده است؛ اتصال نمای سه‌بعدی با خطا روبه‌رو شد.', 'warning');
      } else if (buildingsAvailable) {
        hideSceneMessage();
        setStatus('دنیای سه‌بعدی آماده است؛ مرحله اول شروع شد.', 'success');
      } else {
        showSceneMessage('مدل ساختمان‌ها در دسترس نیست.', 'بازی آماده است، اما ممکن است فقط کره زمین و نقشه پایه را ببینی.');
        setStatus('بازی آماده است؛ سرویس ساختمان‌های سه‌بعدی هنوز پاسخ نداده است.', 'warning');
      }
      beginStage(0);
      $('restart-button').disabled = false;
    } catch (error) {
      console.error('GeoPin startup error:', error);
      showSceneMessage('اتصال نقشه کامل نشد.', 'این بازی برای دریافت نقشه‌ها به اینترنت نیاز دارد.');
      setStatus(error.message || 'نقشه بارگذاری نشد. اتصال اینترنت را بررسی کن.', 'error');
      $('restart-button').disabled = false;
      initializationStarted = false;
    }
  }

  function init() {
    if (!stages.length || !Core) {
      setStatus('فایل‌های بازی کامل بارگذاری نشده‌اند.', 'error');
      return;
    }
    $('stage-count').textContent = fa(stages.length);
    updateBestScore();
    $('submit-guess').addEventListener('click', openResult);
    $('next-stage').addEventListener('click', nextStage);
    $('restart-game').addEventListener('click', restartGame);
    $('restart-button').addEventListener('click', restartGame);
    $('recenter-scene').addEventListener('click', flyToCurrentStage);
    startGame();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
