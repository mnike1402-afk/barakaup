const fs = require('fs');
const path = require('path');

// 6 apostrophe characters found in raw datasets:
// ' (U+0027), ‘ (U+2018), ’ (U+2019), ʻ (U+02BB), ʼ (U+02BC), ` (U+0060)
const APOSTROPHE_REGEX = /['‘’ʻʼ`]/g;
const UNIFIED_APOSTROPHE = '‘';

/**
 * Normalizes Uzbek Latin apostrophes and whitespace.
 */
function normalizeText(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(APOSTROPHE_REGEX, UNIFIED_APOSTROPHE)
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Web Mercator EPSG:3857 to WGS84 EPSG:4326 coordinate transformation.
 */
function mercatorToWgs84(x, y) {
  const lng = (x / 20037508.342789244) * 180;
  let lat = (y / 20037508.342789244) * 180;
  lat = (180 / Math.PI) * (2 * Math.atan(Math.exp((lat * Math.PI) / 180)) - Math.PI / 2);
  return [Number(lng.toFixed(7)), Number(lat.toFixed(7))];
}

module.exports = {
  normalizeText,
  mercatorToWgs84,
  UNIFIED_APOSTROPHE,
};
