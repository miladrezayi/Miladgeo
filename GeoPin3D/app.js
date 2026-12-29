(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const Core = window.GeoPinCore;
  let stages = (window.GEOPIN_STAGES || []).slice();
  const countries = window.GEOPIN_COUNTRIES || [];
  const BEST_RUN_STORAGE = 'geopin3d.bestRunScore';
  const PROGRESS_STORAGE = 'geopin3d.progress.v5';
  const STAGE_RECORDS_STORAGE = 'geopin3d.stageRecords.v1';
  const STAGE_PAGE_SIZE = 30;
  const ROUND_LIMIT_SECONDS = 180;
  let stageOverviewPage = 0;
  let stageOverviewSwipeConsumed = false;
  let twoPlayerMode = false;
  let twoPlayerTurn = 1;
  let twoPlayerScores = { 1: 0, 2: 0 };
  let twoPlayerRoundPoints = { 1: null, 2: null };
  let twoPlayerRoundGuesses = { 1: null, 2: null };
  let twoPlayerGuessMarkers = { 1: null, 2: null };
  let twoPlayerAnswerLines = [];
  const GAME_THEME_STORAGE = 'geopin3d.theme.v2';
  const GAME_THEMES = Object.freeze({
    original: 'بنفش‌ـ‌قرمز',
    green: 'سبز ارتشی',
    sky: 'صورتی مرمری',
    silver: 'نقره‌ای',
    graphiteMarble: 'خاکستری مرمری',
    muddyGreen: 'سبز لجنی',
    digital: 'دیجیتالی MiladGeo',
    white: 'سفید براق'
  });
  const STREET_VIEW_MODE_STORAGE = 'geopin3d.streetViewMode';
  const MUSIC_PREF_STORAGE = 'geogussrpro.music.v1';
  const MUSIC_TRACKS = Object.freeze([
    {
      title: 'Nocturne Op. 9 No. 2',
      artist: 'Frédéric Chopin',
      src: 'music/01-nocturne-chopin.mp3',
      page: 'https://commons.wikimedia.org/wiki/File:Nocturne_Op._9_no._2_in_E_flat_major.mp3',
      license: 'CC0 1.0'
    },
    {
      title: 'Clair de Lune',
      artist: 'Wright Brass · United States Air Force Band of Flight',
      src: 'music/02-clair-de-lune.mp3',
      page: 'https://commons.wikimedia.org/wiki/File:Clair_de_Lune_-_Wright_Brass_-_United_States_Air_Force_Band_of_Flight.mp3',
      license: 'Public Domain (US federal government)'
    },
    {
      title: 'Gymnopédie No. 1',
      artist: 'Erik Satie · performance by Kevin MacLeod',
      src: 'music/03-gymnopedie-no-1.mp3',
      page: 'https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3',
      license: 'CC BY 3.0 · attribution required'
    }
  ]);
  let musicTrackIndex = 0;
  let musicEnabled = true;
  let musicVolume = 0.22;
  let musicInitialized = false;

  let map = null;
  let standardMapLayer = null;
  let satelliteMapLayer = null;
  let activeMapLayer = 'standard';
  let roundTimerInterval = null;
  let roundTimerStartedAt = 0;
  let roundTimerElapsedMs = 0;
  let roundTimerExpiring = false;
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
  let streetViewMode = true;
  let streetViewGeneration = 0;
  let scoreBeforeStage = 0;

  const fa = value => Number(value || 0).toLocaleString('fa-IR');
  const currentStage = () => stages[currentStageIndex];

  function persistMusicPreferences() {
    try {
      localStorage.setItem(MUSIC_PREF_STORAGE, JSON.stringify({
        trackIndex: musicTrackIndex,
        enabled: musicEnabled,
        volume: musicVolume
      }));
    } catch (_) {}
  }

  function renderMusicControls() {
    const audio = $('background-music');
    const toggle = $('music-toggle');
    const status = $('music-status');
    const picker = $('music-track-select');
    const volume = $('music-volume');
    const isPlaying = !!audio && !audio.paused && !audio.ended;

    if (toggle) {
      toggle.textContent = isPlaying ? 'Ⅱ توقف' : '▶ پخش';
      toggle.setAttribute('aria-pressed', String(isPlaying));
    }
    if (picker) picker.value = String(musicTrackIndex);
    if (volume) volume.value = String(Math.round(musicVolume * 100));
    if (status) {
      const track = MUSIC_TRACKS[musicTrackIndex];
      status.textContent = isPlaying
        ? 'در حال پخش: ' + track.title
        : (musicEnabled ? 'برای شروع، دکمه پخش را لمس کن.' : 'موسیقی خاموش است.');
    }
  }

  async function playBackgroundMusic() {
    const audio = $('background-music');
    if (!audio) return;
    const track = MUSIC_TRACKS[musicTrackIndex];
    if (audio.dataset.trackIndex !== String(musicTrackIndex)) {
      audio.pause();
      audio.src = track.src;
      audio.dataset.trackIndex = String(musicTrackIndex);
      audio.load();
    }
    audio.volume = musicVolume;
    try {
      await audio.play();
      musicEnabled = true;
      persistMusicPreferences();
      renderMusicControls();
    } catch (error) {
      musicEnabled = true;
      renderMusicControls();
      const status = $('music-status');
      if (status) status.textContent = 'برای شروع موسیقی، دکمه پخش را یک‌بار لمس کن.';
    }
  }

  function initBackgroundMusic() {
    if (musicInitialized) return;
    musicInitialized = true;
    const audio = $('background-music');
    const toggle = $('music-toggle');
    const picker = $('music-track-select');
    const volume = $('music-volume');
    if (!audio || !toggle || !picker || !volume) return;

    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(MUSIC_PREF_STORAGE) || 'null'); } catch (_) {}
    if (saved && Number.isInteger(saved.trackIndex) && saved.trackIndex >= 0 && saved.trackIndex < MUSIC_TRACKS.length) {
      musicTrackIndex = saved.trackIndex;
    }
    musicEnabled = !saved || saved.enabled !== false;
    if (saved && Number.isFinite(saved.volume)) {
      musicVolume = Math.max(0, Math.min(1, saved.volume));
    }

    audio.preload = 'auto';
    audio.loop = false;
    audio.volume = musicVolume;
    audio.src = MUSIC_TRACKS[musicTrackIndex].src;
    audio.dataset.trackIndex = String(musicTrackIndex);

    toggle.addEventListener('click', () => {
      if (!audio.paused && !audio.ended) {
        audio.pause();
        musicEnabled = false;
        persistMusicPreferences();
        renderMusicControls();
      } else {
        musicEnabled = true;
        playBackgroundMusic();
      }
    });
    picker.addEventListener('change', () => {
      const index = Number(picker.value);
      if (!Number.isInteger(index) || index < 0 || index >= MUSIC_TRACKS.length) return;
      musicTrackIndex = index;
      musicEnabled = true;
      persistMusicPreferences();
      playBackgroundMusic();
    });
    volume.addEventListener('input', () => {
      musicVolume = Math.max(0, Math.min(1, Number(volume.value) / 100));
      audio.volume = musicVolume;
      persistMusicPreferences();
    });
    audio.addEventListener('play', renderMusicControls);
    audio.addEventListener('pause', renderMusicControls);
    audio.addEventListener('error', () => {
      const status = $('music-status');
      if (status) status.textContent = 'فایل موسیقی بارگذاری نشد؛ اتصال را بررسی کن.';
      renderMusicControls();
    });
    audio.addEventListener('ended', () => {
      musicTrackIndex = (musicTrackIndex + 1) % MUSIC_TRACKS.length;
      persistMusicPreferences();
      if (musicEnabled) playBackgroundMusic();
      else renderMusicControls();
    });

    renderMusicControls();
    if (musicEnabled) {
      // Android WebView is configured to allow background HTML media playback.
      window.setTimeout(() => playBackgroundMusic(), 350);
    }
  }

  function setStatus(message, type = '') {
    const el = $('game-status');
    el.textContent = message;
    el.className = `game-status ${type}`.trim();
  }

  function timerDigits(value) {
    return Number(value || 0).toLocaleString('fa-IR', { minimumIntegerDigits: 2, useGrouping: false });
  }

  function renderRoundTimer() {
    const elapsed = roundTimerElapsedMs + (roundTimerStartedAt ? Date.now() - roundTimerStartedAt : 0);
    const elapsedSeconds = Math.floor(Math.max(0, elapsed) / 1000);
    const label = $('round-timer');
    if (roundTimerStartedAt && !stageAnswered && elapsedSeconds >= ROUND_LIMIT_SECONDS) {
      handleRoundTimeout();
      return;
    }
    const remaining = Math.max(1, ROUND_LIMIT_SECONDS - elapsedSeconds);
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    if (label) {
      label.textContent = timerDigits(minutes) + ':' + timerDigits(seconds);
      label.classList.toggle('is-urgent', remaining <= 10);
    }
  }

  function resetRoundTimer() {
    if (roundTimerInterval !== null) window.clearInterval(roundTimerInterval);
    roundTimerInterval = null;
    roundTimerStartedAt = 0;
    roundTimerElapsedMs = 0;
    roundTimerExpiring = false;
    renderRoundTimer();
  }

  function startRoundTimer() {
    if (stageAnswered || roundTimerStartedAt) return;
    roundTimerStartedAt = Date.now();
    roundTimerExpiring = false;
    renderRoundTimer();
    roundTimerInterval = window.setInterval(renderRoundTimer, 250);
  }

  function stopRoundTimer() {
    if (roundTimerStartedAt) {
      roundTimerElapsedMs += Date.now() - roundTimerStartedAt;
      roundTimerStartedAt = 0;
    }
    if (roundTimerInterval !== null) window.clearInterval(roundTimerInterval);
    roundTimerInterval = null;
    renderRoundTimer();
  }


  function handleRoundTimeout() {
    if (stageAnswered || roundTimerExpiring) return;
    roundTimerExpiring = true;

    // A selected single-player guess counts if the clock expires before the
    // confirmation tap; it was still found within the three-minute window.
    if (!twoPlayerMode && selectedGuess) {
      openResult();
      return;
    }

    stageAnswered = true;
    if (roundTimerStartedAt) {
      roundTimerElapsedMs += Date.now() - roundTimerStartedAt;
      roundTimerStartedAt = 0;
    }
    if (roundTimerInterval !== null) window.clearInterval(roundTimerInterval);
    roundTimerInterval = null;
    renderRoundTimer();
    closeGuessMap();

    let message = 'در سه دقیقه فرصت حدس‌زدن تمام شد؛ برای این راند امتیازی ثبت نشد.';
    if (twoPlayerMode) {
      const target = currentStage().target;
      const guess1 = twoPlayerRoundGuesses[1];
      const guess2 = twoPlayerRoundGuesses[2];
      const points1 = guess1 ? Core.scoreFromDistance(Core.distanceKm(guess1, target)) : 0;
      const points2 = guess2 ? Core.scoreFromDistance(Core.distanceKm(guess2, target)) : 0;
      twoPlayerRoundPoints = { 1: points1, 2: points2 };
      twoPlayerScores[1] += points1;
      twoPlayerScores[2] += points2;
      runScore = twoPlayerScores[1] + twoPlayerScores[2];
      message = 'زمان تمام شد. امتیاز بازیکن اول: ' + fa(points1) +
        ' و امتیاز بازیکن دوم: ' + fa(points2) + '.';
      const previousRun = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
      if (runScore > previousRun) localStorage.setItem(BEST_RUN_STORAGE, String(runScore));
      updateBestScore();
    }

    $('run-score').textContent = fa(runScore);
    $('timeout-score').textContent = fa(runScore);
    $('timeout-message').textContent = message;
    $('timeout-overlay').classList.remove('is-hidden');
    $('result-overlay').classList.add('is-hidden');
    setStatus('زمان راند تمام شد؛ می‌توانی به مرحله بعد بروی.', 'warning');
  }

  function updateCompassHeading(value) {
    const heading = ((Number(value) || 0) % 360 + 360) % 360;
    const needle = $('compass-needle');
    const reading = $('compass-degree');
    if (needle) needle.style.transform = 'rotate(' + heading + 'deg)';
    if (reading) reading.textContent = Math.round(heading).toLocaleString('fa-IR', { minimumIntegerDigits: 3, useGrouping: false }) + '°';
  }

  function openGuessMap() {
    if (stageAnswered) return;
    const overlay = $('map-overlay');
    overlay.classList.remove('is-hidden');
    overlay.setAttribute('aria-hidden', 'false');
    $('map-open').setAttribute('aria-expanded', 'true');
    window.setTimeout(() => {
      if (map) {
        map.invalidateSize({ animate: false, pan: false });
        const visibleLayer = activeMapLayer === 'satellite' ? satelliteMapLayer : standardMapLayer;
        if (visibleLayer && typeof visibleLayer.redraw === 'function') visibleLayer.redraw();
        renderCountryLabels();
      }
    }, 180);
  }

  function closeGuessMap() {
    const overlay = $('map-overlay');
    if (!overlay) return;
    overlay.classList.add('is-hidden');
    overlay.setAttribute('aria-hidden', 'true');
    const trigger = $('map-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function setMapLayer(mode) {
    if (!map || !standardMapLayer || !satelliteMapLayer) return;
    const selected = mode === 'satellite' ? 'satellite' : 'standard';
    if (activeMapLayer === selected) return;
    const oldLayer = activeMapLayer === 'satellite' ? satelliteMapLayer : standardMapLayer;
    const newLayer = selected === 'satellite' ? satelliteMapLayer : standardMapLayer;
    if (map.hasLayer(oldLayer)) map.removeLayer(oldLayer);
    newLayer.addTo(map);
    activeMapLayer = selected;
    window.setTimeout(() => {
      if (map) {
        map.invalidateSize({ animate: false, pan: false });
        if (typeof newLayer.redraw === 'function') newLayer.redraw();
      }
    }, 60);
    $('map-layer-standard').setAttribute('aria-pressed', String(selected === 'standard'));
    $('map-layer-satellite').setAttribute('aria-pressed', String(selected === 'satellite'));
    renderCountryLabels();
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
        $('map-instruction').textContent = twoPlayerMode
      ? 'لمس اول برای بازیکن اول؛ لمس دوم برای بازیکن دوم.'
      : 'نقطه حدست را روی نقشه انتخاب کن.';
    $('two-player-result').classList.add('is-hidden');
    $('result-metrics').classList.remove('is-hidden');
    $('result-stars').classList.remove('is-hidden');
      }
    });
  }

  function renderCountryLabels() {
    if (!map || !countryLabelLayer || !countries.length) return;
    countryLabelLayer.clearLayers();
    const zoom = map.getZoom();

    // At global zoom, keep the map clean and readable. Native map tiles already
    // contain country outlines; names appear as the player zooms closer.
    if (zoom < 3) return;

    const bounds = map.getBounds();
    const size = map.getSize();
    const cellWidth = zoom < 4 ? 88 : zoom < 5.5 ? 70 : 58;
    const cellHeight = zoom < 4 ? 44 : zoom < 5.5 ? 36 : 30;
    const occupied = new Set();
    const maxLabels = zoom < 4 ? 24 : zoom < 5.5 ? 65 : 130;
    let shown = 0;
    for (const country of countries) {
      const point = L.latLng(country.lat, country.lng);
      if (!bounds.contains(point)) continue;
      const pixel = map.latLngToContainerPoint(point);
      if (pixel.x < -30 || pixel.y < -20 || pixel.x > size.x + 30 || pixel.y > size.y + 20) continue;
      const cellX = Math.floor(pixel.x / cellWidth);
      const cellY = Math.floor(pixel.y / cellHeight);
      let crowded = false;
      for (let dx = -1; dx <= 1 && !crowded; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (occupied.has((cellX + dx) + ':' + (cellY + dy))) {
            crowded = true;
            break;
          }
        }
      }
      if (crowded) continue;
      occupied.add(cellX + ':' + cellY);
      const isSelected = country.code === selectedCountryCode;
      const html = '<span class="country-name-tag' + (isSelected ? ' is-selected' : '') + '">' + escapeHtml(countryName(country)) + '</span>';
      const marker = L.marker(point, {
        icon: L.divIcon({ className: 'country-label-icon', html, iconSize: [1, 1], iconAnchor: [0, 0] }),
        keyboard: false, riseOnHover: true, zIndexOffset: isSelected ? 1200 : 400
      }).addTo(countryLabelLayer);
      marker.on('click', event => {
        if (event && event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
        focusCountry(country);
        setGuessFromLatLng(point);
      });
      shown += 1;
      if (shown >= maxLabels) break;
    }
  }
  function setGuessFromLatLng(latlng) {
    if (!map || !latlng || stageAnswered) return;
    const guess = { lat: Number(latlng.lat), lng: Number(latlng.lng) };
    if (!Number.isFinite(guess.lat) || !Number.isFinite(guess.lng)) return;

    if (twoPlayerMode) {
      const player = twoPlayerTurn === 2 && twoPlayerRoundGuesses[1] ? 2 : 1;
      if (twoPlayerRoundGuesses[player]) return;
      twoPlayerRoundGuesses[player] = guess;
      selectedGuess = guess;

      const color = player === 1 ? '#20bfc0' : '#f2a94b';
      twoPlayerGuessMarkers[player] = L.circleMarker([guess.lat, guess.lng], {
        radius: 13,
        color: '#ffffff',
        weight: 3,
        fillColor: color,
        fillOpacity: 1,
        className: 'two-player-guess-marker player-' + player,
        bubblingMouseEvents: false
      }).addTo(map);

      $('confirm-guess').classList.add('is-hidden');
      if (player === 1) {
        twoPlayerTurn = 2;
        updateTwoPlayerControls();
        $('map-instruction').textContent = 'حدس بازیکن اول ثبت شد؛ لمس بعدی برای بازیکن دوم است.';
        setStatus('حدس اول ثبت شد؛ بازیکن دوم روی نقشه لمس کند.', 'success');
        saveProgress();
        return;
      }

      updateTwoPlayerControls();
      completeTwoPlayerRound();
      return;
    }

    selectedGuess = guess;
    if (!guessMarker) {
      guessMarker = L.circleMarker(latlng, {
        radius: 14,
        color: '#ffffff',
        weight: 3,
        fillColor: '#ff4fa6',
        fillOpacity: 1,
        className: 'guess-pin-marker',
        bubblingMouseEvents: false
      }).addTo(map);
    } else {
      guessMarker.setLatLng(latlng);
    }
    $('confirm-guess').classList.remove('is-hidden');
    $('confirm-guess').disabled = false;
    $('map-instruction').textContent = 'حدس ثبت شد؛ برای تغییر، نقطه دیگری را انتخاب کن.';
  }

  function drawTwoPlayerGuessMarkers() {
    if (!map) return;
    [1, 2].forEach(player => {
      const guess = twoPlayerRoundGuesses[player];
      if (!guess || twoPlayerGuessMarkers[player]) return;
      twoPlayerGuessMarkers[player] = L.circleMarker([guess.lat, guess.lng], {
        radius: 13,
        color: '#ffffff',
        weight: 3,
        fillColor: player === 1 ? '#20bfc0' : '#f2a94b',
        fillOpacity: 1,
        className: 'two-player-guess-marker player-' + player,
        bubblingMouseEvents: false
      }).addTo(map);
    });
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
      zoomSnap: 0.5,
      preferCanvas: true
    }).setView([20, 0], 2);

    // CARTO Voyager is the primary road map. Its tile endpoint is reachable
    // without an API key; Esri World Street Map is a fallback if tiles fail.
    const cartoStreetLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 20,
        subdomains: 'abcd',
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        keepBuffer: 3,
        updateWhenIdle: true
      }
    );
    const esriStreetFallback = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
        keepBuffer: 3,
        updateWhenIdle: true
      }
    );
    standardMapLayer = cartoStreetLayer;
    let cartoTileErrors = 0;
    let fallbackActivated = false;
    cartoStreetLayer.on('tileerror', () => {
      cartoTileErrors += 1;
      if (cartoTileErrors < 5 || fallbackActivated || !map.hasLayer(cartoStreetLayer)) return;
      fallbackActivated = true;
      esriStreetFallback.addTo(map);
      map.removeLayer(cartoStreetLayer);
      standardMapLayer = esriStreetFallback;
      setStatus('نقشه اصلی پاسخ نداد؛ نقشه خیابانی جایگزین فعال شد.', 'warning');
    });
    cartoStreetLayer.addTo(map);

    satelliteMapLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 21,
      attribution: 'Imagery &copy; Esri, Vantor, Earthstar Geographics, and the GIS User Community',
      keepBuffer: 3,
      updateWhenIdle: true
    });
    activeMapLayer = 'standard';

    countryLabelLayer = L.layerGroup().addTo(map);
    map.on('moveend zoomend resize', renderCountryLabels);
    map.whenReady(renderCountryLabels);
    map.on('click', event => setGuessFromLatLng(event && event.latlng));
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
    [1, 2].forEach(player => {
      if (map && twoPlayerGuessMarkers[player]) map.removeLayer(twoPlayerGuessMarkers[player]);
    });
    twoPlayerAnswerLines.forEach(line => {
      if (map && line) map.removeLayer(line);
    });
    twoPlayerGuessMarkers = { 1: null, 2: null };
    twoPlayerAnswerLines = [];
    guessMarker = null;
    answerMarker = null;
    answerLine = null;
    selectedGuess = null;
  }

  function beginStage(index) {
    currentStageIndex = index;
    closeGuessMap();
    resetRoundTimer();
    scoreBeforeStage = runScore;
    stageAnswered = false;
    selectedCountryCode = '';
    const countryPicker = $('country-picker');
    if (countryPicker) countryPicker.value = '';
    clearMapOverlays();
    const stage = currentStage();
    updateCompassHeading(stage.heading);
    $('stage-number').textContent = fa(stage.id);
    $('stage-count').textContent = fa(stages.length);
    renderStageOverview(0);
    $('progress-bar').style.width = `${((index + 1) / stages.length) * 100}%`;
    $('run-score').textContent = fa(runScore);
    $('confirm-guess').classList.add('is-hidden');
    $('result-overlay').classList.add('is-hidden');
    $('finish-card').classList.add('is-hidden');
    $('timeout-overlay').classList.add('is-hidden');
    $('run-score').textContent = fa(runScore);
    $('map-instruction').textContent = twoPlayerMode
      ? 'لمس اول برای بازیکن ۱؛ لمس دوم برای بازیکن ۲.'
      : 'نقطه حدست را روی نقشه انتخاب کن.';
    if (map) {
      map.setView([20, 0], 2, { animate: false });
      setTimeout(() => map.invalidateSize(), 120);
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
        guess: selectedGuess,
        twoPlayerMode,
        twoPlayerTurn,
        twoPlayerScores,
        twoPlayerRoundPoints,
        twoPlayerRoundGuesses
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
    const stage = currentStage();
    if (!frame || !stage) return;
    const point = stage.target.lat + ',' + stage.target.lng;
    const heading = Number(stage.heading || 0);
    const src = 'https://www.google.com/maps?layer=c&cbll=' + encodeURIComponent(point) + '&cbp=' + encodeURIComponent('12,' + heading + ',0,0,0') + '&output=svembed';

    frame.title = 'نمای ناشناس مرحله ' + stage.id;
    frame.dataset.stageId = String(stage.id);

    if (frame.dataset.location !== point) {
      const generation = ++streetViewGeneration;
      frame.classList.remove('is-hidden');
      frame.classList.add('is-loading');
      showSceneMessage('در حال بارگذاری نمای مرحله ' + fa(stage.id) + '…',
        'نمای قبلی تا آماده شدن تصویر مقصد جدید پنهان شده است.');
      frame.dataset.location = point;
      frame.onload = () => {
        if (generation !== streetViewGeneration ||
            frame.dataset.location !== point ||
            currentStage().id !== stage.id) return;
        frame.classList.remove('is-loading');
        frame.dataset.loadedPoint = point;
        hideSceneMessage();
        startRoundTimer();
      };
      frame.src = src;
    } else if (frame.dataset.loadedPoint === point) {
      startRoundTimer();
    }
    frame.classList.toggle('is-hidden', !streetViewMode);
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


  function readStageRecords() {
    try {
      const value = JSON.parse(localStorage.getItem(STAGE_RECORDS_STORAGE) || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (_) { return {}; }
  }

  function stageStars(points) {
    if (points >= 4000) return 3;
    if (points >= 2000) return 2;
    return points > 0 ? 1 : 0;
  }

  function getUnlockedStageCount() {
    const records = readStageRecords();
    let unlocked = 1;
    stages.forEach((stage, index) => {
      if (records[stage.id]) unlocked = Math.max(unlocked, index + 2);
    });
    const saved = loadProgress();
    if (saved && Number.isInteger(saved.stageIndex)) unlocked = Math.max(unlocked, saved.stageIndex + 1);
    return Math.min(stages.length, unlocked);
  }

  function renderStageOverview(page = 0) {
    const totalPages = Math.ceil(stages.length / STAGE_PAGE_SIZE);
    const currentPage = Math.max(0, Math.min(page, totalPages - 1));
    stageOverviewPage = currentPage;
    const first = currentPage * STAGE_PAGE_SIZE;
    const records = readStageRecords();
    const unlockedCount = getUnlockedStageCount();
    const grid = $('stage-grid');
    grid.replaceChildren();
    stages.slice(first, first + STAGE_PAGE_SIZE).forEach((stage, offset) => {
      const index = first + offset;
      const record = records[stage.id];
      const unlocked = index < unlockedCount;
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'stage-tile' + (unlocked ? '' : ' is-locked') + (record ? ' is-completed' : '');
      tile.disabled = !unlocked;
      tile.setAttribute('aria-label', unlocked ? ('مرحله ' + stage.id + (record ? '، ' + stageStars(record.points) + ' ستاره' : '، باز')) : ('مرحله ' + stage.id + ' قفل'));
      const number = document.createElement('strong');
      number.textContent = fa(stage.id);
      const stars = document.createElement('span');
      stars.className = 'stage-tile-stars';
      stars.textContent = record ? ('★'.repeat(stageStars(record.points)) + '☆'.repeat(3-stageStars(record.points))) : (unlocked ? '— — —' : '🔒');
      const status = document.createElement('small');
      status.textContent = record ? 'تمام‌شده' : (unlocked ? 'باز' : 'قفل');
      tile.append(number, stars, status);
      if (unlocked) tile.addEventListener('click', () => {
        if (stageOverviewSwipeConsumed) {
          stageOverviewSwipeConsumed = false;
          return;
        }
        $('stage-overview-overlay').classList.add('is-hidden');
        $('game-menu-overlay').classList.add('is-hidden');
        if (twoPlayerMode) {
          twoPlayerTurn = 1;
          twoPlayerRoundPoints = { 1: null, 2: null };
          twoPlayerRoundGuesses = { 1: null, 2: null };
          updateTwoPlayerControls();
        } else {
          runScore = 0;
          scoreBeforeStage = 0;
        }
        beginStage(index);
        setStatus('مرحله ' + fa(stage.id) + ' انتخاب شد.', 'success');
      });
      grid.append(tile);
    });
    $('stage-page-label').textContent = fa(currentPage + 1) + ' / ' + fa(totalPages);
    $('stage-page-prev').disabled = currentPage === 0;
    $('stage-page-next').disabled = currentPage === totalPages - 1;
    $('stage-page-prev').onclick = () => renderStageOverview(currentPage - 1);
    $('stage-page-next').onclick = () => renderStageOverview(currentPage + 1);
  }

  function openStageOverview() {
    $('game-menu-overlay').classList.add('is-hidden');
    renderStageOverview(0);
    $('stage-overview-overlay').classList.remove('is-hidden');
  }

  function presentResult(points, distance) {
    const stage = currentStage();
    $('two-player-result').classList.add('is-hidden');
    $('result-metrics').classList.remove('is-hidden');
    $('result-stars').classList.remove('is-hidden');

    $('earned-points').textContent = fa(points);
    $('total-earned-score').textContent = fa(runScore);
    $('result-total-label').textContent = 'امتیاز کل بازی';
    $('distance-value').textContent = Core.formatDistance(distance);
    $('country-value').textContent = stage.country;
    $('city-value').textContent = stage.city;
    const reaction = distance < 5 ? 'فوق‌العاده! خیلی نزدیک بودی' : distance < 100 ? 'عالی حدس زدی!' : distance < 1000 ? 'حدس خوبی بود!' : 'این یکی سخت بود!';
    $('result-title').textContent = reaction;
    $('result-note').textContent = 'مکان واقعی: ' + stage.name + '، ' + stage.city + '، ' + stage.country + '.';
    $('run-score').textContent = fa(runScore);
    $('map-instruction').textContent = 'فاصله: ' + Core.formatDistance(distance);
    $('confirm-guess').classList.add('is-hidden');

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

    $('result-overlay').classList.remove('is-hidden');
    $('next-stage').querySelector('span').textContent =
      currentStageIndex === stages.length - 1 ? 'دیدن نتیجه نهایی' : 'مرحله بعدی';
  }

  function showTwoPlayerRoundResult() {
    const stage = currentStage();
    const first = twoPlayerRoundGuesses[1];
    const second = twoPlayerRoundGuesses[2];
    if (!first || !second) return;

    drawTwoPlayerGuessMarkers();
    if (answerMarker) map.removeLayer(answerMarker);
    answerMarker = L.circleMarker([stage.target.lat, stage.target.lng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#45b9e8',
      fillOpacity: 1
    }).addTo(map);

    twoPlayerAnswerLines.forEach(line => { if (line) map.removeLayer(line); });
    twoPlayerAnswerLines = [
      L.polyline(greatCirclePoints(first, stage.target), {
        weight: 3, color: '#20bfc0', opacity: 0.96, dashArray: '7 5'
      }).addTo(map),
      L.polyline(greatCirclePoints(second, stage.target), {
        weight: 3, color: '#f2a94b', opacity: 0.96, dashArray: '7 5'
      }).addTo(map)
    ];

    const distance1 = Core.distanceKm(first, stage.target);
    const distance2 = Core.distanceKm(second, stage.target);
    const points1 = Number(twoPlayerRoundPoints[1]) || 0;
    const points2 = Number(twoPlayerRoundPoints[2]) || 0;
    const winner = points1 === points2 ? 'این مرحله مساوی شد!' :
      points1 > points2 ? 'برنده این مرحله: بازیکن اول' : 'برنده این مرحله: بازیکن دوم';

    $('earned-points').textContent = fa(points1 + points2);
    $('total-earned-score').textContent = fa(twoPlayerScores[1] + twoPlayerScores[2]);
    $('result-total-label').textContent = 'مجموع امتیاز دو بازیکن';
    $('result-title').textContent = winner;
    $('result-note').textContent = 'مکان واقعی: ' + stage.name + '، ' + stage.city + '، ' + stage.country +
      '. خط فیروزه‌ای حدس بازیکن اول و خط طلایی حدس بازیکن دوم است.';
    $('player-1-distance').textContent = Core.formatDistance(distance1);
    $('player-2-distance').textContent = Core.formatDistance(distance2);
    $('player-1-points').textContent = fa(points1) + ' امتیاز';
    $('player-2-points').textContent = fa(points2) + ' امتیاز';
    $('result-metrics').classList.add('is-hidden');
    $('result-stars').classList.add('is-hidden');
    $('two-player-result').classList.remove('is-hidden');
    $('run-score').textContent = fa(twoPlayerScores[1] + twoPlayerScores[2]);
    $('map-instruction').textContent = 'هر دو حدس ثبت شد؛ نتیجه دو بازیکن نمایش داده می‌شود.';
    $('confirm-guess').classList.add('is-hidden');

    const bounds = L.latLngBounds([
      [first.lat, first.lng],
      [second.lat, second.lng],
      [stage.target.lat, stage.target.lng]
    ]);
    map.fitBounds(bounds.pad(0.2), { maxZoom: 12 });
    $('next-stage').querySelector('span').textContent =
      currentStageIndex === stages.length - 1 ? 'دیدن نتیجه نهایی' : 'مرحله بعدی';
    $('result-overlay').classList.remove('is-hidden');
    updateTwoPlayerControls();
  }

  function completeTwoPlayerRound() {
    if (!twoPlayerMode || stageAnswered ||
        !twoPlayerRoundGuesses[1] || !twoPlayerRoundGuesses[2]) return;
    const target = currentStage().target;
    const distance1 = Core.distanceKm(twoPlayerRoundGuesses[1], target);
    const distance2 = Core.distanceKm(twoPlayerRoundGuesses[2], target);
    const points1 = Core.scoreFromDistance(distance1);
    const points2 = Core.scoreFromDistance(distance2);

    twoPlayerRoundPoints = { 1: points1, 2: points2 };
    stopRoundTimer();
    twoPlayerScores[1] += points1;
    twoPlayerScores[2] += points2;
    runScore = twoPlayerScores[1] + twoPlayerScores[2];
    stageAnswered = true;

    const recordPoints = Math.max(points1, points2);
    const recordDistance = points1 >= points2 ? distance1 : distance2;
    const records = readStageRecords();
    const previous = records[currentStage().id];
    if (!previous || recordPoints > Number(previous.points || 0)) {
      records[currentStage().id] = {
        points: recordPoints,
        distanceKm: recordDistance,
        stars: stageStars(recordPoints),
        updatedAt: Date.now()
      };
      try { localStorage.setItem(STAGE_RECORDS_STORAGE, JSON.stringify(records)); } catch (_) {}
    }

    const previousRun = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
    if (runScore > previousRun) localStorage.setItem(BEST_RUN_STORAGE, String(runScore));
    updateBestScore();
    saveProgress();
    showTwoPlayerRoundResult();
    setStatus('هر دو حدس ثبت شد؛ امتیازها محاسبه شدند.', 'success');
  }

  function openResult() {
    if (twoPlayerMode) {
      completeTwoPlayerRound();
      return;
    }
    if (!selectedGuess || stageAnswered) return;
    const stage = currentStage();
    const distance = Core.distanceKm(selectedGuess, stage.target);
    const points = Core.scoreFromDistance(distance);
    stageAnswered = true;
    stopRoundTimer();
    runScore += points;

    const records = readStageRecords();
    const previous = records[stage.id];
    if (!previous || points > Number(previous.points || 0)) {
      records[stage.id] = {
        points: points,
        distanceKm: distance,
        stars: stageStars(points),
        updatedAt: Date.now()
      };
      try { localStorage.setItem(STAGE_RECORDS_STORAGE, JSON.stringify(records)); } catch (_) {}
    }
    $('result-stars').textContent = '★'.repeat(stageStars(points)) + '☆'.repeat(3 - stageStars(points));
    $('result-stars').setAttribute('aria-label', stageStars(points) + ' ستاره از ۳');

    const previousRun = Number(localStorage.getItem(BEST_RUN_STORAGE) || 0);
    if (runScore > previousRun) localStorage.setItem(BEST_RUN_STORAGE, String(runScore));
    updateBestScore();
    saveProgress();
    presentResult(points, distance);
    setStatus('پاسخ ثبت شد؛ حالا نتیجه مرحله را ببین.', 'success');
  }

  function finishGame() {
    stopRoundTimer();
    closeGuessMap();
    $('result-overlay').classList.add('is-hidden');
    $('finish-card').classList.remove('is-hidden');
    $('final-score').textContent = fa(runScore);
    if (twoPlayerMode) {
      const first = twoPlayerScores[1], second = twoPlayerScores[2];
      const winner = first === second ? 'بازی مساوی شد!' : first > second ? 'برنده: بازیکن ۱' : 'برنده: بازیکن ۲';
      $('final-best').textContent = winner + ' — بازیکن ۱: ' + fa(first) + ' | بازیکن ۲: ' + fa(second);
    } else {
      $('final-best').textContent = `بهترین رکورد: ${fa(Number(localStorage.getItem(BEST_RUN_STORAGE) || runScore))}`;
    }
    localStorage.removeItem(PROGRESS_STORAGE);
    setStatus('مسابقه به پایان رسید. می‌توانی دوباره بازی کنی.');
  }

  function nextStage() {
    if (!stageAnswered) return;
    if (currentStageIndex >= stages.length - 1) {
      finishGame();
      return;
    }
    if (twoPlayerMode) {
      twoPlayerTurn = 1;
      twoPlayerRoundPoints = { 1: null, 2: null };
      twoPlayerRoundGuesses = { 1: null, 2: null };
      updateTwoPlayerControls();
    }
    beginStage(currentStageIndex + 1);
    setStatus('مرحله بعد آماده است. ' +
      (twoPlayerMode ? 'لمس اول برای بازیکن اول و لمس دوم برای بازیکن دوم.' : 'محل را روی نقشه حدس بزن.'));
  }

  function restartGame() {
    runScore = 0;
    scoreBeforeStage = 0;
    twoPlayerTurn = 1;
    twoPlayerScores = { 1: 0, 2: 0 };
    twoPlayerRoundPoints = { 1: null, 2: null };
    twoPlayerRoundGuesses = { 1: null, 2: null };
    localStorage.removeItem(PROGRESS_STORAGE);
    beginStage(0);
    $('finish-card').classList.add('is-hidden');
    setStatus(twoPlayerMode ? 'بازی دونفره از ابتدا شروع شد.' : 'بازی از مرحله اول شروع شد.');
    updateTwoPlayerControls();
  }

  async function startGame() {
    if (initializationStarted) return;
    initializationStarted = true;
    $('restart-button').disabled = true;
    showSceneMessage('در حال پیدا کردن نمای خیابانی…', 'مکان ناشناس در حال بارگذاری است.');
    setStatus('در حال اتصال مستقیم به نمای خیابان…');
    try {
      await initializeMap();
      const saved = loadProgress();
      if (saved) {
        twoPlayerMode = saved.twoPlayerMode === true;
        twoPlayerTurn = saved.twoPlayerTurn === 2 ? 2 : 1;
        twoPlayerScores = {
          1: Number(saved.twoPlayerScores && saved.twoPlayerScores[1]) || 0,
          2: Number(saved.twoPlayerScores && saved.twoPlayerScores[2]) || 0
        };
        twoPlayerRoundPoints = {
          1: saved.twoPlayerRoundPoints && Number.isFinite(saved.twoPlayerRoundPoints[1]) ? saved.twoPlayerRoundPoints[1] : null,
          2: saved.twoPlayerRoundPoints && Number.isFinite(saved.twoPlayerRoundPoints[2]) ? saved.twoPlayerRoundPoints[2] : null
        };
        twoPlayerRoundGuesses = {
          1: saved.twoPlayerRoundGuesses && saved.twoPlayerRoundGuesses[1] || null,
          2: saved.twoPlayerRoundGuesses && saved.twoPlayerRoundGuesses[2] || null
        };
        runScore = Number(saved.score) || 0;
        scoreBeforeStage = Number(saved.scoreBeforeStage) || 0;
        beginStage(saved.stageIndex);
        if (twoPlayerMode) {
          drawTwoPlayerGuessMarkers();
          if (saved.answered && twoPlayerRoundGuesses[1] && twoPlayerRoundGuesses[2]) {
            stageAnswered = true;
            showTwoPlayerRoundResult();
            saveProgress();
          } else {
            stageAnswered = false;
            $('map-instruction').textContent = twoPlayerRoundGuesses[1]
              ? 'حدس بازیکن اول ذخیره شده؛ بازیکن دوم لمس کند.'
              : 'لمس اول برای بازیکن اول؛ لمس دوم برای بازیکن دوم.';
          }
        } else if (saved.answered && saved.guess &&
                   Number.isFinite(saved.guess.lat) && Number.isFinite(saved.guess.lng)) {
          selectedGuess = saved.guess;
          runScore = scoreBeforeStage;
          openResult();
        }
        updateTwoPlayerControls();
        setStatus('بازی از مرحله ' + fa(saved.stageIndex + 1) + ' ادامه پیدا کرد.', 'success');
      } else {
        runScore = 0;
        beginStage(0);
        setStatus('نمای خیابان آماده است؛ محل را روی نقشه حدس بزن.', 'success');
      }
      $('restart-button').disabled = false;
    } catch (error) {
      console.error('GeoPin startup error:', error);
      showSceneMessage('نمای خیابان بارگذاری نشد.', 'اتصال اینترنت را بررسی کن و دوباره تلاش کن.');
      setStatus(error.message || 'نمای خیابان بارگذاری نشد.', 'error');
      $('restart-button').disabled = false;
      initializationStarted = false;
    }
  }

  function updateTwoPlayerControls() {
    const button = $('menu-two-player');
    if (button) button.textContent = twoPlayerMode ? 'بازگشت به بازی تک‌نفره' : 'فعال‌کردن بازی دونفره';
    const indicator = $('two-player-turn-indicator');
    if (indicator) {
      const first = !!twoPlayerRoundGuesses[1];
      const second = !!twoPlayerRoundGuesses[2];
      indicator.classList.toggle('is-hidden', !twoPlayerMode);
      indicator.textContent = !twoPlayerMode ? '' :
        (!first ? 'لمس اول · بازیکن ۱' : !second ? 'لمس دوم · بازیکن ۲' : 'هر دو حدس ثبت شد');
    }
  }

  function applyGameTheme(id) {
    const selected = Object.prototype.hasOwnProperty.call(GAME_THEMES, id) ? id : 'original';
    document.documentElement.setAttribute('data-game-theme', selected);
    try { localStorage.setItem(GAME_THEME_STORAGE, selected); } catch (_) {}
    document.querySelectorAll('[data-game-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', button.getAttribute('data-game-theme-choice') === selected ? 'true' : 'false');
    });
    const activeLabel = $('active-theme-label');
    if (activeLabel) activeLabel.textContent = GAME_THEMES[selected];
  }

  function toggleTwoPlayerMode() {
    twoPlayerMode = !twoPlayerMode;
    twoPlayerTurn = 1;
    twoPlayerScores = { 1: 0, 2: 0 };
    twoPlayerRoundPoints = { 1: null, 2: null };
    twoPlayerRoundGuesses = { 1: null, 2: null };
    runScore = 0;
    scoreBeforeStage = 0;
    localStorage.removeItem(PROGRESS_STORAGE);
    closeGameMenu();
    beginStage(0);
    updateTwoPlayerControls();
    setStatus(twoPlayerMode
      ? 'بازی دونفره فعال شد؛ لمس اول بازیکن ۱ و لمس دوم بازیکن ۲ است.'
      : 'بازی تک‌نفره فعال شد.', 'success');
  }

  function refreshMenuScore() {
    $('menu-total-score').textContent = fa(runScore);
    $('menu-best-score').textContent = fa(Number(localStorage.getItem(BEST_RUN_STORAGE) || 0));
    const playerPanel = $('menu-player-scores');
    if (playerPanel) {
      playerPanel.classList.toggle('is-hidden', !twoPlayerMode);
      $('menu-player-one-score').textContent = fa(twoPlayerScores[1]);
      $('menu-player-two-score').textContent = fa(twoPlayerScores[2]);
    }
  }

  function openGameMenu() {
    updateTwoPlayerControls();
    refreshMenuScore();
    $('game-menu-overlay').classList.remove('is-hidden');
  }

  function closeGameMenu() {
    $('game-menu-overlay').classList.add('is-hidden');
  }

  function requestGameExit() {
    if (window.location.hostname === 'appassets.androidplatform.net') {
      window.location.href = 'geopin3d://exit';
      return;
    }
    setStatus('برای خروج، از دکمه بازگشت دستگاه استفاده کن.', 'warning');
  }

  function initGameMenu() {
    $('menu-button').addEventListener('click', openGameMenu);
    $('exit-button').addEventListener('click', requestGameExit);
    $('map-open').addEventListener('click', openGuessMap);
    $('map-close').addEventListener('click', closeGuessMap);
    $('map-overlay').addEventListener('click', event => {
      if (event.target === $('map-overlay')) closeGuessMap();
    });
    $('map-layer-standard').addEventListener('click', () => setMapLayer('standard'));
    $('map-layer-satellite').addEventListener('click', () => setMapLayer('satellite'));
    $('timeout-next').addEventListener('click', () => {
      $('timeout-overlay').classList.add('is-hidden');
      nextStage();
    });
    $('menu-resume').addEventListener('click', closeGameMenu);
    $('menu-close').addEventListener('click', closeGameMenu);
    $('menu-two-player').addEventListener('click', toggleTwoPlayerMode);
    $('theme-grid').addEventListener('click', event => {
      const choice = event.target.closest('[data-game-theme-choice]');
      if (!choice) return;
      const themeId = choice.getAttribute('data-game-theme-choice');
      applyGameTheme(themeId);
      setStatus('تم «' + GAME_THEMES[themeId] + '» فعال شد.', 'success');
    });
    $('menu-stages').addEventListener('click', openStageOverview);
    $('stage-overview-close').addEventListener('click', () => $('stage-overview-overlay').classList.add('is-hidden'));
    const overviewDialog = document.querySelector('.stage-overview-dialog');
    if (overviewDialog && !overviewDialog.dataset.swipeBound) {
      overviewDialog.dataset.swipeBound = 'true';
      let touchStart = null;
      overviewDialog.addEventListener('touchstart', event => {
        if (!event.changedTouches || event.changedTouches.length !== 1) return;
        const touch = event.changedTouches[0];
        touchStart = { x: touch.clientX, y: touch.clientY };
      }, { passive: true });
      overviewDialog.addEventListener('touchend', event => {
        if (!touchStart || !event.changedTouches || !event.changedTouches.length) return;
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - touchStart.x;
        const deltaY = touch.clientY - touchStart.y;
        touchStart = null;
        if (Math.abs(deltaX) < 52 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
        const nextPage = stageOverviewPage + (deltaX < 0 ? 1 : -1);
        const lastPage = Math.ceil(stages.length / STAGE_PAGE_SIZE) - 1;
        if (nextPage < 0 || nextPage > lastPage) return;
        stageOverviewSwipeConsumed = true;
        renderStageOverview(nextPage);
        window.setTimeout(() => { stageOverviewSwipeConsumed = false; }, 500);
      }, { passive: true });
      overviewDialog.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
    }
    $('stage-overview-overlay').addEventListener('click', event => { if (event.target === $('stage-overview-overlay')) $('stage-overview-overlay').classList.add('is-hidden'); });
    $('menu-restart').addEventListener('click', () => {
      closeGameMenu();
      restartGame();
    });
    $('menu-exit').addEventListener('click', requestGameExit);
    $('game-menu-overlay').addEventListener('click', event => {
      if (event.target === $('game-menu-overlay')) closeGameMenu();
    });
  }

  function init() {
    if (!stages.length || !Core) {
      setStatus('فایل‌های بازی کامل بارگذاری نشده‌اند.', 'error');
      return;
    }
    $('stage-count').textContent = fa(stages.length);
    updateBestScore();
    let savedTheme = 'original';
    try { savedTheme = localStorage.getItem(GAME_THEME_STORAGE) || 'original'; } catch (_) {}
    applyGameTheme(savedTheme);
    initBackgroundMusic();
    updateTwoPlayerControls();
    $('confirm-guess').addEventListener('click', openResult);
    $('next-stage').addEventListener('click', nextStage);
    $('restart-game').addEventListener('click', restartGame);
    $('restart-button').addEventListener('click', restartGame);
    initGameMenu();
    streetViewMode = true;
    startGame();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
