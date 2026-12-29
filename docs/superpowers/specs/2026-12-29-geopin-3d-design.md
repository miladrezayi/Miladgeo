# GeoPin 3D — Design (No-key Android release)

## Intent

Build a standalone, mobile-first geography game inside the MiladGeo repository. The Android app opens directly into stage 1: no login, registration, API-key entry, or setup screen. The player studies an open-data 3D city scene, places a guess on a world map, and receives a distance-based score.

## Product decision

The originally requested Google Photorealistic 3D Tiles cannot be used without a Google Maps Platform API key and billing-enabled project. It is also not permitted to bulk-download Google tiles and bundle them in an APK. To meet the user's explicit no-key/no-sign-up requirement, this release uses open-data 3D buildings and terrain instead.

The replacement is not photorealistic Google Earth imagery: it shows 3D building geometry from Re:Earth Buildings (OSM/Overture-derived), Re:Earth Terrain, and an OpenStreetMap basemap. Small visual clues such as car models, license plates, and flags are not reliably available. This limitation is explicitly disclosed in the app's README and UI credits.

## Goals

- Keep the game isolated from the existing MiladGeo Android app and its menus.
- Launch straight into stage 1; no registration, login, API key, or user configuration.
- Bundle CesiumJS and Leaflet libraries inside the APK so the rendering engines are not fetched at runtime.
- Stream open 3D buildings and terrain on demand, without API keys.
- Provide a sequential 10-stage first release.
- Compute great-circle distance and stage score accurately.
- Preserve visible source attribution and avoid bulk tile download or redistributing map tiles.

## User experience

1. App launches directly into the first stage.
2. CesiumJS shows a 3D globe/map with Re:Earth terrain and 3D building tiles when the service is available.
3. Leaflet shows an OpenStreetMap world map; tapping selects the guess marker.
4. Submit computes Haversine distance and score.
5. The app reveals the actual point, great-circle connection, distance, country and city.
6. The user advances through ten stages; a final score is shown.
7. Best total run score is stored locally on the device.

## Scoring

`score = round(5000 * exp(-distanceKm / 2000))`

Distance uses a mean Earth radius of `6371.0088 km`. The score is clamped to [0, 5000], is 5,000 at zero distance, and decreases monotonically as distance grows.

## Architecture

- Static Persian RTL HTML/CSS/vanilla JavaScript app in `GeoPin3D/`.
- CesiumJS 1.105 and Leaflet 1.9.4 are bundled into the APK at build time.
- Android WebView loads app assets through AndroidX WebViewAssetLoader at a secure appassets HTTPS origin.
- Re:Earth Buildings: `https://buildings.reearth.land/tileset.json`.
- Re:Earth Terrain: `https://terrain.reearth.land/cesium-mesh/ellipsoid`.
- OSM raster map tiles: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, requested on demand with visible attribution.
- `geo-core.js` provides Haversine distance, exponential score, and Persian distance formatting.
- `stages.js` holds ten curated city/landmark coordinates and camera settings.
- `app.js` owns Cesium/Leaflet lifecycle, guessing state, answer reveal, progression, and local records.
- Android app ID: `com.miladgeo.geopin3d`.

## Constraints and risks

- The game requires internet access for open 3D building/terrain and map data. It does not work as a fully offline world map.
- Re:Earth community endpoints are no-key but may be best-effort and do not provide an SLA. Runtime fallbacks keep the base globe/map usable if 3D buildings are unavailable.
- OpenStreetMap's public tile server must be used interactively only; do not bulk-download, prefetch, create offline tile archives, or suppress attribution.
- Re:Earth Buildings is geometry from OSM/Overture, not textured aerial photography. The UI does not claim it is Google Earth.
- Stage coordinates remain in client JavaScript. This is a single-player prototype, not an anti-cheat multiplayer service.
- No account, API credential, or network user identity is required. The best score is stored in localStorage.
- Google Maps/Google Earth tiles are not included or downloaded.

## Name

Product name: **GeoPin 3D**. Persian tagline: **حدس بزن کجاست؟**
