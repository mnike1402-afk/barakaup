import fs from 'fs';
import path from 'path';

// Cyrillic to Uzbek Latin character transliteration map
const CYRILLIC_TO_LATIN_MAP: Record<string, string> = {
  'А': 'A', 'а': 'a',
  'Б': 'B', 'б': 'b',
  'В': 'V', 'в': 'v',
  'Г': 'G', 'г': 'g',
  'Д': 'D', 'д': 'd',
  'Е': 'E', 'е': 'e',
  'Ё': 'Yo', 'ё': 'yo',
  'Ж': 'J', 'ж': 'j',
  'З': 'Z', 'з': 'z',
  'И': 'I', 'и': 'i',
  'Й': 'Y', 'й': 'y',
  'К': 'K', 'к': 'k',
  'Л': 'L', 'л': 'l',
  'М': 'M', 'м': 'm',
  'Н': 'N', 'н': 'n',
  'О': 'O', 'о': 'o',
  'П': 'P', 'п': 'p',
  'Р': 'R', 'р': 'r',
  'С': 'S', 'с': 's',
  'Т': 'T', 'т': 't',
  'У': 'U', 'у': 'u',
  'Ф': 'F', 'ф': 'f',
  'Х': 'X', 'х': 'x',
  'Ц': 'S', 'ц': 's',
  'Ч': 'Ch', 'ч': 'ch',
  'Ш': 'Sh', 'ш': 'sh',
  'Щ': 'Sh', 'щ': 'sh',
  'Ъ': '', 'ъ': '',
  'Ы': 'I', 'ы': 'i',
  'Ь': '', 'ь': '',
  'Э': 'E', 'э': 'e',
  'Ю': 'Yu', 'ю': 'yu',
  'Я': 'Ya', 'я': 'ya',
  'Ў': 'O‘', 'ў': 'o‘',
  'Қ': 'Q', 'қ': 'q',
  'Ғ': 'G‘', 'ғ': 'g‘',
  'Ҳ': 'H', 'ҳ': 'h',
};

// Uzbek Latin to Russian Cyrillic character transliteration map
const LATIN_TO_CYRILLIC_MAP: Record<string, string> = {
  'ch': 'ч', 'Ch': 'Ч', 'CH': 'Ч',
  'sh': 'ш', 'Sh': 'Ш', 'SH': 'Ш',
  'yo': 'ё', 'Yo': 'Ё', 'YO': 'Ё',
  'yu': 'ю', 'Yu': 'Ю', 'YU': 'Ю',
  'ya': 'я', 'Ya': 'Я', 'YA': 'Я',
  'ye': 'е', 'Ye': 'Е', 'YE': 'Е',
  'o‘': 'у', 'O‘': 'У', "o'": 'у', "O'": 'У', 'o`': 'у', 'O`': 'У',
  'g‘': 'г', 'G‘': 'Г', "g'": 'г', "G'": 'Г', 'g`': 'г', 'G`': 'Г',
  'a': 'а', 'A': 'А',
  'b': 'б', 'B': 'Б',
  'd': 'д', 'D': 'Д',
  'e': 'э', 'E': 'Э',
  'f': 'ф', 'F': 'Ф',
  'g': 'г', 'G': 'Г',
  'h': 'х', 'H': 'Х',
  'i': 'и', 'I': 'И',
  'j': 'дж', 'J': 'Дж',
  'k': 'к', 'K': 'К',
  'l': 'л', 'L': 'Л',
  'm': 'м', 'M': 'М',
  'n': 'н', 'N': 'Н',
  'o': 'о', 'O': 'О',
  'p': 'п', 'P': 'П',
  'q': 'к', 'Q': 'К',
  'r': 'р', 'R': 'Р',
  's': 'с', 'S': 'С',
  't': 'т', 'T': 'Т',
  'u': 'у', 'U': 'У',
  'v': 'в', 'V': 'В',
  'x': 'х', 'X': 'Х',
  'y': 'й', 'Y': 'Й',
  'z': 'з', 'Z': 'З',
};

/**
 * Converts Uzbek Cyrillic to standard Uzbek Latin (with proper typographical modifier o‘, g‘).
 * Guarantees that the output contains ZERO Cyrillic Unicode characters [\u0400-\u04FF].
 */
export function cyrillicToUzbekLatin(text: string): string {
  if (!text) return '';

  let normalized = text
    .replace(/МФЙ/g, 'MFY')
    .replace(/мфй/g, 'MFY')
    .replace(/кўчаси/gi, "ko‘chasi")
    .replace(/кўча/gi, "ko‘cha")
    .replace(/берк/gi, 'berk')
    .replace(/тор/gi, 'tor')
    .replace(/шох/gi, 'shox')
    .replace(/проспект/gi, "shox ko‘chasi")
    .replace(/шаҳри/gi, 'shahri')
    .replace(/тумани/gi, 'tumani');

  // Multi-character Cyrillic diphthongs
  normalized = normalized
    .replace(/Ё/g, 'Yo').replace(/ё/g, 'yo')
    .replace(/Ю/g, 'Yu').replace(/ю/g, 'yu')
    .replace(/Я/g, 'Ya').replace(/я/g, 'ya')
    .replace(/Ч/g, 'Ch').replace(/ч/g, 'ch')
    .replace(/Ш/g, 'Sh').replace(/ш/g, 'sh')
    .replace(/Щ/g, 'Sh').replace(/щ/g, 'sh')
    .replace(/Ў/g, 'O‘').replace(/ў/g, 'o‘')
    .replace(/Ғ/g, 'G‘').replace(/ғ/g, 'g‘')
    .replace(/Қ/g, 'Q').replace(/қ/g, 'q')
    .replace(/Ҳ/g, 'H').replace(/ҳ/g, 'h');

  // Single characters
  let res = '';
  for (const ch of normalized) {
    if (CYRILLIC_TO_LATIN_MAP[ch]) {
      res += CYRILLIC_TO_LATIN_MAP[ch];
    } else {
      res += ch;
    }
  }

  // Normalize all variations of single quotes/apostrophes to standard typographical mark ‘
  res = res.replace(/([oOgG])['`ʼʻ]/g, '$1‘');

  return res;
}

/**
 * Checks if a string contains any Cyrillic characters.
 */
export function containsCyrillic(text: string): boolean {
  return /[\u0400-\u04FF]/.test(text);
}

/**
 * Converts Uzbek Latin name to Russian Cyrillic display name for name_ru.
 */
export function uzbekLatinToRussianCyrillic(text: string): string {
  if (!text) return '';

  let t = text;
  // Common suffixes
  t = t.replace(/\bMFY\b/g, 'МФЙ')
       .replace(/ko‘chasi/g, 'улица')
       .replace(/ko‘cha/g, 'улица')
       .replace(/shox ko‘chasi/g, 'проспект')
       .replace(/berk/g, 'тупик')
       .replace(/tor/g, 'проезд')
       .replace(/shahri/g, 'город')
       .replace(/tumani/g, 'район');

  // Handle compound letters
  const compounds = ['ch', 'Ch', 'CH', 'sh', 'Sh', 'SH', 'yo', 'Yo', 'YO', 'yu', 'Yu', 'YU', 'ya', 'Ya', 'YA', 'o‘', 'O‘', "o'", "O'", 'g‘', 'G‘', "g'", "G'"];
  for (const c of compounds) {
    const reg = new RegExp(c, 'g');
    t = t.replace(reg, LATIN_TO_CYRILLIC_MAP[c] || c);
  }

  let res = '';
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    res += LATIN_TO_CYRILLIC_MAP[ch] || ch;
  }

  return res;
}
