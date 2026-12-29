# GeoPin 3D rendering engine

GeoPin 3D bundles CesiumJS 1.148.1 and Leaflet 1.9.4.

The Re:Earth Buildings endpoint publishes 3D Tiles 1.1 with glTF extensions
including EXT_meshopt_compression, EXT_mesh_features, and
EXT_structural_metadata. Keep the Cesium runtime current so the bundled
Android WebView can decode the live building tiles.

Buildings and terrain are streamed from the public Re:Earth endpoints.
The app does not require a Google Maps API key or account.
