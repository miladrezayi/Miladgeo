# GeoPin 3D — Design

## Intent

Build a standalone, mobile-first online geography game inside the MiladGeo repository. Each stage presents a live Google Photorealistic 3D Tiles view of a mystery landmark/area. The player places a guess on a Google satellite map. After submission, the game reveals the true point, straight-line geodesic distance, answer city/country, and a distance-based score.

## Goals

- Keep the game isolated from the existing MiladGeo HTML application and its 20 main menus.
- Use live Google 3D tiles rather than downloading and bundling Google imagery.
- Provide a clear sequential 10-stage first release.
- Make map selection, distance calculation, scoring, answer reveal, stage progression, and local record persistence work as one coherent flow.
- Ensure no Google API key is committed to the public repository.

## Non-goals for this release

- Google Street View / street-level imagery, camera-car navigation, or guaranteed visibility of small flags/license plates.
- User accounts, multiplayer, public leaderboards, cloud save, anti-cheat, ads, and offline use.
- Automated scene interpretation, computer vision, geodata extraction, or storage/redistribution of Google tile imagery.
- Integrating the game into the MiladGeo main menu before the standalone version is reviewed.

## User experience

1. The user supplies a restricted Google Maps API key in the app settings.
2. The app loads one CesiumJS viewer with Google Photorealistic 3D Tiles and one Google Maps satellite map.
3. The current stage camera flies to a curated target coordinate, while the answer remains hidden in the interface.
4. The user clicks/taps the map to place or move a guess marker.
5. Submit computes Haversine great-circle distance and a score; the app then reveals the true point, geodesic line, city, country, and distance.
6. The user moves to the next stage. After ten stages, a final total is shown.

## Scoring

`score = round(5000 * exp(-distanceKm / 2000))`, clamped to `[0, 5000]`.

Distance uses a mean Earth radius of `6371.0088 km`. The score is 5,000 at zero distance and decreases monotonically as distance grows. The scoring function and coordinate validation live in the pure `geo-core.js` module.

## Approaches considered

1. **Pre-rendered or cached Google Earth screenshots** — rejected. It does not provide the requested interactive/live 3D view and risks violating Google Maps Platform restrictions on prefetching, storing, or redistributing map content.
2. **Street View-based GeoGuessr clone** — rejected for the first release. The requested experience is specifically Google Earth 3D aerial/oblique imagery; Street View is a different visual mode and does not satisfy that requirement.
3. **Live Photorealistic 3D Tiles in CesiumJS + Google Maps satellite guessing map** — selected. It satisfies the requested 3D view and map-pin workflow while keeping only our curated stage coordinates and scoring logic in the app.

## Architecture

- Static HTML/CSS/vanilla JavaScript, isolated in `GeoPin3D/`.
- CesiumJS renders Google Photorealistic 3D Tiles via `https://tile.googleapis.com/v1/3dtiles/root.json`.
- Google Maps JavaScript API renders the satellite guess map.
- `geo-core.js` provides tested pure functions: Haversine distance, exponential score, and Persian distance formatting.
- `stages.js` holds ten initial curated city/landmark coordinates and camera settings.
- `app.js` owns API loading, viewer/map lifecycle, guessing state, answer reveal, local score storage, and progression.
- A restricted client-side API key is entered by the user and saved in that browser's localStorage. A browser API key is observable in network traffic; it must be restricted by HTTP referrer and API allowlist.

## Constraints and risks

- Google Cloud billing and both Maps JavaScript API and Map Tiles API must be enabled.
- Google attribution/credits must remain visible; Cesium's on-screen credit UI is enabled.
- Do not bulk download, prefetch, cache, analyze, extract, or redistribute tile content. This MVP only visualizes the live tiles.
- Actual 3D coverage and scene quality at each curated coordinate must be checked using the final Google Cloud project/key. Tile coverage is not guaranteed uniformly worldwide.
- The 3D imagery is aerial/oblique; small street-level clues are not guaranteed.
- Stage target coordinates ship in client JavaScript. This is acceptable only for a single-player prototype; a competitive version must validate stages and scores server-side.
- Google API request costs depend on current SKU rates and usage. Reuse one viewer/tileset session; monitor Google Cloud quotas and budgets.

## Naming

Product name: **GeoPin 3D**. Persian tagline: **حدس بزن کجاست؟**. The name emphasizes the distinctive map-pin mechanic and avoids using the more generic GeoTest name alone.
