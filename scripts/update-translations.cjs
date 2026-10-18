const fs = require('fs');
const path = require('path');

const translationsPath = path.resolve(__dirname, '../src/lib/translations.ts');
let content = fs.readFileSync(translationsPath, 'utf8');

// Find where interface ends
const interfaceEndIdx = content.indexOf('export const translations: Record<Language, Translations> = {');
if (interfaceEndIdx === -1) throw new Error('Could not find translations definition');

const header = content.slice(0, interfaceEndIdx);

// Find where `en: {` starts
const enStartIdx = content.indexOf('  en: {');
if (enStartIdx === -1) throw new Error('Could not find en definition');

let enContent = content.slice(enStartIdx);
// Replace Tashkent with Andijan in English
enContent = enContent.replace(/in Tashkent/g, 'in Andijan')
  .replace(/Tashkent district/g, 'Andijan district')
  .replace(/Tashkent/g, 'Andijan');

const newContent = `${header}import uzMessages from '../../messages/uz.json';
import ruMessages from '../../messages/ru.json';

export const translations: Record<Language, Translations> = {
  uz: uzMessages as unknown as Translations,
  ru: ruMessages as unknown as Translations,
${enContent}
`;

fs.writeFileSync(translationsPath, newContent, 'utf8');
console.log('✅ Successfully updated src/lib/translations.ts with JSON imports!');
