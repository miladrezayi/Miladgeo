(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GeoPinCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EARTH_MEAN_RADIUS_KM = 6371.0088;
  const DEFAULT_MAX_SCORE = 5000;
  const DEFAULT_DECAY_DISTANCE_KM = 2000;

  function validateCoordinate(point, label) {
    if (!point || typeof point !== 'object') {
      throw new TypeError(`${label} coordinate is required`);
    }
    const parseCoordinate = (value, field) => {
      if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || !['number', 'string'].includes(typeof value)) {
        throw new RangeError(`${label} ${field} must be a finite number`);
      }
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) throw new RangeError(`${label} ${field} must be a finite number`);
      return parsed;
    };
    const lat = parseCoordinate(point.lat, 'latitude');
    const lng = parseCoordinate(point.lng, 'longitude');
    if (lat < -90 || lat > 90) {
      throw new RangeError(`${label} latitude must be between -90 and 90`);
    }
    if (lng < -180 || lng > 180) {
      throw new RangeError(`${label} longitude must be between -180 and 180`);
    }
    return { lat, lng };
  }

  function distanceKm(from, to) {
    const a = validateCoordinate(from, 'from');
    const b = validateCoordinate(to, 'to');
    const toRadians = degrees => degrees * Math.PI / 180;
    const dLat = toRadians(b.lat - a.lat);
    const dLng = toRadians(b.lng - a.lng);
    const lat1 = toRadians(a.lat);
    const lat2 = toRadians(b.lat);
    const sinLat = Math.sin(dLat / 2);
    const sinLng = Math.sin(dLng / 2);
    const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
    const centralAngle = 2 * Math.atan2(Math.sqrt(Math.min(1, h)), Math.sqrt(Math.max(0, 1 - h)));
    return EARTH_MEAN_RADIUS_KM * centralAngle;
  }

  function scoreFromDistance(distance, maxScore = DEFAULT_MAX_SCORE, decayDistanceKm = DEFAULT_DECAY_DISTANCE_KM) {
    const d = distance;
    const max = maxScore;
    const scale = decayDistanceKm;
    if (typeof d !== 'number' || !Number.isFinite(d) || d < 0) throw new RangeError('distance must be a finite non-negative number');
    if (typeof max !== 'number' || !Number.isFinite(max) || max < 0) throw new RangeError('maxScore must be a finite non-negative number');
    if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) throw new RangeError('decayDistanceKm must be a finite positive number');
    return Math.max(0, Math.min(Math.round(max), Math.round(max * Math.exp(-d / scale))));
  }

  function formatDistance(distance) {
    const d = distance;
    if (typeof d !== 'number' || !Number.isFinite(d) || d < 0) throw new RangeError('distance must be a finite non-negative number');
    if (d < 1) return `${Math.round(d * 1000).toLocaleString('fa-IR')} متر`;
    return `${d.toLocaleString('fa-IR', { maximumFractionDigits: 1 })} کیلومتر`;
  }

  return Object.freeze({
    EARTH_MEAN_RADIUS_KM,
    DEFAULT_MAX_SCORE,
    DEFAULT_DECAY_DISTANCE_KM,
    distanceKm,
    scoreFromDistance,
    formatDistance
  });
});
