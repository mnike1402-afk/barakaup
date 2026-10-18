/**
 * WCAG 2.1 Contrast Ratio Verification Script
 */

function sRGBtoLin(colorChannel) {
  const c = colorChannel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function getLuminance(hex) {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return 0.2126 * sRGBtoLin(r) + 0.7152 * sRGBtoLin(g) + 0.0722 * sRGBtoLin(b);
}

function getContrastRatio(hex1, hex2) {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

const tokens = {
  bgCream: '#FBF9F5',
  bgSurface: '#FFFFFF',
  brandForest: '#1E3A2F',
  brandForestLight: '#2A4E40',
  accentSaffronOld: '#E05638',
  accentSaffronNew: '#C9452A',
  accentSaffronHover: '#B33B22',
  textPrimary: '#1C1917',
  textSecondary: '#57534E',
  textWhite: '#FFFFFF',
  borderSubtle: '#E8E3D9',
};

const checks = [
  { pair: 'White on Brand Forest (#1E3A2F)', fg: tokens.textWhite, bg: tokens.brandForest, level: 'AAA (>= 7:1)' },
  { pair: 'Brand Forest text on Cream (#FBF9F5)', fg: tokens.brandForest, bg: tokens.bgCream, level: 'AAA (>= 7:1)' },
  { pair: 'Primary text (#1C1917) on Cream (#FBF9F5)', fg: tokens.textPrimary, bg: tokens.bgCream, level: 'AAA (>= 7:1)' },
  { pair: 'Secondary text (#57534E) on Cream (#FBF9F5)', fg: tokens.textSecondary, bg: tokens.bgCream, level: 'AA (>= 4.5:1)' },
  { pair: 'Primary text (#1C1917) on White (#FFFFFF)', fg: tokens.textPrimary, bg: tokens.bgSurface, level: 'AAA (>= 7:1)' },
  { pair: 'Secondary text (#57534E) on White (#FFFFFF)', fg: tokens.textSecondary, bg: tokens.bgSurface, level: 'AA (>= 4.5:1)' },
  { pair: 'OLD Accent Button: White on #E05638', fg: tokens.textWhite, bg: tokens.accentSaffronOld, level: 'AA (>= 4.5:1)' },
  { pair: 'NEW Accent Button: White on #C9452A', fg: tokens.textWhite, bg: tokens.accentSaffronNew, level: 'AA (>= 4.5:1)' },
  { pair: 'NEW Accent Hover: White on #B33B22', fg: tokens.textWhite, bg: tokens.accentSaffronHover, level: 'AA (>= 4.5:1)' },
  { pair: 'NEW Accent text (#C9452A) on Cream (#FBF9F5)', fg: tokens.accentSaffronNew, bg: tokens.bgCream, level: 'AA (>= 4.5:1)' },
];

console.log('=== WCAG 2.1 Contrast Ratio Verification Report ===\n');

let allPass = true;
for (const check of checks) {
  const ratio = getContrastRatio(check.fg, check.bg);
  const req = check.level.includes('AAA') ? 7.0 : 4.5;
  const passed = ratio >= req;
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} | Ratio: ${ratio.toFixed(2)}:1 (Target: ${check.level}) | ${check.pair}`);
}
