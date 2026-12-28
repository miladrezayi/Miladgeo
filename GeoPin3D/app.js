(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const Core = window.GeoPinCore;
  const stages = window.GEOPIN_STAGES || [];
  const API_KEY_STORAGE = 'geopin3d.googleMapsApiKey';
  const BEST_SCORE_STORAGE = 'geopin3d.bestSingleStageScore';
  const BEST_RUN_STORAGE = 'geopin3d.bestRunScore';

  let map = null;
  let viewer = null;
  let tileset = null;
  let guessMarker = null;
  let answerMarker = null;
  let answerLine = null;
  let selectedGuess = null;
  let currentStageIndex = 0;
  let runScore = 0;
  let stageAnswered = false;
  let mapScriptPromise = null;
  let cesiumScriptPromise = null;
  let loadedMapsApiKey = null;

  const fa = value => Number(value || 0).toLocaleString('fa-IR');
  const currentStage = () => stages[currentStageIndex];

  function setConnectionStatus(message, type = '') {
    const el = $('connection-status');
    el.textContent = message;
    el.className = `status-message ${type}`.trim();
  }

  function showSceneMessage(message, detail = '') {
    const overlay = $('scene-loading');
    overlay.innerHTML = `<b>${message}</b>${detail ? `<small>${detail}</small>` : ''}`;
    overlay.classList.remove('is-hidden');
  }

  function hideSceneMessage() {
    $('scene-loading').classList.add('is-hidden');
  }

  function loadCesium() {
    if (window.Cesium) return Promise.resolve(window.Cesium);
    if (cesiumScriptPromise) return cesiumScriptPromise;
    cesiumScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cesium.com/downloads/cesiumjs/releases/1.105/Build/Cesium/Cesium.js';
      script.async = true;
      script.onload = () => window.Cesium ? resolve(window.Cesium) : reject(new Error('کتابخانه Cesium بارگذاری نشد.'));
      script.onerror = () => {
        cesiumScriptPromise = null;
        script.remove();
        reject(new Error('اتصال به سرور Cesium برقرار نشد. اتصال اینترنت را بررسی کن.'));
      };
      document.head.appendChild(script);
    });
    return cesiumScriptPromise;
  }

  function loadGoogleMaps(apiKey) {
    if (window.google && window.google.maps) {
      if (loadedMapsApiKey && loadedMapsApiKey !== apiKey) return Promise.reject(new Error('کلید API عوض شده است؛ صفحه را تازه‌سازی کن تا نقشه با کلید جدید بارگذاری شود.'));
      return Promise.resolve(window.google.maps);
    }
    if (mapScriptPromise) return mapScriptPromise;
    mapScriptPromise = new Promise((resolve, reject) => {
      window.__geoPinMapsReady = () => {
        loadedMapsApiKey = apiKey;
        resolve(window.google.maps);
      };
      window.gm_authFailure = () => {
        setConnectionStatus('کلید Google Maps معتبر نیست یا محدودیت دسترسی آن درست تنظیم نشده است.', 'error');
      };
      const script = document.createElement('script');
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&callback=__geoPinMapsReady`;
      script.onerror = () => {
        mapScriptPromise = null;
        script.remove();
        reject(new Error('بارگذاری Google Maps ناموفق بود؛ کلید API و اتصال اینترنت را بررسی کن.'));
      };
      document.head.appendChild(script);
    });
    return mapScriptPromise;
  }

  async function initializeMap(apiKey) {
    await loadGoogleMaps(apiKey);
    if (map) return map;
    map = new google.maps.Map($('guess-map'), {
      center: { lat: 19, lng: 8 },
      zoom: 2,
      mapTypeId: 'satellite',
      streetViewControl: false,
      fullscreenControl: true,
      mapTypeControl: true,
      zoomControl: true,
      clickableIcons: false,
      gestureHandling: 'greedy',
      keyboardShortcuts: true
    });
    map.addListener('click', event => {
      if (stageAnswered || !event.latLng) return;
      selectedGuess = { lat: event.latLng.lat(), lng: event.latLng.lng() };
      if (!guessMarker) {
        guessMarker = new google.maps.Marker({
          map,
          title: 'حدس تو',
          label: { text: 'حدس', color: '#07131f', fontWeight: '700' },
          icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: '#f5c36b', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 2 }
        });
      }
      guessMarker.setPosition(selectedGuess);
      $('submit-guess').disabled = false;
      $('map-instruction').textContent = `نقطه حدس انتخاب شد: ${selectedGuess.lat.toFixed(3)} ، ${selectedGuess.lng.toFixed(3)}`;
    });
    return map;
  }

  async function initialize3D(apiKey) {
    const Cesium = await loadCesium();
    if (!viewer) {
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
        imageryProvider: false,
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        shouldAnimate: false
      });
      viewer.scene.globe.show = false;
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#07131f');
      viewer.scene.screenSpaceCameraController.enableCollisionDetection = false;
    }
    if (!tileset) {
      showSceneMessage('در حال دریافت مدل سه‌بعدی گوگل…', 'در اولین اتصال، دریافت مدل ممکن است کمی طول بکشد.');
      const url = `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(apiKey)}`;
      const pendingTileset = new Cesium.Cesium3DTileset({ url, showCreditsOnScreen: true });
      tileset = viewer.scene.primitives.add(pendingTileset);
      tileset.errorEvent.addEventListener(error => {
        showSceneMessage('بارگذاری مدل سه‌بعدی انجام نشد.', 'فعال بودن Map Tiles API، Billing و محدودیت کلید API را بررسی کن.');
        setConnectionStatus('نقشه دوبعدی متصل شد، اما سرویس مدل سه‌بعدی خطا داد.', 'error');
        console.error('GeoPin 3D tileset error:', error);
      });
      try {
        await tileset.readyPromise;
      } catch (error) {
        viewer.scene.primitives.remove(pendingTileset);
        tileset = null;
        throw error;
      }
    }
    hideSceneMessage();
    return viewer;
  }

  function flyToCurrentStage() {
    if (!viewer || !window.Cesium) return;
    const stage = currentStage();
    const Cesium = window.Cesium;
    const heading = Cesium.Math.toRadians(stage.heading || 0);
    const pitch = Cesium.Math.toRadians(stage.pitch || -48);
    const targetSphere = new Cesium.BoundingSphere(
      Cesium.Cartesian3.fromDegrees(stage.target.lng, stage.target.lat, 0),
      90
    );
    viewer.camera.flyToBoundingSphere(targetSphere, {
      offset: new Cesium.HeadingPitchRange(heading, pitch, stage.height || 2200),
      duration: 1.4
    });
  }

  function clearMapOverlays() {
    if (guessMarker) guessMarker.setMap(null);
    if (answerMarker) answerMarker.setMap(null);
    if (answerLine) answerLine.setMap(null);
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
    $('game-screen').classList.remove('is-hidden');
    $('map-instruction').textContent = 'روی نقشه لمس کن تا نشانگر حدست ثبت شود.';
    if (map) {
      map.setCenter({ lat: 19, lng: 8 });
      map.setZoom(2);
    }
    flyToCurrentStage();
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
    $('result-note').textContent = `مکان این مرحله «${stage.name}» است. نقطه طلایی محل واقعی و نشانگر آبی حدس تو را نشان می‌دهد.`;
    $('run-score').textContent = fa(runScore);
    $('map-instruction').textContent = `فاصله حدس تو تا محل واقعی: ${Core.formatDistance(distance)}`;
    $('submit-guess').disabled = true;

    answerMarker = new google.maps.Marker({
      map,
      position: stage.target,
      title: `موقعیت واقعی: ${stage.city}`,
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: '#38d4cb', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 2 }
    });
    answerLine = new google.maps.Polyline({
      map,
      path: [selectedGuess, stage.target],
      geodesic: true,
      strokeColor: '#f5c36b',
      strokeOpacity: 0.95,
      strokeWeight: 3
    });
    const meters = distance * 1000;
    if (meters < 100) {
      map.setCenter(stage.target);
      map.setZoom(14);
    } else {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(selectedGuess);
      bounds.extend(stage.target);
      map.fitBounds(bounds, 60);
    }
    $('result-card').classList.remove('is-hidden');
    $('next-stage').querySelector('span').textContent = currentStageIndex === stages.length - 1 ? 'دیدن نتیجه نهایی' : 'مرحله بعد';

    const previousBest = Number(localStorage.getItem(BEST_SCORE_STORAGE) || 0);
    if (points > previousBest) localStorage.setItem(BEST_SCORE_STORAGE, String(points));
    const previousRun = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
    if (runScore > previousRun) localStorage.setItem(BEST_RUN_STORAGE, String(runScore));
    updateBestScore();
  }

  function updateBestScore() {
    const value = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
    $('best-score').textContent = fa(value);
  }

  function finishGame() {
    $('result-card').classList.add('is-hidden');
    $('finish-card').classList.remove('is-hidden');
    $('final-score').textContent = fa(runScore);
    $('final-best').textContent = `بهترین رکورد ثبت‌شده: ${fa(Number(localStorage.getItem(BEST_RUN_STORAGE) || runScore))} امتیاز`;
  }

  async function connectAndStart() {
    const apiKey = $('api-key-input').value.trim();
    if (!apiKey) {
      setConnectionStatus('ابتدا کلید Google Maps API را وارد کن.', 'error');
      $('api-key-input').focus();
      return;
    }
    $('connect-button').disabled = true;
    setConnectionStatus('در حال اتصال به سرویس نقشه و مدل سه‌بعدی…');
    localStorage.setItem(API_KEY_STORAGE, apiKey);
    if (loadedMapsApiKey && loadedMapsApiKey !== apiKey) {
      setConnectionStatus('کلید تغییر کرد؛ صفحه برای بارگذاری سرویس با کلید جدید تازه‌سازی می‌شود.');
      window.location.reload();
      return;
    }
    try {
      await Promise.all([initializeMap(apiKey), initialize3D(apiKey)]);
      setConnectionStatus('اتصال برقرار شد؛ بازی شروع شد.', 'success');
      runScore = 0;
      $('home-screen').classList.add('is-hidden');
      $('game-screen').classList.remove('is-hidden');
      beginStage(0);
    } catch (error) {
      console.error('GeoPin connection error:', error);
      setConnectionStatus(error.message || 'اتصال برقرار نشد. تنظیمات Google Cloud را بررسی کن.', 'error');
      showSceneMessage('اتصال کامل نشد.', 'کلید API و سرویس‌های فعال‌شده در Google Cloud را بررسی کن.');
    } finally {
      $('connect-button').disabled = false;
    }
  }

  function nextStage() {
    if (currentStageIndex >= stages.length - 1) {
      finishGame();
      return;
    }
    beginStage(currentStageIndex + 1);
  }

  function restartGame() {
    runScore = 0;
    beginStage(0);
    $('finish-card').classList.add('is-hidden');
  }

  function returnHome() {
    $('game-screen').classList.add('is-hidden');
    $('home-screen').classList.remove('is-hidden');
    $('api-key-input').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    $('stage-total').textContent = fa(stages.length);
    $('stage-count').textContent = fa(stages.length);
    $('api-key-input').value = localStorage.getItem(API_KEY_STORAGE) || '';
    updateBestScore();

    $('connect-button').addEventListener('click', connectAndStart);
    $('submit-guess').addEventListener('click', openResult);
    $('next-stage').addEventListener('click', nextStage);
    $('restart-game').addEventListener('click', restartGame);
    $('back-home').addEventListener('click', returnHome);
    $('settings-button').addEventListener('click', returnHome);
    $('recenter-scene').addEventListener('click', flyToCurrentStage);
    $('toggle-key').addEventListener('click', () => {
      const input = $('api-key-input');
      input.type = input.type === 'password' ? 'text' : 'password';
      $('toggle-key').textContent = input.type === 'password' ? 'نمایش' : 'مخفی';
    });
    $('api-key-input').addEventListener('keydown', event => {
      if (event.key === 'Enter') connectAndStart();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
