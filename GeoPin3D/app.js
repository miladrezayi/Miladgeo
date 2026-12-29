(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const Core = window.GeoPinCore;
  const stages = window.GEOPIN_STAGES || [];
  const countries = window.GEOPIN_COUNTRIES || [];
  const BEST_RUN_STORAGE = 'geopin3d.bestRunScore';
  const PROGRESS_STORAGE = 'geopin3d.progress.v1';
  const STREET_VIEW_MODE_STORAGE = 'geopin3d.streetViewMode';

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
  let countryLabelLayer = null;
  let selectedCountryCode = '';
  let streetViewMode = false;
  let scoreBeforeStage = 0;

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

  function countryName(country) {
    return country && country.label ? country.label : (country ? country.name : '');
  }

  function focusCountry(country) {
    if (!country || !map) return;
    selectedCountryCode = country.code;
    const picker = $('country-picker');
    if (picker) picker.value = country.code;
    const zoom = country.area > 18000 ? 3.7 : country.area > 7000 ? 4.1 : country.area > 1800 ? 4.8 : 5.6;
    map.setView([country.lat, country.lng], zoom, { animate: true });
    $('map-instruction').textContent = 'کشور انتخاب‌شده: ' + countryName(country) + '؛ حالا نقطه حدست را روی نقشه لمس کن.';
    renderCountryLabels();
  }

  function populateCountryPicker() {
    const picker = $('country-picker');
    if (!picker || !countries.length) return;
    picker.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'انتخاب کشور برای رفتن به محدوده…';
    picker.appendChild(placeholder);
    const sorted = countries.slice().sort((a, b) => String(a.label).localeCompare(String(b.label), 'fa'));
    sorted.forEach(country => {
      const option = document.createElement('option');
      option.value = country.code;
      option.textContent = countryName(country);
      picker.appendChild(option);
    });
    picker.addEventListener('change', () => {
      const country = countries.find(item => item.code === picker.value);
      if (country) focusCountry(country);
      else {
        selectedCountryCode = '';
        map.setView([20, 0], 2, { animate: true });
        $('map-instruction').textContent = 'روی نقشه لمس کن تا نشانگر حدست ثبت شود.';
      }
    });
  }

  function renderCountryLabels() {
    if (!map || !countryLabelLayer || !countries.length) return;
    countryLabelLayer.clearLayers();
    const zoom = map.getZoom();
    const bounds = map.getBounds();
    const size = map.getSize();
    const cellWidth = zoom < 3 ? 76 : zoom < 5 ? 68 : 58;
    const cellHeight = zoom < 3 ? 34 : 31;
    const occupied = new Set();
    const maxLabels = zoom < 3 ? 22 : zoom < 4.5 ? 58 : 110;
    let shown = 0;
    for (const country of countries) {
      const point = L.latLng(country.lat, country.lng);
      if (!bounds.contains(point)) continue;
      const pixel = map.latLngToContainerPoint(point);
      if (pixel.x < -30 || pixel.y < -20 || pixel.x > size.x + 30 || pixel.y > size.y + 20) continue;
      const cell = Math.floor(pixel.x / cellWidth) + ':' + Math.floor(pixel.y / cellHeight);
      if (occupied.has(cell)) continue;
      occupied.add(cell);
      const isSelected = country.code === selectedCountryCode;
      const html = '<span class="country-name-tag' + (isSelected ? ' is-selected' : '') + '">' + escapeHtml(countryName(country)) + '</span>';
      const marker = L.marker(point, {
        icon: L.divIcon({ className: 'country-label-icon', html, iconSize: [1, 1], iconAnchor: [0, 0] }),
        keyboard: false, riseOnHover: true, zIndexOffset: isSelected ? 1200 : 400
      }).addTo(countryLabelLayer);
      marker.on('click', () => focusCountry(country));
      shown += 1;
      if (shown >= maxLabels) break;
    }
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

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 21,
      attribution: 'Imagery &copy; Esri, Vantor, Earthstar Geographics, and the GIS User Community',
      crossOrigin: true
    }).addTo(map);

    countryLabelLayer = L.layerGroup().addTo(map);
    populateCountryPicker();
    map.on('zoomend moveend', renderCountryLabels);
    renderCountryLabels();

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
      $('map-instruction').textContent = `نقطه حدس ثبت شد: ${selectedGuess.lat.toFixed(2)} ، ${selectedGuess.lng.toFixed(2)}. برای تغییر، جای دیگری از نقشه را لمس کن.`;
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
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        maximumLevel: 21,
        tilingScheme: new Cesium.WebMercatorTilingScheme(),
        credit: new Cesium.Credit('Imagery © Esri, Vantor, Earthstar Geographics, and the GIS User Community')
      }),
      terrainProvider: new Cesium.EllipsoidTerrainProvider(),
      shouldAnimate: false
    });

    viewer.scene.globe.show = true;
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#152c3b');
    hideSceneMessage();
    setStatus('تصاویر ماهواره‌ای آماده‌سازی می‌شوند؛ در حال بارگذاری مدل‌های سه‌بعدی…');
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
        const reason = String(error && (error.message || error) || '').replace(/\s+/g, ' ').slice(0, 150);
        hideSceneMessage();
        setStatus('مدل ساختمان‌ها دریافت نشد؛ تصاویر ماهواره‌ای همچنان فعال‌اند. ' + reason, 'warning');
      });
    } catch (error) {
      console.warn('GeoPin buildings fallback:', error);
      buildings = null;
      buildingsAvailable = false;
      const reason = String(error && (error.message || error) || '').replace(/\s+/g, ' ').slice(0, 150);
      hideSceneMessage();
      setStatus('تصاویر ماهواره‌ای آماده‌اند؛ مدل ساختمان‌های سه‌بعدی در دسترس نیست. ' + reason, 'warning');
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
    scoreBeforeStage = runScore;
    stageAnswered = false;
    selectedCountryCode = '';
    const countryPicker = $('country-picker');
    if (countryPicker) countryPicker.value = '';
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
    updateStreetView();
    saveProgress();
  }

  function saveProgress() {
    try {
      localStorage.setItem(PROGRESS_STORAGE, JSON.stringify({
        stageIndex: currentStageIndex,
        score: runScore,
        scoreBeforeStage,
        answered: stageAnswered,
        guess: selectedGuess
      }));
    } catch (error) { console.warn('GeoPin progress could not be saved:', error); }
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROGRESS_STORAGE) || 'null');
      if (!saved || !Number.isInteger(saved.stageIndex) || saved.stageIndex < 0 || saved.stageIndex >= stages.length) return null;
      return saved;
    } catch (_) { return null; }
  }

  function updateStreetView() {
    const frame = $('streetview-frame');
    const globe = $('cesium-viewer');
    const stage = currentStage();
    if (!frame || !stage) return;
    const point = stage.target.lat + ',' + stage.target.lng;
    const src = 'https://www.google.com/maps?layer=c&cbll=' + encodeURIComponent(point) + '&output=svembed';
    if (frame.dataset.location !== point) {
      frame.src = src;
      frame.dataset.location = point;
    }
    frame.classList.toggle('is-hidden', !streetViewMode);
    if (globe) globe.classList.toggle('is-hidden', streetViewMode);
    const toggle = $('streetview-toggle');
    if (toggle) toggle.textContent = streetViewMode ? 'نمای کره سه‌بعدی' : 'نمای خیابانی ۳۶۰°';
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
    saveProgress();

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
    localStorage.removeItem(PROGRESS_STORAGE);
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
    scoreBeforeStage = 0;
    localStorage.removeItem(PROGRESS_STORAGE);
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
        hideSceneMessage();
        setStatus('بازی آماده است؛ تصاویر ماهواره‌ای نمایش داده می‌شوند، اما مدل ساختمان‌های سه‌بعدی از سرویس میزبان دریافت نشد.', 'warning');
      }
      const saved = loadProgress();
      if (saved) {
        runScore = Number(saved.score) || 0;
        scoreBeforeStage = Number(saved.scoreBeforeStage) || 0;
        beginStage(saved.stageIndex);
        if (saved.answered && saved.guess && Number.isFinite(saved.guess.lat) && Number.isFinite(saved.guess.lng)) {
          runScore = scoreBeforeStage;
          selectedGuess = saved.guess;
          openResult();
        }
        setStatus('بازی از مرحله ' + fa(saved.stageIndex + 1) + ' ادامه پیدا کرد.', 'success');
      } else {
        runScore = 0;
        beginStage(0);
        setStatus('دنیای بازی آماده است؛ مرحله اول شروع شد.', 'success');
      }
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
    const savedMode = localStorage.getItem(STREET_VIEW_MODE_STORAGE);
    streetViewMode = savedMode === 'street';
    $('streetview-toggle').addEventListener('click', () => {
      streetViewMode = !streetViewMode;
      localStorage.setItem(STREET_VIEW_MODE_STORAGE, streetViewMode ? 'street' : 'globe');
      updateStreetView();
    });
    startGame();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
