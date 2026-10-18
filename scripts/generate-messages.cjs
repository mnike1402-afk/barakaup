const fs = require('fs');
const path = require('path');

// Read translations.ts as raw text to extract uz and ru objects cleanly
const translationsFile = path.resolve(__dirname, '../src/lib/translations.ts');
const content = fs.readFileSync(translationsFile, 'utf8');

// Function to extract object between start marker and end marker
function extractLangObject(source, langKey, nextLangKey) {
  const startIdx = source.indexOf(`  ${langKey}: {`);
  if (startIdx === -1) throw new Error(`Could not find ${langKey} in translations`);
  const objStart = source.indexOf('{', startIdx);
  const endIdx = source.indexOf(`  ${nextLangKey}: {`, objStart);
  const objText = source.slice(objStart, endIdx).trim();
  // Cut trailing comma/bracket
  const cleanText = objText.replace(/},\s*$/, '}');
  
  // Evaluate into JSON safely
  const fn = new Function(`return ${cleanText};`);
  return fn();
}

const uz = extractLangObject(content, 'uz', 'ru');
const ru = extractLangObject(content, 'ru', 'en');

// Clean Tashkent -> Andijan in both
function replaceTashkent(obj, lang) {
  const res = {};
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === 'string') {
      let updated = val;
      if (lang === 'uz') {
        updated = updated.replace(/Toshkentdagi/g, 'Andijondagi')
          .replace(/Toshkent shahridagi/g, 'Andijon viloyatidagi')
          .replace(/Toshkent shahri/g, 'Andijon shahri')
          .replace(/Toshkent/g, 'Andijon');
      } else if (lang === 'ru') {
        updated = updated.replace(/Ташкента/g, 'Андижана')
          .replace(/в Ташкенте/g, 'в Андижане')
          .replace(/район Ташкента/g, 'район Андижана')
          .replace(/Ташкент/g, 'Андижан');
      }
      res[key] = updated;
    } else {
      res[key] = val;
    }
  }
  return res;
}

const cleanUz = replaceTashkent(uz, 'uz');
const cleanRu = replaceTashkent(ru, 'ru');

const messagesDir = path.resolve(__dirname, '../messages');
if (!fs.existsSync(messagesDir)) {
  fs.mkdirSync(messagesDir, { recursive: true });
}

fs.writeFileSync(path.join(messagesDir, 'uz.json'), JSON.stringify(cleanUz, null, 2), 'utf8');
fs.writeFileSync(path.join(messagesDir, 'ru.json'), JSON.stringify(cleanRu, null, 2), 'utf8');

console.log('✅ Generated messages/uz.json (' + Object.keys(cleanUz).length + ' keys)');
console.log('✅ Generated messages/ru.json (' + Object.keys(cleanRu).length + ' keys)');
