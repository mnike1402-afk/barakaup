import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Unified i18n Localization Integrity', () => {
  const messagesDir = path.resolve(process.cwd(), 'messages');
  const uzPath = path.join(messagesDir, 'uz.json');
  const ruPath = path.join(messagesDir, 'ru.json');
  const enPath = path.join(messagesDir, 'en.json');

  it('ensures all translation files exist', () => {
    expect(fs.existsSync(uzPath)).toBe(true);
    expect(fs.existsSync(ruPath)).toBe(true);
    expect(fs.existsSync(enPath)).toBe(true);
  });

  const uz = JSON.parse(fs.readFileSync(uzPath, 'utf8'));
  const ru = JSON.parse(fs.readFileSync(ruPath, 'utf8'));
  const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));

  const uzKeys = Object.keys(uz).sort();
  const ruKeys = Object.keys(ru).sort();
  const enKeys = Object.keys(en).sort();

  it('guarantees identical key count across uz, ru, and en', () => {
    expect(uzKeys.length).toBeGreaterThan(50);
    expect(ruKeys.length).toBe(uzKeys.length);
    expect(enKeys.length).toBe(uzKeys.length);
  });

  it('guarantees zero missing keys between uz and ru', () => {
    const missingInRu = uzKeys.filter((k) => !(k in ru));
    const missingInUz = ruKeys.filter((k) => !(k in uz));

    expect(missingInRu).toEqual([]);
    expect(missingInUz).toEqual([]);
  });

  it('guarantees zero missing keys between uz and en', () => {
    const missingInEn = uzKeys.filter((k) => !(k in en));
    const missingInUz = enKeys.filter((k) => !(k in uz));

    expect(missingInEn).toEqual([]);
    expect(missingInUz).toEqual([]);
  });

  it('guarantees no empty strings in any translation file', () => {
    for (const key of uzKeys) {
      expect(typeof uz[key]).toBe('string');
      expect(uz[key].trim().length).toBeGreaterThan(0);

      expect(typeof ru[key]).toBe('string');
      expect(ru[key].trim().length).toBeGreaterThan(0);

      expect(typeof en[key]).toBe('string');
      expect(en[key].trim().length).toBeGreaterThan(0);
    }
  });

  it('verifies LanguageContext exports unified translations directly from JSON', async () => {
    const { translations } = await import('@/context/LanguageContext');
    expect(translations).toBeDefined();
    expect(translations.uz).toBeDefined();
    expect(translations.ru).toBeDefined();
    expect(translations.en).toBeDefined();
    expect(translations.uz.appName).toBe('BarakaUP');
  });
});
