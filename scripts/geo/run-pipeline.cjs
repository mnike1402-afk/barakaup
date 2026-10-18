const { processMfy } = require('./process-mfy.cjs');
const { processStreets } = require('./process-streets.cjs');
const { dissolveDistricts } = require('./dissolve-districts.cjs');
const { generateReport } = require('./generate-data-quality-report.cjs');

console.log('🚀 ========================================================');
console.log('🚀 Starting FoodGO / BarakaUP Andijan Geodata Pipeline');
console.log('🚀 ========================================================\n');

try {
  // Step 1: Process and reproject MFY mahallas
  processMfy();
  console.log('');

  // Step 2: Process and normalize streets
  processStreets();
  console.log('');

  // Step 3: Dissolve and simplify districts
  dissolveDistricts();
  console.log('');

  // Step 4: Generate data quality verification report
  generateReport();
  console.log('\n🎉 ========================================================');
  console.log('🎉 Geodata pipeline executed successfully with 0 errors!');
  console.log('🎉 ========================================================');
} catch (err) {
  console.error('\n❌ Geodata pipeline failed:', err);
  process.exit(1);
}
